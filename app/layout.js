import "./globals.css";

export const metadata = {
  title: "Mi Bolsillo | Gestión de gastos",
  description: "Administra tus ingresos y gastos sin conexión.",
  applicationName: "Mi Bolsillo",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Mi Bolsillo",
  },
};

export const viewport = {
  themeColor: "#E9E1FA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}