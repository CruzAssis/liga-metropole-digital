import type { Metadata } from "next";
import Link from "next/link";
import { FormularioRedefinir } from "@/components/EntrarFormularios";

export const metadata: Metadata = { title: "Redefinir senha" };

export default function PaginaRedefinir() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <div>
        <h1 className="text-3xl font-bold">Redefinir senha</h1>
        <p className="mt-2 text-suave">Escolha uma senha nova para a sua conta da Liga Metrópole SP.</p>
      </div>
      <div className="cartao">
        <FormularioRedefinir />
      </div>
      <p className="text-center text-sm text-suave">
        O link expirou?{" "}
        <Link href="/entrar?modo=recuperar" className="text-azul-claro hover:underline">
          Pedir um novo link
        </Link>
      </p>
    </div>
  );
}
