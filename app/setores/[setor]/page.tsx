import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { supabaseConfigurado } from "@/lib/env";
import { infoDaModalidade, MODALIDADES, modalidadeDe, modalidadeInvalida, type Modalidade } from "@/lib/modalidades";
import { classificados, MINIMO_JOGOS_2A_FASE, ordenarRanking, primeiraDivisaoPorTamanho } from "@/lib/regras";
import { SETORES, setorPorSlug, TEMPORADA_ATUAL } from "@/lib/setores";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { LinhaRankingBanco } from "@/lib/tipos";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ setor: string }>;
  searchParams: Promise<{ modalidade?: string | string[] }>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const setor = setorPorSlug((await params).setor);
  const modalidade = infoDaModalidade(modalidadeDe((await searchParams).modalidade));
  return { title: setor ? `Ranking ${setor.nome} · ${modalidade.nome}` : "Página não encontrada" };
}

function linkDoRanking(slug: string, modalidade: Modalidade) {
  return modalidade === "campo" ? `/setores/${slug}` : `/setores/${slug}?modalidade=${modalidade}`;
}

async function carregarRanking(zona: string, modalidade: Modalidade): Promise<LinhaRankingBanco[] | null> {
  if (!supabaseConfigurado()) return null;
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("v2_ranking", {
      _zona: zona,
      _temporada: TEMPORADA_ATUAL,
      _modalidade: modalidade,
    });
    if (error) return null;
    return (data ?? []) as LinhaRankingBanco[];
  } catch {
    return null;
  }
}

