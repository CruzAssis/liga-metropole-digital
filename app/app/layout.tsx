import Link from "next/link";
import { redirect } from "next/navigation";
import { sair } from "@/app/entrar/actions";
import { supabaseConfigurado } from "@/lib/env";
import { minhaConta } from "@/lib/conta";
import { usuarioAtual } from "@/lib/supabase/server";
import type { MeuTime } from "@/lib/tipos";

export const dynamic = "force-dynamic";

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";
const ITEM_BASE = `inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 transition hover:border-azul-claro ${FOCO}`;
const ITEM_NAV = `${ITEM_BASE} border-linha bg-painel font-semibold text-texto`;
const ITEM_DESTAQUE = `${ITEM_BASE} border-azul bg-azul font-semibold text-white`;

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
  const [{ data: times }, { tipo }, { data: admin }] = await Promise.all([
    supabase.rpc("v2_meus_times"),
    minhaConta(supabase),
    supabase.rpc("v2_sou_admin"),
  ]);
  const meusTimes = (times ?? []) as MeuTime[];
  const diretor = tipo === "diretor" || meusTimes.length > 0;
  const podeMarcar = meusTimes.some((t) => t.status === "approved");

  return (
    <div className="flex flex-col gap-6 py-8">
      <nav
        aria-label="Área logada"
        className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 text-sm sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {admin === true && (
          <Link href="/app/organizacao" className={ITEM_NAV}>
            Organização
          </Link>
        )}
        {diretor && (
          <Link href="/app" className={ITEM_NAV}>
            Painel do time
          </Link>
        )}
        {podeMarcar && (
          <Link href="/app/jogos/novo" className={ITEM_DESTAQUE}>
            Marcar jogo
          </Link>
        )}
        <Link href="/app/jogador" className={ITEM_NAV}>
          Jogador
        </Link>
        <Link href="/app/torcedor" className={ITEM_NAV}>
          Meus times
        </Link>
        <Link href="/app/conta" className={`${ITEM_BASE} border-linha bg-painel text-suave hover:text-texto`}>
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
