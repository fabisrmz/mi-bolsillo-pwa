
const CACHE_NAME = "mi-bolsillo-cache-v2";

const APP_SHELL = [
  "/",
  "/manifest.json",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png"
];

// Instalar Service Worker
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL);
    })
  );

  self.skipWaiting();
});

// Activar y eliminar cachés anteriores
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );

  self.clients.claim();
});

// Interceptar solicitudes
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Solo solicitudes GET del mismo origen
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Navegación: intentar red y usar caché si no hay conexión
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();

            caches.open(CACHE_NAME).then((cache) => {
              cache.put("/", copy);
            });
          }

          return response;
        })
        .catch(async () => {
          return (
            await caches.match("/") ||
            new Response(
              "No hay conexión y la aplicación todavía no está disponible en caché.",
              {
                headers: {
                  "Content-Type": "text/plain; charset=utf-8"
                }
              }
            )
          );
        })
    );

    return;
  }

  // Recursos: caché primero, después red
  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;

      try {
        const response = await fetch(request);

        if (response.ok) {
          const copy = response.clone();

          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, copy);
        }

        return response;
      } catch {
        return new Response("Recurso no disponible sin conexión.", {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        });
      }
    })
  );
});

// Recibir mensajes de la aplicación
self.addEventListener("message", (event) => {
  if (event.data?.type === "BUDGET_ALERT") {
    const { percentage, budget, expenses } = event.data;

    event.waitUntil(
      self.registration.showNotification(
        "¡Alerta de Mi Bolsillo!",
        {
          body:
            `Has utilizado el ${percentage}% de tu presupuesto. ` +
            `Gastado: $${expenses.toLocaleString("es-MX")} de ` +
            `$${budget.toLocaleString("es-MX")}.`,
          icon: "/icon.svg",
          badge: "/icon.svg",
          tag: "budget-alert",
          data: {
            url: "/"
          }
        }
      )
    );
  }
});

// Al tocar la notificación, abrir la aplicación
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(
    clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then((windowClients) => {
      for (const client of windowClients) {
        if ("focus" in client) {
          return client.focus();
        }
      }

      return clients.openWindow("/");
    })
  );
});
