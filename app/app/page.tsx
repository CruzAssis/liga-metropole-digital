import type { Metadata } from "next";
import Link from "next/link";
import { infoDaModalidade, MODALIDADES, modalidadeDe } from "@/lib/modalidades";
import { NOME_DO_TIPO, STATUS_JOGO, tipoDoRegistro } from "@/lib/regras";
import { nomeDoSetor } from "@/lib/setores";
import { redirect } from "next/navigation";
import { inicioDaConta, minhaConta } from "@/lib/conta";
import { usuarioAtual } from "@/lib/supabase/server";
import type { MeuJogo, MeuTime } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel do time" };

const STATUS_TIME: Record<MeuTime["status"], string> = {
  pending: "Inscrição em análise pela Liga",
  approved: "Aprovado",
  rejected: "Inscrição recusada",
  waitlist: "Aguardando liberação da Liga",
};

function data(quando: string | null) {
  if (!quando) return "Sem data";
  return new Date(quando).toLocaleString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}

function Grupo({ titulo, jogos, vazio }: { titulo: string; jogos: MeuJogo[]; vazio?: string }) {
  if (jogos.length === 0 && !vazio) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {jogos.length === 0 ? (
        <p className="text-sm text-suave">{vazio}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {jogos.map((j) => (
            <li key={j.match_id}>
              <Link
                href={`/app/jogos/${j.match_id}`}
                className="cartao flex flex-col gap-1 p-4 transition hover:border-azul-claro sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="font-semibold">
                  {j.casa_nome} {j.gols_casa ?? ""} <span className="text-suave">x</span> {j.gols_fora ?? ""}{" "}
                  {j.fora_nome}
                </span>
                <span className="text-sm text-suave">
                  {data(j.quando)} · {STATUS_JOGO[j.status] ?? j.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Painel() {
  const { supabase } = await usuarioAtual();
  const [{ data: times }, { data: jogos }] = await Promise.all([
    supabase.rpc("v2_meus_times"),
    supabase.rpc("v2_meus_jogos"),
  ]);
  const meusTimes = (times ?? []) as MeuTime[];
  const meusJogos = (jogos ?? []) as MeuJogo[];

  if (meusTimes.length === 0) {
    const conta = await minhaConta(supabase);
    if (conta.tipo !== "diretor") redirect(inicioDaConta(conta.tipo));
  }

  const extras = await Promise.all(
    meusTimes.map(async (t) => {
      if (t.status !== "approved") return { codigo: null as string | null, elenco: 0 };
      const [{ data: codigo }, { data: elenco }] = await Promise.all([
        supabase.rpc("v2_codigo_do_time", { _team_id: t.team_id }),
        supabase.rpc("v2_elenco", { _team_id: t.team_id }),
      ]);
      return { codigo: (codigo as string | null) ?? null, elenco: (elenco ?? []).length };
    }),
  );

  if (meusTimes.length === 0) {
    return (
      <div className="cartao flex flex-col items-start gap-4">
        <h1 className="text-2xl font-bold">Inscreva seu time</h1>
        <p className="text-suave">
          Você ainda não dirige nenhum time na Liga. A inscrição leva 1 minuto: inscrições abertas no Setor Norte,
          sem limite de inscritos, e quem entra até 28/02/2027 é Time Fundador, sem pagar inscrição.
        </p>
        <Link href="/app/inscrever" className="botao">
          Inscrever time
        </Link>
      </div>
    );
  }

  const convites = meusJogos.filter((j) => j.status === "proposed" && !j.proposto_por_mim);
  const aguardando = meusJogos.filter((j) => j.status === "proposed" && j.proposto_por_mim);
  const proximos = meusJogos.filter((j) => ["scheduled", "live"].includes(j.status));
  const paraConfirmar = meusJogos.filter((j) => j.status === "awaiting_confirmation");
  const encerrados = meusJogos.filter((j) => ["confirmed", "closed", "disputed", "wo_host", "wo_visitor"].includes(j.status));

  const podeInscreverOutro = meusTimes.length < MODALIDADES.length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        {meusTimes.map((time, i) => {
          const tipo = tipoDoRegistro(time.registration_type);
          const modalidade = infoDaModalidade(modalidadeDe(time.modalidade));
          return (
            <section
              key={time.team_id}
              className="cartao flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h1 className="text-2xl font-bold">
                  {time.nome}
                  {time.fundador && (
                    <span className="selo ml-3 border-azul/60 align-middle text-azul-claro">Fundador</span>
                  )}
                </h1>
                <p className="mt-1 text-suave">
                  {modalidade.nome} · {NOME_DO_TIPO[tipo]} · Ranking de {time.ranking_tipo} · Setor{" "}
                  {nomeDoSetor(time.zona)}
                </p>
                <p className="mt-1 text-sm">{STATUS_TIME[time.status]}</p>
                {extras[i].codigo && (
                  <p className="mt-2 text-sm text-suave">
                    Código do elenco: <span className="font-display text-lg font-bold tracking-widest text-texto">{extras[i].codigo}</span>
                    {" "}· {extras[i].elenco} {extras[i].elenco === 1 ? "jogador" : "jogadores"} no elenco. Passe o código para os jogadores entrarem pela área do jogador.
                  </p>
                )}
              </div>
              {time.status === "approved" && (
                <Link href={`/app/jogos/novo?time=${time.team_id}`} className="botao">
                  Marcar jogo
                </Link>
              )}
            </section>
          );
        })}
        {podeInscreverOutro && (
          <Link href="/app/inscrever" className="text-sm text-azul-claro hover:underline">
            Inscrever um time em outra modalidade →
          </Link>
        )}
      </div>

      <Grupo titulo="Convites para responder" jogos={convites} />
      <Grupo titulo="Placar para lançar ou confirmar" jogos={paraConfirmar} />
      <Grupo titulo="Próximos jogos" jogos={proximos} vazio="Nenhum jogo marcado. Marque o próximo jogo do time." />
      <Grupo titulo="Esperando o outro time aceitar" jogos={aguardando} />
      <Grupo titulo="Jogos encerrados" jogos={encerrados} />
    </div>
  );
}
