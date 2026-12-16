import type { Metadata, Viewport } from "next";
import { Cabecalho, Rodape } from "@/components/Cabecalho";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Liga Metrópole SP — a várzea valendo ponto o ano todo",
    template: "%s · Liga Metrópole SP",
  },
  description:
    "Mandantes e visitantes de 5 setores de São Paulo: todo jogo entre times da Liga vale ponto, com mata-mata e final no fim do ano. Inscrições abertas no Setor Norte; abertura em 07/03/2027.",
  icons: { icon: "/favicon.png", apple: "/icons/icon-192.png" },
};

export const viewport: Viewport = {
  themeColor: "#090d14",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh">
        <a href="#conteudo" className="pular-conteudo">
          Pular para o conteúdo
        </a>
        <Cabecalho />
        <main id="conteudo" className="mx-auto max-w-6xl px-4">
          {children}
        </main>
        <Rodape />
      </body>
    </html>
  );
}