function Tabela({
  titulo,
  linhas,
  inscricoesAbertas,
}: {
  titulo: string;
  linhas: LinhaRankingBanco[];
  inscricoesAbertas: boolean;
}) {
  const ordenadas = ordenarRanking(linhas);
  const { vagas, lista } = classificados(linhas);
  const naZona = new Set(lista.map((l) => l.team_id));
  const primeiraDivisao = primeiraDivisaoPorTamanho(linhas.length);

  return (
    <section className="cartao overflow-hidden p-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-linha px-5 py-4">
        <h2 className="text-xl font-bold">{titulo}</h2>
        <p className="text-sm text-suave">
          {linhas.length} {linhas.length === 1 ? "time" : "times"} ·{" "}
          {vagas > 0
            ? `${vagas} vão para o mata-mata · 1ª divisão: ${primeiraDivisao} primeiros`
            : "o mata-mata abre com 12 times no ranking"}
        </p>
      </div>
      {ordenadas.length === 0 ? (
        <p className="px-5 py-8 text-suave">
            Nenhum time aprovado ainda.
            {inscricoesAbertas
              ? " Inscreva seu time: quem entra até 28/02/2027 é Time Fundador, sem inscrição e sem limite de inscritos."
              : " As inscrições deste setor abrem em breve — entre na lista de interesse pelo Instagram @ligametropole."}
          </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-suave">
              <tr>
                <th className="px-5 py-3">#</th>
                <th className="py-3">Time</th>
                <th className="px-2 py-3 text-right">Pts</th>
                <th className="px-2 py-3 text-right">J</th>
                <th className="px-2 py-3 text-right">V</th>
                <th className="px-2 py-3 text-right">E</th>
                <th className="px-2 py-3 text-right">D</th>
                <th className="px-2 py-3 text-right">SG</th>
                <th className="px-5 py-3 text-right">%</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((l, i) => (
                <tr key={l.team_id} className="border-t border-linha">
                  <td className="px-5 py-3">
                    <span
                      className={
                        naZona.has(l.team_id)
                          ? "inline-flex size-7 items-center justify-center rounded-full bg-azul font-bold text-white"
                          : "inline-flex size-7 items-center justify-center text-suave"
                      }
                    >
                      {i + 1}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className="font-semibold">{l.nome}</span>
                    {l.fundador && <span className="selo ml-2 border-azul/60 text-azul-claro">Fundador</span>}
                    {l.jogos < MINIMO_JOGOS_2A_FASE && (
                      <span className="block text-xs text-suave">
                        faltam {MINIMO_JOGOS_2A_FASE - l.jogos} jogos para poder se classificar
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-3 text-right text-base font-bold">{l.pontos}</td>
                  <td className="px-2 py-3 text-right">{l.jogos}</td>
                  <td className="px-2 py-3 text-right">{l.vitorias}</td>
                  <td className="px-2 py-3 text-right">{l.empates}</td>
                  <td className="px-2 py-3 text-right">{l.derrotas}</td>
                  <td className="px-2 py-3 text-right">{l.saldo}</td>
                  <td className="px-5 py-3 text-right text-suave">{Number(l.aproveitamento).toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default async function PaginaSetor({ params, searchParams }: Props) {
  const setor = setorPorSlug((await params).setor);
  if (!setor) notFound();
  const parametroModalidade = (await searchParams).modalidade;
  if (modalidadeInvalida(parametroModalidade)) redirect(`/setores/${setor.slug}`);
  const modalidade = modalidadeDe(parametroModalidade);
  const info = infoDaModalidade(modalidade);
  const linhas = await carregarRanking(setor.zona, modalidade);

  return (
    <div className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-3">
        <Link href="/#setores" className="text-sm text-suave hover:text-texto">
          ← Todos os setores
        </Link>
        <h1 className="text-3xl font-bold">
          Liga Metrópole {setor.nome} <span className="text-suave">· {info.nome}</span>
        </h1>
        <p className="text-suave">
          Temporada {TEMPORADA_ATUAL}, abertura em 07/03/2027, {info.nome.toLowerCase()} ({info.detalhe}). Todo jogo
          entre times da Liga na mesma modalidade vale ponto, inclusive contra times de outros setores. Em azul, quem
          estaria no mata-mata hoje (mínimo de {MINIMO_JOGOS_2A_FASE} jogos).
        </p>
        {setor.inscricoesAbertas ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/app/inscrever" className="botao">
              Inscrever meu time
            </Link>
            <span className="text-sm text-suave">
              Inscrições abertas no Setor Norte, sem limite de inscritos. Fundador sem inscrição até 28/02/2027.
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <a href="https://ig.me/m/ligametropole" target="_blank" rel="noreferrer" className="botao-secundario">
              Entrar na lista de interesse
            </a>
            <span className="text-sm text-suave">
              As inscrições do Setor {setor.nome} ainda não abriram. Por enquanto, só o Setor Norte recebe inscrição.
            </span>
          </div>
        )}
        <nav aria-label="Modalidade" className="flex flex-wrap gap-2">
          {MODALIDADES.map((m) => (
            <Link
              key={m.slug}
              href={linkDoRanking(setor.slug, m.slug)}
              className={m.slug === modalidade ? "selo border-azul bg-azul text-white" : "selo text-suave hover:text-texto"}
            >
              {m.nome}
            </Link>
          ))}
        </nav>
        <nav aria-label="Setor" className="flex flex-wrap gap-2">
          {SETORES.map((s) => (
            <Link
              key={s.slug}
              href={linkDoRanking(s.slug, modalidade)}
              className={
                s.slug === setor.slug ? "selo border-azul-claro text-texto" : "selo text-suave hover:text-texto"
              }
            >
              {s.nome}
              {!s.inscricoesAbertas && <span className="ml-1 text-xs">(em breve)</span>}
            </Link>
          ))}
        </nav>
      </div>

      {linhas === null ? (
        <p className="cartao text-suave">O ranking ainda não está disponível. Volte em breve.</p>
      ) : (
        <div className="grid gap-6">
          <Tabela titulo="Ranking de mandantes" inscricoesAbertas={setor.inscricoesAbertas} linhas={linhas.filter((l) => l.ranking_tipo === "mandantes")} />
          <Tabela titulo="Ranking de visitantes" inscricoesAbertas={setor.inscricoesAbertas} linhas={linhas.filter((l) => l.ranking_tipo === "visitantes")} />
        </div>
      )}
    </div>
  );
}
