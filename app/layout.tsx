
import "./globals.css";


export const metadata = {
  title: "Mi Bolsillo | Gestión de gastos",
  description: "Administra tus ingresos y gastos sin conexión.",
  applicationName: "Mi Bolsillo",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" }
    ],
    shortcut: "/icon-192.png",
    apple: "/icon-192.png"
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Mi Bolsillo"
  }
};


export const viewport = {
  themeColor: "#E9E1FA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
