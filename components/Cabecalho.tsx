import Image from "next/image";
import Link from "next/link";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-20 border-b border-linha bg-fundo/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/img/lm.svg" alt="" width={38} height={30} priority />
          <span className="font-display text-xl font-bold uppercase tracking-wide">Liga Metrópole</span>
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1 text-sm sm:gap-3">
          <Link href="/#setores" className="hidden rounded-lg px-3 py-2 text-suave hover:text-texto sm:inline">
            Setores
          </Link>
          <Link href="/#como-funciona" className="hidden rounded-lg px-3 py-2 text-suave hover:text-texto sm:inline">
            Como funciona
          </Link>
          <Link href="/app/inscrever" className="hidden rounded-lg px-3 py-2 text-suave hover:text-texto md:inline">
            Inscrever meu time
          </Link>
          <Link href="/app" className="botao min-h-10 px-4 py-2 text-sm">
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="mt-16 border-t border-linha">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-suave">
        <nav aria-label="Rodapé" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/#setores" className="hover:text-texto hover:underline">
            Setores e rankings
          </Link>
          <Link href="/#como-funciona" className="hover:text-texto hover:underline">
            Como funciona
          </Link>
          <Link href="/app/inscrever" className="hover:text-texto hover:underline">
            Inscrever meu time
          </Link>
          <Link href="/entrar" className="hover:text-texto hover:underline">
            Entrar
          </Link>
          <Link href="/termos" className="hover:text-texto hover:underline">
            Termos de Uso
          </Link>
          <Link href="/privacidade" className="hover:text-texto hover:underline">
            Política de Privacidade
          </Link>
          <a
            href="https://www.instagram.com/ligametropole"
            target="_blank"
            rel="noreferrer"
            className="hover:text-texto hover:underline"
          >
            Instagram @ligametropole
          </a>
        </nav>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
          <p>Liga Metrópole SP · temporada 2027 · abertura em 07/03/2027</p>
          <p>Norte (inscrições abertas) · Sul · Leste · Oeste · Guarulhos (em breve)</p>
        </div>
      </div>
    </footer>
  );
}
