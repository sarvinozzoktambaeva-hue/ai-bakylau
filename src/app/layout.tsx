import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "ЖИ негізіндегі бақылау тапсырмалары",
  description:
    "7-сынып «Информатика және жасанды интеллект» пәні бойынша ФБ және БЖБ тапсырмаларын жасанды интеллект арқылы әзірлеу",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk">
      <body className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-400">
          Дипломдық жоба · «Жасанды интеллект негізінде бақылау тапсырмаларын әзірлеу»
        </footer>
      </body>
    </html>
  );
}
