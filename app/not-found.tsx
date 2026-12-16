import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NaoEncontrado() {
  return (
    <div className="flex flex-col items-start gap-4 py-16">
      <h1 className="text-3xl font-bold">Página não encontrada</h1>
      <p className="text-suave">O endereço pode ter mudado. Volte para o início da Liga.</p>
      <Link href="/" className="botao">
        Ir para o início
      </Link>
    </div>
  );
}
