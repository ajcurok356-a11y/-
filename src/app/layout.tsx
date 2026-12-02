import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ТилОюн — Кыргызча & English в виде игры для студентов",
  description:
    "Интерактивная игровая платформа для студентов по изучению кыргызского и английского языков: блиц-игры, мемори, конструктор фраз, босс-дуэли, карточки и рейтинг ВУЗов. Доступен Android APK.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/app-icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "ТилОюн",
    statusBarStyle: "black-translucent",
  },
  applicationName: "ТилОюн",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased selection:bg-indigo-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
