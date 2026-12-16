import Link from "next/link";
import { redirect } from "next/navigation";
import { sair } from "@/app/entrar/actions";
import { supabaseConfigurado } from "@/lib/env";
import { usuarioAtual } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigurado()) {
    return <p className="cartao my-10 text-suave">A área do time ainda não está configurada neste ambiente.</p>;
  }
  const { user } = await usuarioAtual();
  if (!user) redirect("/entrar?voltar=/app");

  return (
    <div className="flex flex-col gap-6 py-8">
      <nav className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/app" className="selo px-3 py-1.5 text-texto hover:border-azul-claro">
          Painel do time
        </Link>
        <Link href="/app/jogos/novo" className="selo px-3 py-1.5 text-texto hover:border-azul-claro">
          Marcar jogo
        </Link>
        <form action={sair} className="ml-auto">
          <button className="text-suave hover:text-texto">Sair</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
