import Image from "next/image";
import Link from "next/link";
import { BotaoConta } from "@/components/BotaoConta";
import { falarComALiga, INSTAGRAM, telefoneLegivel, WHATSAPP_LIGA } from "@/lib/contato";

/* Ícones simples em traço (currentColor), só para a barra mobile. */
function Icone({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const ICONES = {
  inicio: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z",
  rankings: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  inscrever: "M12 5v14M5 12h14",
  comoFunciona: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.5A2.5 2.5 0 1 1 12 12v1M12 17h.01",
};

export function Cabecalho() {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-linha bg-fundo/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/" className="flex min-h-11 items-center gap-3" aria-label="Liga Metrópole SP — início">
            <Image src="/img/lm.svg" alt="" width={38} height={30} priority />
            <span className="font-display text-xl leading-none font-bold tracking-wide uppercase">
              Liga Metrópole
              <span className="block text-[0.65rem] font-semibold tracking-[0.2em] text-azul-claro">
                São Paulo · 2027
              </span>
            </span>
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-1 text-sm">
            <Link href="/#setores" className="link-nav hidden md:inline-flex">
              Rankings
            </Link>
            <Link href="/#modalidades" className="link-nav hidden lg:inline-flex">
              Modalidades
            </Link>
            <Link href="/#como-funciona" className="link-nav hidden md:inline-flex">
              Como funciona
            </Link>
            <Link
              href="/app/inscrever"
              className="link-nav hidden font-semibold text-azul-claro hover:text-texto md:inline-flex"
            >
              Inscrever meu time
            </Link>
            <BotaoConta />
          </nav>
        </div>
      </header>

      {/* Barra inferior do mobile: os 4 caminhos principais sempre à mão.
          O espaço no fim da página é reservado no globals.css (body). */}
      <nav aria-label="Navegação rápida" className="barra-mobile">
        <ul className="barra-mobile-lista">
          <li>
            <Link href="/" className="barra-mobile-item">
              <Icone d={ICONES.inicio} />
              Início
            </Link>
          </li>
          <li>
            <Link href="/#setores" className="barra-mobile-item">
              <Icone d={ICONES.rankings} />
              Rankings
            </Link>
          </li>
          <li>
            <Link href="/app/inscrever" className="barra-mobile-item barra-mobile-item-destaque">
              <span className="barra-mobile-icone">
                <Icone d={ICONES.inscrever} />
              </span>
              Inscrever
            </Link>
          </li>
          <li>
            <Link href="/#como-funciona" className="barra-mobile-item">
              <Icone d={ICONES.comoFunciona} />
              Como funciona
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}

const COLUNAS_RODAPE = [
  {
    titulo: "A Liga",
    links: [
      { href: "/#setores", texto: "Setores e rankings" },
      { href: "/#modalidades", texto: "Modalidades" },
      { href: "/#como-funciona", texto: "Como funciona" },
      { href: "/#calendario", texto: "Calendário 2027" },
      { href: "/#duvidas", texto: "Dúvidas" },
      { href: "/#fundadores", texto: "Times Fundadores" },
    ],
  },
  {
    titulo: "Participar",
    links: [
      { href: "/app/inscrever", texto: "Inscrever meu time" },
      { href: "/entrar?modo=cadastro&tipo=jogador", texto: "Sou jogador" },
      { href: "/entrar?modo=cadastro&tipo=torcedor", texto: "Sou torcedor" },
      { href: "/app", texto: "Entrar na minha conta" },
    ],
  },
  {
    titulo: "Institucional",
    links: [
      { href: "/termos", texto: "Termos de Uso" },
      { href: "/privacidade", texto: "Política de Privacidade" },
    ],
  },
];

export function Rodape() {
  return (
    <footer className="mt-20 border-t border-linha bg-painel/60">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Link href="/" className="flex min-h-11 items-center gap-3" aria-label="Liga Metrópole SP — início">
              <Image src="/img/lm.svg" alt="" width={44} height={35} />
              <span className="font-display text-2xl leading-none font-bold tracking-wide uppercase">
                Liga Metrópole
                <span className="block text-[0.65rem] font-semibold tracking-[0.2em] text-azul-claro">
                  São Paulo · temporada 2027
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-suave">
              A várzea oficializada: todo jogo entre times da Liga vale ponto no ranking do setor, o ano todo. Abertura
              em 07/03/2027.
            </p>
            <p className="mt-4 flex flex-wrap gap-2">
              <span className="selo selo-verde">
                <span className="selo-ponto" aria-hidden="true" />
                Norte: inscrições abertas
              </span>
              <span className="selo text-suave">Sul · Leste · Oeste · Guarulhos: em breve</span>
            </p>
            <ul className="mt-4 flex flex-col">
              <li>
                <a
                  href={falarComALiga("Oi! Vim pelo site da Liga Metrópole e tenho uma dúvida.")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-azul-claro hover:text-texto hover:underline"
                >
                  WhatsApp {telefoneLegivel(WHATSAPP_LIGA)}
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
              <li>
                <a
                  href={INSTAGRAM}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-azul-claro hover:text-texto hover:underline"
                >
                  Instagram @ligametropole
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
            </ul>
          </div>

          {COLUNAS_RODAPE.map((coluna) => (
            <nav key={coluna.titulo} aria-label={coluna.titulo}>
              <h2 className="text-lg font-bold tracking-wide">{coluna.titulo}</h2>
              <ul className="mt-3 flex flex-col">
                {coluna.links.map((link) => (
                  <li key={link.href + link.texto}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-sm text-suave hover:text-texto hover:underline"
                    >
                      {link.texto}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-linha pt-6 text-sm text-suave sm:flex-row sm:items-center sm:justify-between">
          <p>Liga Metrópole SP · campo, fut 7 e salão · rankings de mandantes e visitantes</p>
          <p>R$ 99/mês por time em 2027 · fundador sem inscrição até 28/02/2027</p>
        </div>
      </div>
    </footer>
  );
}
