import type { Metadata } from "next";
import Link from "next/link";
import { Avisos, type Aviso } from "@/components/Avisos";
import { infoDaModalidade, MODALIDADES, modalidadeDe } from "@/lib/modalidades";
import { nomeDoSetor, SETORES, setorPorSlug } from "@/lib/setores";
import { usuarioAtual } from "@/lib/supabase/server";
import { seguirTime } from "./actions";

export const metadata: Metadata = { title: "Meus times" };

type Seguido = { team_id: string; nome: string; modalidade: string; zona: string | null; ranking_tipo: string };
type TimeSetor = { team_id: string; nome: string; ranking_tipo: string; bairro: string | null };
type Props = { searchParams: Promise<{ setor?: string; modalidade?: string }> };

export default async function AreaTorcedor({ searchParams }: Props) {
  const { setor: slug, modalidade: mod } = await searchParams;
  const setor = setorPorSlug(slug ?? "") ?? SETORES[0];
  const modalidade = modalidadeDe(mod);
  const { supabase } = await usuarioAtual();
  const [{ data: sg }, { data: av }, { data: lista }] = await Promise.all([
    supabase.rpc("v2_times_seguidos"),
    supabase.rpc("v2_avisos"),
    supabase.rpc("v2_times_do_setor", { _zona: setor.zona, _modalidade: modalidade }),
  ]);
  const seguidos = (sg ?? []) as Seguido[];
  const avisos = (av ?? []) as Aviso[];
  const idsSeguidos = new Set(seguidos.map((s) => s.team_id));
  const abas = MODALIDADES.filter((m) => m.inscricoesAbertas || m.slug === modalidade);
  const times = (lista ?? []) as TimeSetor[];

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold">Meus times</h1>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Avisos</h2>
        <Avisos avisos={avisos} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Times que eu sigo</h2>
        {seguidos.length === 0 ? (
          <p className="text-sm text-suave">Você ainda não segue nenhum time. Escolha abaixo.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {seguidos.map((s) => (
              <li key={s.team_id} className="cartao flex items-center justify-between gap-3 p-4">
                <span>
                  <span className="font-semibold">{s.nome}</span>
                  <span className="block text-sm text-suave">
                    {infoDaModalidade(modalidadeDe(s.modalidade)).nome} · {nomeDoSetor(s.zona)} · {s.ranking_tipo}
                  </span>
                </span>
                <form action={seguirTime}>
                  <input type="hidden" name="time" value={s.team_id} />
                  <button name="seguir" value="nao" className="text-sm text-suave hover:text-erro">
                    Deixar de seguir
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="cartao flex flex-col gap-4">
        <h2 className="text-xl font-bold">Seguir times</h2>
        {abas.length > 1 && (
          <nav aria-label="Modalidade" className="flex flex-wrap gap-2">
            {abas.map((m) => (
              <Link
                key={m.slug}
                href={`/app/torcedor?setor=${setor.slug}&modalidade=${m.slug}`}
                className={m.slug === modalidade ? "selo border-azul bg-azul text-white" : "selo text-suave hover:text-texto"}
              >
                {m.nome}
              </Link>
            ))}
          </nav>
        )}
        <nav aria-label="Setor" className="flex flex-wrap gap-2">
          {SETORES.map((s) => (
            <Link
              key={s.slug}
              href={`/app/torcedor?setor=${s.slug}${modalidade === "campo" ? "" : `&modalidade=${modalidade}`}`}
              className={s.slug === setor.slug ? "selo border-azul-claro text-texto" : "selo text-suave hover:text-texto"}
            >
              {s.nome}
            </Link>
          ))}
        </nav>
        {times.length === 0 ? (
          <p className="text-sm text-suave">Nenhum time aprovado neste setor ainda.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {times.map((t) => {
              const sigo = idsSeguidos.has(t.team_id);
              return (
                <li key={t.team_id} className="flex items-center justify-between gap-3 rounded-xl border border-linha p-3">
                  <span>
                    <span className="font-semibold">{t.nome}</span>
                    <span className="block text-sm text-suave">
                      {t.ranking_tipo}
                      {t.bairro ? ` · ${t.bairro}` : ""}
                    </span>
                  </span>
                  <form action={seguirTime}>
                    <input type="hidden" name="time" value={t.team_id} />
                    <button
                      name="seguir"
                      value={sigo ? "nao" : "sim"}
                      className={sigo ? "botao-secundario min-h-9 px-3 py-1 text-sm" : "botao min-h-9 px-3 py-1 text-sm"}
                    >
                      {sigo ? "Seguindo" : "Seguir"}
                    </button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
