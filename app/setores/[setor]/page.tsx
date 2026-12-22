import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LISTA_DE_INTERESSE } from "@/lib/contato";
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

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";

function Tabela({
  titulo,
  linhas,
  inscricoesAbertas,
  aindaFechado,
  nomeDoSetorAtual,
}: {
  titulo: string;
  linhas: LinhaRankingBanco[];
  inscricoesAbertas: boolean;
  aindaFechado: string;
  nomeDoSetorAtual: string;
}) {
  const ordenadas = ordenarRanking(linhas);
  const { vagas, lista } = classificados(linhas);
  const naZona = new Set(lista.map((l) => l.team_id));
  const primeiraDivisao = primeiraDivisaoPorTamanho(linhas.length);
  const faltamParaMataMata = 12 - linhas.length;

  return (
    <section className="cartao overflow-hidden p-0">
      <div className="flex flex-col gap-2 border-b border-linha px-5 py-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-2xl font-bold">{titulo}</h2>
          <span className="selo text-suave">
            {linhas.length} {linhas.length === 1 ? "time" : "times"}
          </span>
        </div>
        <p className="text-sm text-suave">
          {vagas > 0
            ? `${vagas} vão para o mata-mata · 1ª divisão: ${primeiraDivisao} primeiros`
            : linhas.length > 0
              ? `O mata-mata abre com 12 times no ranking — ${faltamParaMataMata === 1 ? "falta 1 time" : `faltam ${faltamParaMataMata} times`}`
              : "O mata-mata abre com 12 times no ranking"}
        </p>
        {vagas > 0 && (
          <p className="flex items-center gap-2 text-sm text-suave">
            <span aria-hidden="true" className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-azul text-xs font-bold text-white">
              ✓
            </span>
            Em azul, quem estaria no mata-mata hoje (mínimo de {MINIMO_JOGOS_2A_FASE} jogos).
          </p>
        )}
      </div>
      {ordenadas.length === 0 ? (
        <div className="flex flex-col items-start gap-3 px-5 py-8">
          <p className="font-display text-2xl font-bold uppercase">Nenhum time ainda</p>
          <p className="max-w-prose text-suave">
            {inscricoesAbertas
              ? "Seja o primeiro fundador deste ranking. Quem entra até 28/02/2027 é Time Fundador, sem inscrição e sem limite de inscritos."
              : `${aindaFechado} Entre na lista de interesse e a Liga avisa quando abrir.`}
          </p>
          {inscricoesAbertas ? (
            <Link href="/app/inscrever" className={`botao w-full sm:w-auto ${FOCO}`}>
              Inscrever meu time
            </Link>
          ) : (
            <a
              href={LISTA_DE_INTERESSE}
              target="_blank"
              rel="noreferrer"
              className={`botao-secundario w-full sm:w-auto ${FOCO}`}
            >
              Entrar na lista de interesse
            </a>
          )}
        </div>
      ) : (
        <>
          <p aria-hidden="true" className="px-5 pt-3 text-xs text-suave sm:hidden">
            Arraste a tabela para o lado para ver todos os números →
          </p>
          <div
            role="region"
            aria-label={`${titulo}: tabela rolável`}
            tabIndex={0}
            className={`overflow-x-auto ${FOCO}`}
          >
            <table className="w-full min-w-[560px] text-sm tabular-nums">
              <caption className="sr-only">
                {titulo} do Setor {nomeDoSetorAtual}, temporada {TEMPORADA_ATUAL}. Posição, time, pontos, jogos,
                vitórias, empates, derrotas, saldo de gols e aproveitamento. Em azul, quem estaria no mata-mata hoje.
              </caption>
              <thead className="text-left text-xs uppercase tracking-wide text-suave">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">
                    <span aria-hidden="true">#</span>
                    <span className="sr-only">Posição</span>
                  </th>
                  <th scope="col" className="py-3 font-semibold">Time</th>
                  <th scope="col" className="px-2 py-3 text-right font-semibold">Pts</th>
                  <th scope="col" className="px-2 py-3 text-right font-semibold">J</th>
                  <th scope="col" className="px-2 py-3 text-right font-semibold">V</th>
                  <th scope="col" className="px-2 py-3 text-right font-semibold">E</th>
                  <th scope="col" className="px-2 py-3 text-right font-semibold">D</th>
                  <th scope="col" className="px-2 py-3 text-right font-semibold">SG</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">%</th>
                </tr>
              </thead>
              <tbody>
                {ordenadas.map((l, i) => {
                  const classificado = naZona.has(l.team_id);
                  const faltamJogos = MINIMO_JOGOS_2A_FASE - l.jogos;
                  return (
                    <tr key={l.team_id} className={`border-t border-linha ${classificado ? "bg-azul/10" : ""}`}>
                      <td className="px-5 py-3">
                        <span
                          className={
                            classificado
                              ? "inline-flex size-8 items-center justify-center rounded-full bg-azul font-display text-lg font-bold text-white"
                              : "inline-flex size-8 items-center justify-center font-display text-lg font-bold text-suave"
                          }
                        >
                          {i + 1}
                        </span>
                        {classificado && <span className="sr-only">(na zona do mata-mata)</span>}
                      </td>
                      <th scope="row" className="py-3 text-left font-normal">
                        <span className="font-semibold">{l.nome}</span>
                        {l.fundador && <span className="selo ml-2 border-azul/60 text-azul-claro">Fundador</span>}
                        {faltamJogos > 0 && (
                          <span className="block text-xs text-suave">
                            {faltamJogos === 1
                              ? "falta 1 jogo para poder se classificar"
                              : `faltam ${faltamJogos} jogos para poder se classificar`}
                          </span>
                        )}
                      </th>
                      <td className="px-2 py-3 text-right text-lg font-bold">{l.pontos}</td>
                      <td className="px-2 py-3 text-right">{l.jogos}</td>
                      <td className="px-2 py-3 text-right">{l.vitorias}</td>
                      <td className="px-2 py-3 text-right">{l.empates}</td>
                      <td className="px-2 py-3 text-right">{l.derrotas}</td>
                      <td className="px-2 py-3 text-right">{l.saldo}</td>
                      <td className="px-5 py-3 text-right text-suave">{Number(l.aproveitamento).toFixed(0)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-linha px-5 py-3 text-xs text-suave">
            Pts pontos · J jogos · V vitórias · E empates · D derrotas · SG saldo de gols · % aproveitamento
          </p>
        </>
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
  const abertas = setor.inscricoesAbertas && info.inscricoesAbertas;
  const aindaFechado = info.inscricoesAbertas
    ? `As inscrições do Setor ${setor.nome} ainda não abriram.`
    : `As inscrições de ${info.nome.toLowerCase()} ainda não abriram.`;
  // Só o que recebe inscrição aparece como aba. Quem chega por um link antigo de fut 7 ou salão vê a dele e a volta.
  const abas = MODALIDADES.filter((m) => m.inscricoesAbertas || m.slug === modalidade);

  return (
    <div className="flex flex-col gap-6 py-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/#setores"
          className={`inline-flex min-h-11 items-center self-start rounded-lg text-sm text-suave hover:text-texto ${FOCO}`}
        >
          ← Todos os setores
        </Link>

        <div className="flex flex-col gap-2">
          <p>
            {abertas ? (
              <span className="selo border-verde/60 text-verde">
                <span aria-hidden="true" className="mr-1.5 size-2 rounded-full bg-verde" />
                Inscrições abertas
              </span>
            ) : (
              <span className="selo border-alerta/60 text-alerta">
                <span aria-hidden="true" className="mr-1.5 size-2 rounded-full bg-alerta" />
                Inscrições em breve
              </span>
            )}
          </p>
          <h1 className="text-4xl font-bold sm:text-5xl">
            Setor {setor.nome} <span className="text-suave">· {info.nome}</span>
          </h1>
          <p className="max-w-prose text-suave">
            Liga Metrópole SP, {info.detalhe}, temporada {TEMPORADA_ATUAL}, abertura em 07/03/2027. Todo jogo entre
            times da Liga vale ponto, inclusive contra times de outros setores.
          </p>
        </div>

        <div className="cartao flex flex-col gap-3 border-l-4 border-l-azul sm:flex-row sm:items-center">
          {abertas ? (
            <>
              <p className="flex-1 text-suave">
                <strong className="text-texto">Inscrições abertas para time de campo do Setor Norte</strong>, sem limite
                de inscritos. Fundador sem inscrição até 28/02/2027.
              </p>
              <Link href="/app/inscrever" className={`botao w-full shrink-0 sm:w-auto ${FOCO}`}>
                Inscrever meu time
              </Link>
            </>
          ) : (
            <>
              <p className="flex-1 text-suave">
                <strong className="text-texto">{aindaFechado}</strong> Por enquanto, a Liga recebe só time de campo do
                Setor Norte. Entre na lista de interesse pelo direct @ligametropole.
              </p>
              <a
                href={LISTA_DE_INTERESSE}
                target="_blank"
                rel="noreferrer"
                className={`botao-secundario w-full shrink-0 sm:w-auto ${FOCO}`}
              >
                Entrar na lista de interesse
              </a>
            </>
          )}
        </div>

        {abas.length > 1 && (
          <nav aria-label="Modalidade" className="flex gap-2">
            {abas.map((m) => {
              const ativa = m.slug === modalidade;
              return (
                <Link
                  key={m.slug}
                  href={linkDoRanking(setor.slug, m.slug)}
                  aria-current={ativa ? "page" : undefined}
                  className={`flex min-h-14 flex-1 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition ${FOCO} ${
                    ativa
                      ? "border-azul bg-azul text-white"
                      : "border-linha bg-painel text-suave hover:border-azul-claro hover:text-texto"
                  }`}
                >
                  <span className="font-display text-xl font-bold uppercase leading-none">{m.nome}</span>
                  <span className={`mt-1 text-xs leading-none ${ativa ? "text-white/85" : "text-suave"}`}>
                    {m.detalhe}
                  </span>
                </Link>
              );
            })}
          </nav>
        )}

        <nav aria-label="Setor" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {SETORES.map((s) => {
            const ativo = s.slug === setor.slug;
            return (
              <Link
                key={s.slug}
                href={linkDoRanking(s.slug, modalidade)}
                aria-current={ativo ? "page" : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition ${FOCO} ${
                  ativo
                    ? "border-azul-claro bg-painel-2 text-texto"
                    : "border-linha text-suave hover:border-azul-claro hover:text-texto"
                }`}
              >
                {s.nome}
                {!s.inscricoesAbertas && <span className="ml-1.5 text-xs font-normal">(em breve)</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {linhas === null ? (
        <section className="cartao flex flex-col items-start gap-3">
          <h2 className="text-2xl font-bold">Ranking em breve</h2>
          <p className="text-suave">O ranking ainda não está disponível. Volte em breve.</p>
          {abertas ? (
            <Link href="/app/inscrever" className={`botao w-full sm:w-auto ${FOCO}`}>
              Inscrever meu time
            </Link>
          ) : (
            <a
              href={LISTA_DE_INTERESSE}
              target="_blank"
              rel="noreferrer"
              className={`botao-secundario w-full sm:w-auto ${FOCO}`}
            >
              Entrar na lista de interesse
            </a>
          )}
        </section>
      ) : (
        <div className="grid gap-6">
          <Tabela
            titulo="Ranking de mandantes"
            inscricoesAbertas={abertas}
            aindaFechado={aindaFechado}
            nomeDoSetorAtual={setor.nome}
            linhas={linhas.filter((l) => l.ranking_tipo === "mandantes")}
          />
          <Tabela
            titulo="Ranking de visitantes"
            inscricoesAbertas={abertas}
            aindaFechado={aindaFechado}
            nomeDoSetorAtual={setor.nome}
            linhas={linhas.filter((l) => l.ranking_tipo === "visitantes")}
          />
        </div>
      )}

      <section aria-labelledby="como-classifica" className="flex flex-col gap-3">
        <h2 id="como-classifica" className="text-2xl font-bold">
          Como classifica
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="cartao">
            <p className="font-display text-3xl font-bold text-azul-claro">2 rankings</p>
            <p className="mt-1 text-sm text-suave">
              Mandantes e visitantes jogam em rankings separados. Time misto sempre entra como mandante.
            </p>
          </div>
          <div className="cartao">
            <p className="font-display text-3xl font-bold text-azul-claro">12 times</p>
            <p className="mt-1 text-sm text-suave">
              O mata-mata abre com 12 no ranking: os 8 primeiros classificam até 47 times; com 48 ou mais, os 16
              primeiros.
            </p>
          </div>
          <div className="cartao">
            <p className="font-display text-3xl font-bold text-azul-claro">{MINIMO_JOGOS_2A_FASE} jogos</p>
            <p className="mt-1 text-sm text-suave">
              É o mínimo para poder se classificar. Abaixo disso, o time aparece na tabela, mas fora da zona azul.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
