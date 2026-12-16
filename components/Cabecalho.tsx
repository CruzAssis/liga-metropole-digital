import Image from "next/image";
import Link from "next/link";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-20 border-b border-linha bg-fundo/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <Image src="/img/escudo.png" alt="" width={30} height={41} priority />
          <span className="text-lg font-bold tracking-tight">
            Liga Metrópole <span className="text-azul-claro">SP</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-3">
          <Link href="/#setores" className="hidden rounded-lg px-3 py-2 text-suave hover:text-texto sm:inline">
            Rankings
          </Link>
          <Link href="/#como-funciona" className="hidden rounded-lg px-3 py-2 text-suave hover:text-texto sm:inline">
            Como funciona
          </Link>
          <Link href="/app" className="botao min-h-10 px-4 py-2 text-sm">
            Área do time
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Rodape() {
  return (
    <footer className="mt-16 border-t border-linha">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-8 text-sm text-suave sm:flex-row sm:justify-between">
        <p>Liga Metrópole SP · temporada 2027</p>
        <p>Norte · Sul · Leste · Oeste · Guarulhos</p>
      </div>
    </footer>
  );
}
