import type { Metadata, Viewport } from "next";
import { Cabecalho, Rodape } from "@/components/Cabecalho";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Liga Metrópole SP — a várzea valendo ponto o ano todo",
    template: "%s · Liga Metrópole SP",
  },
  description:
    "Mandantes e visitantes de 5 setores de São Paulo: todo jogo entre times da Liga vale ponto, com mata-mata e final no fim do ano.",
  icons: { icon: "/favicon.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#090d14",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh">
        <Cabecalho />
        <main className="mx-auto max-w-5xl px-4">{children}</main>
        <Rodape />
      </body>
    </html>
  );
}
