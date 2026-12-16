import Link from "next/link";
import { redirect } from "next/navigation";
import { sair } from "@/app/entrar/actions";
import { supabaseConfigurado } from "@/lib/env";
import { minhaConta } from "@/lib/conta";
import { usuarioAtual } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";
const ITEM_NAV = `inline-flex min-h-11 shrink-0 items-center rounded-full border border-linha bg-painel px-4 font-semibold text-texto transition hover:border-azul-claro ${FOCO}`;

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigurado()) {
    return (
      <section className="cartao my-10 flex flex-col items-start gap-2">
        <h1 className="text-2xl font-bold">Área do time em breve</h1>
        <p className="text-suave">A área do time ainda não está configurada neste ambiente.</p>
      </section>
    );
  }
  const { user, supabase } = await usuarioAtual();
  if (!user) redirect("/entrar?voltar=/app");
  const { data: times } = await supabase.rpc("v2_meus_times");
  const { tipo } = await minhaConta(supabase);
  const diretor = tipo === "diretor" || (times ?? []).length > 0;

  return (
    <div className="flex flex-col gap-6 py-8">
      <nav
        aria-label="Área logada"
        className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 text-sm sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {diretor && (
          <>
            <Link href="/app" className={ITEM_NAV}>
              Painel do time
            </Link>
            <Link href="/app/jogos/novo" className={`${ITEM_NAV} border-azul bg-azul text-white hover:border-azul-claro`}>
              Marcar jogo
            </Link>
          </>
        )}
        <Link href="/app/jogador" className={ITEM_NAV}>
          Jogador
        </Link>
        <Link href="/app/torcedor" className={ITEM_NAV}>
          Meus times
        </Link>
        <Link href="/app/conta" className={`${ITEM_NAV} font-normal text-suave hover:text-texto`}>
          Conta
        </Link>
        <form action={sair} className="ml-auto shrink-0">
          <button
            className={`inline-flex min-h-11 items-center rounded-full px-4 font-semibold text-suave transition hover:text-texto ${FOCO}`}
          >
            Sair
          </button>
        </form>
      </nav>
      {children}
    </div>
  );
}
