import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Cabecalho, Rodape } from "@/components/Cabecalho";
import { SITE } from "@/lib/contato";
import "./globals.css";

// Fontes servidas pelo próprio site: abrem mais rápido no 4G do campo do que vindo do Google.
const barlow = localFont({
  src: [
    { path: "./fontes/barlow-latin-400-normal.woff2", weight: "400" },
    { path: "./fontes/barlow-latin-500-normal.woff2", weight: "500" },
    { path: "./fontes/barlow-latin-600-normal.woff2", weight: "600" },
    { path: "./fontes/barlow-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--fonte-texto",
  display: "swap",
});
const barlowCondensed = localFont({
  src: [
    { path: "./fontes/barlow-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "./fontes/barlow-condensed-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--fonte-titulo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Liga Metrópole SP — a várzea valendo ponto o ano todo",
    template: "%s · Liga Metrópole SP",
  },
  description:
    "Mandantes e visitantes de 5 setores de São Paulo: todo jogo entre times da Liga vale ponto, com mata-mata e final no fim do ano. Inscrições abertas no Setor Norte; abertura em 07/03/2027.",
  icons: { icon: "/favicon.png", apple: "/icons/icon-192.png" },
  // A imagem da prévia (WhatsApp, Instagram) é app/opengraph-image.jpg.
  openGraph: { type: "website", locale: "pt_BR", siteName: "Liga Metrópole SP" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#090d14",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${barlowCondensed.variable}`}>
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
