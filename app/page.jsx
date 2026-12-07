
"use client";

import { useEffect, useState } from "react";

const STORAGE_MOVEMENTS = "mi-bolsillo-movements";
const STORAGE_BUDGET = "mi-bolsillo-budget";
const STORAGE_ALERT = "mi-bolsillo-alerted";
const STORAGE_NOTIFICATIONS = "mi-bolsillo-notifications-enabled";
// Categorías diferentes según el tipo de movimiento
const incomeCategories = [
  "Mesada",
  "Trabajo",
  "Ventas",
  "Beca",
  "Regalo",
  "Apoyo familiar",
  "Otros ingresos",
];

const expenseCategories = [
  "Alimentos",
  "Transporte",
  "Escuela",
  "Servicios",
  "Entretenimiento",
  "Salud",
  "Otros",
];

export default function Home() {
  const [movements, setMovements] = useState([]);
  const [budget, setBudget] = useState(2000);
  const [concept, setConcept] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("Gasto");
  const [category, setCategory] = useState("Alimentos");
  const [newBudget, setNewBudget] = useState("2000");

  // Mostrar solamente las categorías correspondientes al tipo seleccionado
  const categories = type === "Ingreso" ? incomeCategories : expenseCategories;

  const [toast, setToast] = useState(null);
  const [online, setOnline] = useState(true);
  const [ready, setReady] = useState(false);
  const [notificationPermission, setNotificationPermission] =
    useState("default");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  // Cargar los datos guardados
  useEffect(() => {
    try {
      const savedMovements = localStorage.getItem(STORAGE_MOVEMENTS);
      const savedBudget = localStorage.getItem(STORAGE_BUDGET);
      const savedNotifications = localStorage.getItem(STORAGE_NOTIFICATIONS);

      if (savedMovements) {
        setMovements(JSON.parse(savedMovements));
      }

      if (savedBudget) {
        setBudget(Number(savedBudget));
        setNewBudget(savedBudget);
      }

      if (savedNotifications !== null) {
        setNotificationsEnabled(savedNotifications === "true");
      }
    } catch (error) {
      console.error("Error al recuperar los datos:", error);
    }

    setOnline(navigator.onLine);
    setReady(true);

    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
    }

    // Registrar Service Worker
    if (
  "serviceWorker" in navigator &&
  process.env.NODE_ENV === "production"
) {
  navigator.serviceWorker.register("/sw.js")
        .then(() => console.log("Service Worker registrado"))
        .catch((error) =>
          console.error("Error en Service Worker:", error)
        );
    }

    // Detectar conexión
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Detectar si la aplicación ya está instalada
    const checkInstalled = () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.navigator.standalone === true;

      if (standalone) {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    };

    checkInstalled();

    // Detectar si el navegador permite instalar la PWA
    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };

    // Detectar cuando termina la instalación
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const displayMode = window.matchMedia("(display-mode: standalone)");

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    displayMode.addEventListener("change", checkInstalled);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
      displayMode.removeEventListener("change", checkInstalled);
    };
  }, []);

  // Guardar movimientos
  useEffect(() => {
    if (ready) {
      localStorage.setItem(
        STORAGE_MOVEMENTS,
        JSON.stringify(movements)
      );
    }
  }, [movements, ready]);

  // Guardar presupuesto
  useEffect(() => {
    if (ready) {
      localStorage.setItem(STORAGE_BUDGET, String(budget));
    }
  }, [budget, ready]);

  // Mostrar Toast durante 3 segundos
  function showToast(message, action = "success") {
    setToast({ message, action });

    setTimeout(() => {
      setToast(null);
    }, 3000);
  }

  // Calcular ingresos y gastos
  const totalIncome = movements
    .filter((item) => item.type === "Ingreso")
    .reduce((total, item) => total + item.amount, 0);

  const totalExpenses = movements
    .filter((item) => item.type === "Gasto")
    .reduce((total, item) => total + item.amount, 0);

  const balance = totalIncome - totalExpenses;

  const percentage =
    budget > 0 ? (totalExpenses / budget) * 100 : 0;

  const progress = Math.min(percentage, 100);

  // Comprobar el límite del presupuesto
  useEffect(() => {
    if (!ready || budget <= 0) return;

    const alertKey = `${budget}-${Math.floor(percentage)}`;

    if (percentage >= 80) {
      showToast(
        percentage >= 100
          ? "¡Has alcanzado o superado tu presupuesto!"
          : "¡Cuidado! Has consumido el 80% de tu presupuesto.",
        "warning"
      );

      const alreadyAlerted = localStorage.getItem(STORAGE_ALERT);

      if (
        alreadyAlerted !== String(budget) &&
        notificationsEnabled &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        "serviceWorker" in navigator
      ) {
        navigator.serviceWorker.ready.then((registration) => {
          registration.active?.postMessage({
            type: "BUDGET_ALERT",
            percentage: Math.round(percentage),
            budget,
            expenses: totalExpenses,
          });
        });

        localStorage.setItem(STORAGE_ALERT, String(budget));
      }
    } else {
      localStorage.removeItem(STORAGE_ALERT);
    }
  }, [totalExpenses, budget, ready, percentage, notificationsEnabled]);

  // Cambiar el tipo y seleccionar una categoría válida para ese tipo
  function changeMovementType(newType) {
    setType(newType);
    setCategory(
      newType === "Ingreso" ? incomeCategories[0] : expenseCategories[0]
    );
  }

  // Registrar movimiento
  function addMovement(event) {
    event.preventDefault();

    if (!concept.trim() || !amount || Number(amount) <= 0) {
      showToast("Completa todos los campos correctamente.", "error");
      return;
    }

    const movement = {
      id: Date.now(),
      concept: concept.trim(),
      amount: Number(amount),
      type,
      category,
      date: new Date().toLocaleDateString("es-MX"),
    };

    setMovements((previous) => [movement, ...previous]);

    showToast(
      type === "Ingreso"
        ? "Ingreso registrado correctamente."
        : "Gasto registrado correctamente.",
      "success"
    );

    setConcept("");
    setAmount("");
  }

  // Eliminar movimiento
  function deleteMovement(id) {
    setMovements((previous) =>
      previous.filter((item) => item.id !== id)
    );

    showToast("Movimiento eliminado correctamente.", "error");
  }

  // Actualizar presupuesto
  function updateBudget(event) {
    event.preventDefault();

    const value = Number(newBudget);

    if (!value || value <= 0) {
      showToast("Ingresa un presupuesto válido.", "error");
      return;
    }

    setBudget(value);
    localStorage.removeItem(STORAGE_ALERT);

    showToast("Presupuesto actualizado correctamente.");
  }

  // Solicitar permiso para notificaciones
  async function enableNotifications() {
    if (!("Notification" in window)) {
      showToast("Tu navegador no admite notificaciones.", "error");
      return;
    }

    try {
      const permission = await Notification.requestPermission();

      setNotificationPermission(permission);

      if (permission === "granted") {
        setNotificationsEnabled(true);
        localStorage.setItem(STORAGE_NOTIFICATIONS, "true");
        showToast("¡Notificaciones activadas!");

        if (percentage >= 80 && "serviceWorker" in navigator) {
          const registration = await navigator.serviceWorker.ready;

          registration.active?.postMessage({
            type: "BUDGET_ALERT",
            percentage: Math.round(percentage),
            budget,
            expenses: totalExpenses,
          });

          localStorage.setItem(STORAGE_ALERT, String(budget));
        }
      } else {
        showToast(
          "No se concedió el permiso de notificaciones.",
          "warning"
        );
      }
    } catch {
      showToast("No fue posible activar las notificaciones.", "error");
    }
  }

  // Activar o desactivar las notificaciones dentro de Mi Bolsillo
  function toggleNotifications() {
    if (notificationsEnabled) {
      setNotificationsEnabled(false);
      localStorage.setItem(STORAGE_NOTIFICATIONS, "false");
      localStorage.removeItem(STORAGE_ALERT);
      showToast("Notificaciones desactivadas en Mi Bolsillo.", "warning");
      return;
    }

    if (notificationPermission === "granted") {
      setNotificationsEnabled(true);
      localStorage.setItem(STORAGE_NOTIFICATIONS, "true");
      showToast("¡Notificaciones activadas!");
      return;
    }

    enableNotifications();
  }

  // Instalar aplicación
  async function installApp() {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();

    const result = await deferredPrompt.userChoice;

    if (result.outcome === "accepted") {
      setIsInstalled(true);
      showToast("¡Mi Bolsillo se instaló correctamente!");
    }

    setDeferredPrompt(null);
  }

  if (!ready) {
    return <main className="loading">Cargando Mi Bolsillo...</main>;
  }

  return (
    <main className="container">

      <header className="header">
        <div className="brand">
          <div className="brand-icon">♡</div>
          <div>
            <h1>Mi Bolsillo</h1>
            <p>Tu dinero, bajo control.</p>
          </div>
        </div>

        <span className={online ? "connection online" : "connection offline"}>
          <span className="connection-dot"></span>
          {online ? "En línea" : "Modo Offline"}
        </span>
      </header>

      <section className="welcome">
        <h2>¡Hola! 👋</h2>
        <p>Revisa cómo van tus finanzas hoy.</p>
      </section>

      <section className="balance-card">
        <p>Saldo disponible</p>
        <h2>
          ${balance.toLocaleString("es-MX", {
            minimumFractionDigits: 2,
          })}
        </h2>
        <span>MXN · Ingresos menos gastos</span>
      </section>

      <section className="summary">
        <article className="summary-card income">
          <div className="summary-icon">↗</div>
          <p>Total de ingresos</p>
          <h3>
            ${totalIncome.toLocaleString("es-MX", {
              minimumFractionDigits: 2,
            })}
          </h3>
        </article>

        <article className="summary-card expense">
          <div className="summary-icon">↘</div>
          <p>Total de gastos</p>
          <h3>
            ${totalExpenses.toLocaleString("es-MX", {
              minimumFractionDigits: 2,
            })}
          </h3>
        </article>
      </section>

      <section className="card budget-section">
        <div className="section-title">
          <div>
            <h2>Mi presupuesto</h2>
            <p>Controla cuánto dinero puedes gastar.</p>
          </div>
          <span className="budget-icon">♧</span>
        </div>

        <form className="budget-form" onSubmit={updateBudget}>
          <label htmlFor="budget">Límite de presupuesto (MXN)</label>

          <div className="input-group">
            <span>$</span>
            <input
              id="budget"
              type="number"
              min="1"
              step="0.01"
              value={newBudget}
              onChange={(e) => setNewBudget(e.target.value)}
            />
            <button type="submit">Actualizar</button>
          </div>
        </form>

        <div className="progress-info">
          <span>
            Consumido: ${totalExpenses.toLocaleString("es-MX")}
          </span>
          <strong>{percentage.toFixed(1)}%</strong>
        </div>

        <div className="progress-track">
          <div
            className={`progress-fill ${
              percentage >= 100
                ? "danger"
                : percentage >= 80
                ? "warning"
                : ""
            }`}
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        <p className="remaining">
          {totalExpenses >= budget
            ? "Has alcanzado o superado tu límite."
            : `Te quedan $${(budget - totalExpenses).toLocaleString(
                "es-MX",
                { minimumFractionDigits: 2 }
              )} de presupuesto.`}
        </p>

        {percentage >= 80 && (
          <div className="budget-warning">
            ⚠️ Atención: estás cerca de agotar tu presupuesto.
          </div>
        )}
      </section>

      <section className="card form-section">
        <div className="section-title">
          <div>
            <h2>Nuevo movimiento</h2>
            <p>Registra tus ingresos y gastos.</p>
          </div>
          <span className="form-icon">＋</span>
        </div>

        <form onSubmit={addMovement}>
          <label htmlFor="concept">Concepto</label>
          <input
            id="concept"
            type="text"
            placeholder="Ej. Compra de alimentos"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
          />

          <label htmlFor="amount">Monto (MXN)</label>
          <input
            id="amount"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Ej. 150"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <label>Tipo de movimiento</label>
          <div className="type-selector">
            <button
              type="button"
              className={type === "Ingreso" ? "type-btn selected-income" : "type-btn"}
              onClick={() => changeMovementType("Ingreso")}
            >
              ↗ Ingreso
            </button>

            <button
              type="button"
              className={type === "Gasto" ? "type-btn selected-expense" : "type-btn"}
              onClick={() => changeMovementType("Gasto")}
            >
              ↘ Gasto
            </button>
          </div>

          <label htmlFor="category">Categoría</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <button className="primary-btn" type="submit">
            + Registrar movimiento
          </button>
        </form>
      </section>

      <section className="card history-section">
        <div className="section-title">
          <div>
            <h2>Historial de movimientos</h2>
            <p>Consulta tus registros recientes.</p>
          </div>
          <span className="history-icon">▤</span>
        </div>

        {movements.length === 0 ? (
          <div className="empty">
            <span>♡</span>
            <h3>Aún no hay movimientos</h3>
            <p>Cuando registres uno, aparecerá aquí.</p>
          </div>
        ) : (
          <div className="movement-list">
            {movements.map((item) => (
              <article className="movement" key={item.id}>
                <div
                  className={`movement-icon ${
                    item.type === "Ingreso" ? "income-bg" : "expense-bg"
                  }`}
                >
                  {item.type === "Ingreso" ? "↗" : "↘"}
                </div>

                <div className="movement-info">
                  <strong>{item.concept}</strong>
                  <span>{item.category} · {item.date}</span>
                </div>

                <div className="movement-right">
                  <strong className={item.type === "Ingreso" ? "green" : "red"}>
                    {item.type === "Ingreso" ? "+" : "-"}$
                    {item.amount.toLocaleString("es-MX", {
                      minimumFractionDigits: 2,
                    })}
                  </strong>

                  <button
                    className="delete-btn"
                    onClick={() => deleteMovement(item.id)}
                    aria-label={`Eliminar ${item.concept}`}
                    title="Eliminar movimiento"
                  >
                    🗑
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card notification-section">
        <div>
          <h2>Notificaciones</h2>
          <p>
            Recibe una alerta cuando tus gastos lleguen al 80% del presupuesto.
          </p>
          <span className="permission-status">
            Estado: {
              !notificationsEnabled
                ? "Desactivadas en Mi Bolsillo"
                : notificationPermission === "granted"
                ? "Activadas"
                : notificationPermission === "denied"
                ? "Permiso bloqueado en el navegador"
                : "Sin activar"
            }
          </span>
        </div>

        <button
          className="notification-btn"
          onClick={toggleNotifications}
        >
          {notificationsEnabled
            ? "Desactivar notificaciones"
            : "Activar notificaciones"}
        </button>
      </section>

      {!isInstalled && deferredPrompt && (
        <button className="install-btn" onClick={installApp}>
          ↓ Instalar Mi Bolsillo
        </button>
      )}

      <footer>
        <p>Hecho con ♡ · Mi Bolsillo PWA · 2026</p>
        <span>Tus datos permanecen en este dispositivo.</span>
      </footer>

      {toast && (
        <div
          className={`toast ${toast.action}`}
          role="status"
          aria-live="polite"
        >
          <span>
            {toast.action === "success"
              ? "✓"
              : toast.action === "warning"
              ? "⚠"
              : "✕"}
          </span>
          {toast.message}
        </div>
      )}

    </main>
  );
}
