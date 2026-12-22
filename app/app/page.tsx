import type { Metadata } from "next";
import Link from "next/link";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { falarComALiga, linkWhatsapp, SITE } from "@/lib/contato";
import { infoDaModalidade, MODALIDADES, modalidadeDe } from "@/lib/modalidades";
import { NOME_DO_TIPO, STATUS_JOGO, tipoDoRegistro } from "@/lib/regras";
import { nomeDoSetor, setorPorSlug } from "@/lib/setores";
import { redirect } from "next/navigation";
import { inicioDaConta, minhaConta } from "@/lib/conta";
import { usuarioAtual } from "@/lib/supabase/server";
import type { JogadorDoElenco, MeuJogo, MeuTime } from "@/lib/tipos";

export const metadata: Metadata = { title: "Painel do time" };

const STATUS_TIME: Record<MeuTime["status"], string> = {
  pending: "Inscrição em análise pela Liga",
  approved: "Aprovado",
  rejected: "Inscrição recusada",
  waitlist: "Aguardando liberação da Liga",
};

const COR_DO_STATUS: Record<MeuTime["status"], string> = {
  pending: "border-alerta/60 text-alerta",
  approved: "border-verde/60 text-verde",
  rejected: "border-erro/60 text-erro",
  waitlist: "border-alerta/60 text-alerta",
};

const PROXIMO_PASSO_DO_STATUS: Record<MeuTime["status"], string | null> = {
  pending:
    "Avise a Liga no WhatsApp para adiantar a conferência. Assim que ela aprovar, o botão Marcar jogo aparece aqui.",
  approved: null,
  rejected: "Fale com a Liga no WhatsApp para entender o motivo.",
  waitlist:
    "Avise a Liga no WhatsApp para adiantar a liberação. Assim que ela liberar, o botão Marcar jogo aparece aqui.",
};

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";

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

function Grupo({
  id,
  titulo,
  jogos,
  vazio,
  acaoVazio,
  urgente = false,
}: {
  id: string;
  titulo: string;
  jogos: MeuJogo[];
  vazio?: string;
  acaoVazio?: { href: string; rotulo: string };
  urgente?: boolean;
}) {
  if (jogos.length === 0 && !vazio) return null;
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="flex scroll-mt-24 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 id={`${id}-titulo`} className="text-2xl font-bold">
          {titulo}
        </h2>
        {jogos.length > 0 && (
          <span className={`selo ${urgente ? "border-alerta/60 text-alerta" : "text-suave"}`}>
            {jogos.length} {jogos.length === 1 ? "jogo" : "jogos"}
          </span>
        )}
      </div>
      {jogos.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-linha p-5">
          <p className="text-suave">{vazio}</p>
          {acaoVazio && (
            <Link href={acaoVazio.href} className={`botao w-full sm:w-auto ${FOCO}`}>
              {acaoVazio.rotulo}
            </Link>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {jogos.map((j) => (
            <li key={j.match_id}>
              <Link
                href={`/app/jogos/${j.match_id}`}
                className={`cartao flex min-h-16 items-center gap-3 p-4 transition hover:border-azul-claro sm:p-5 ${FOCO} ${
                  urgente ? "border-l-4 border-l-alerta" : ""
                }`}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="font-semibold tabular-nums">
                    {j.casa_nome}
                    {j.gols_casa !== null && <span className="text-azul-claro"> {j.gols_casa}</span>}{" "}
                    <span className="text-suave">x</span>
                    {j.gols_fora !== null && <span className="text-azul-claro"> {j.gols_fora}</span>} {j.fora_nome}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-suave">
                    {data(j.quando)}
                    <span className={`selo ${j.status === "live" ? "border-verde/60 text-verde" : "text-suave"}`}>
                      {STATUS_JOGO[j.status] ?? j.status}
                    </span>
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-xl text-suave">
                  →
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
      if (t.status !== "approved") return { codigo: null as string | null, elenco: [] as JogadorDoElenco[] };
      const [{ data: codigo }, { data: elenco }] = await Promise.all([
        supabase.rpc("v2_codigo_do_time", { _team_id: t.team_id }),
        supabase.rpc("v2_elenco", { _team_id: t.team_id }),
      ]);
      return { codigo: (codigo as string | null) ?? null, elenco: (elenco ?? []) as JogadorDoElenco[] };
    }),
  );

  if (meusTimes.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <section className="cartao flex flex-col items-start gap-4 border-l-4 border-l-azul">
          <p className="selo border-verde/60 text-verde">
            <span aria-hidden="true" className="mr-1.5 size-2 rounded-full bg-verde" />
            Inscrições abertas no Setor Norte
          </p>
          <h1 className="text-4xl font-bold">Inscreva seu time</h1>
          <p className="max-w-prose text-suave">
            Você ainda não dirige nenhum time na Liga. A inscrição leva 1 minuto: inscrições abertas no Setor Norte, sem
            limite de inscritos, e quem entra até 28/02/2027 é Time Fundador, sem pagar inscrição.
          </p>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <Link href="/app/inscrever" className={`botao w-full sm:w-auto ${FOCO}`}>
              Inscrever time
            </Link>
            <Link href="/setores/norte" className={`botao-secundario w-full sm:w-auto ${FOCO}`}>
              Ver o ranking do Norte
            </Link>
          </div>
        </section>
        <section aria-labelledby="como-entra" className="flex flex-col gap-3">
          <h2 id="como-entra" className="text-2xl font-bold">
            Como entra
          </h2>
          <ol className="grid gap-3 sm:grid-cols-3">
            <li className="cartao">
              <p className="font-display text-3xl font-bold text-azul-claro">1 · Inscreve</p>
              <p className="mt-1 text-sm text-suave">Campo, Fut 7 ou Salão. Não há limite de times inscritos.</p>
            </li>
            <li className="cartao">
              <p className="font-display text-3xl font-bold text-azul-claro">2 · Vira fundador</p>
              <p className="mt-1 text-sm text-suave">Entrando até 28/02/2027, sem pagar inscrição.</p>
            </li>
            <li className="cartao">
              <p className="font-display text-3xl font-bold text-azul-claro">3 · Joga valendo</p>
              <p className="mt-1 text-sm text-suave">
                Abertura em 07/03/2027. Todo jogo da Liga vale ponto no ranking.
              </p>
            </li>
          </ol>
        </section>
      </div>
    );
  }

  const convites = meusJogos.filter((j) => j.status === "proposed" && !j.proposto_por_mim);
  const aguardando = meusJogos.filter((j) => j.status === "proposed" && j.proposto_por_mim);
  const proximos = meusJogos.filter((j) => ["scheduled", "live"].includes(j.status));
  const paraConfirmar = meusJogos.filter((j) => j.status === "awaiting_confirmation");
  const encerrados = meusJogos.filter((j) =>
    ["confirmed", "closed", "disputed", "wo_host", "wo_visitor"].includes(j.status),
  );

  const podeInscreverOutro = meusTimes.length < MODALIDADES.length;
  const temAprovado = meusTimes.some((t) => t.status === "approved");

  const oQueFazerAgora =
    convites.length > 0
      ? convites.length === 1
        ? "Você tem 1 convite de jogo para responder."
        : `Você tem ${convites.length} convites de jogo para responder.`
      : paraConfirmar.length > 0
        ? paraConfirmar.length === 1
          ? "Tem 1 placar para lançar ou confirmar."
          : `Tem ${paraConfirmar.length} placares para lançar ou confirmar.`
        : proximos.length > 0
          ? proximos.length === 1
            ? "Seu próximo jogo já está marcado. Confira data e adversário abaixo."
            : `Você tem ${proximos.length} jogos marcados. Confira as datas abaixo.`
          : temAprovado
            ? "Nenhum jogo marcado. Marque o próximo jogo do time e comece a pontuar."
            : "Sua inscrição está com a Liga. Assim que liberar, você marca o primeiro jogo aqui.";

  const atalhos = [
    ...(convites.length > 0 ? [{ href: "#convites", rotulo: `Responder convites (${convites.length})` }] : []),
    ...(paraConfirmar.length > 0
      ? [{ href: "#placar", rotulo: `Lançar ou confirmar placar (${paraConfirmar.length})` }]
      : []),
    ...(proximos.length > 0 ? [{ href: "#proximos", rotulo: `Próximos jogos (${proximos.length})` }] : []),
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold">Painel do time</h1>
        <p className="max-w-prose text-suave">
          <strong className="text-texto">O que fazer agora:</strong> {oQueFazerAgora}
        </p>
        {atalhos.length > 0 && (
          <nav aria-label="Pendências do time" className="flex flex-wrap gap-2">
            {atalhos.map((a) => (
              <a
                key={a.href}
                href={a.href}
                className={`inline-flex min-h-11 items-center rounded-full border border-alerta/60 px-4 text-sm font-semibold text-alerta transition hover:border-alerta ${FOCO}`}
              >
                {a.rotulo}
              </a>
            ))}
          </nav>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {meusTimes.map((time, i) => {
          const tipo = tipoDoRegistro(time.registration_type);
          const modalidade = infoDaModalidade(modalidadeDe(time.modalidade));
          const setorDoTime = time.zona ? setorPorSlug(time.zona) : null;
          const proximoPasso = PROXIMO_PASSO_DO_STATUS[time.status];
          return (
            <section key={time.team_id} className="cartao flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-3xl font-bold">
                    {time.nome}
                    {time.fundador && (
                      <span className="selo ml-3 border-azul/60 align-middle text-azul-claro">Fundador</span>
                    )}
                  </h2>
                  <p className="mt-1 text-suave">
                    {modalidade.nome} · {NOME_DO_TIPO[tipo]} · Ranking de {time.ranking_tipo} · Setor{" "}
                    {nomeDoSetor(time.zona)}
                  </p>
                  <p className="mt-2">
                    <span className={`selo ${COR_DO_STATUS[time.status]}`}>{STATUS_TIME[time.status]}</span>
                  </p>
                  {proximoPasso && <p className="mt-2 text-sm text-suave">{proximoPasso}</p>}
                </div>
                <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
                  {time.status !== "approved" && (
                    <BotaoWhatsapp
                      principal
                      href={falarComALiga(
                        time.status === "rejected"
                          ? `Oi! Minha inscrição do ${time.nome} (${modalidade.nome}) foi recusada e quero entender o motivo.`
                          : `Oi! Inscrevi o ${time.nome} na Liga Metrópole: ${modalidade.nome}, ${NOME_DO_TIPO[tipo].toLowerCase()}, Setor ${nomeDoSetor(time.zona)}. Pode conferir?`,
                      )}
                    >
                      {time.status === "rejected" ? "Falar com a Liga" : "Avisar a Liga no WhatsApp"}
                    </BotaoWhatsapp>
                  )}
                  {time.status === "approved" && (
                    <Link href={`/app/jogos/novo?time=${time.team_id}`} className={`botao w-full sm:w-auto ${FOCO}`}>
                      Marcar jogo
                    </Link>
                  )}
                  {setorDoTime && (
                    <Link
                      href={
                        modalidade.slug === "campo"
                          ? `/setores/${setorDoTime.slug}`
                          : `/setores/${setorDoTime.slug}?modalidade=${modalidade.slug}`
                      }
                      className={`botao-secundario w-full sm:w-auto ${FOCO}`}
                    >
                      Ver ranking
                    </Link>
                  )}
                </div>
              </div>
              {extras[i].codigo && (
                <div className="flex flex-col gap-3 rounded-xl border border-linha bg-painel-2 p-4">
                  <div>
                    <p className="text-sm text-suave">
                      Código do elenco:{" "}
                      <span className="font-display text-2xl font-bold tracking-widest text-texto">
                        {extras[i].codigo}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-suave">
                      Mande o convite no grupo do time. Cada jogador toca no link, cria a conta e já entra no elenco.
                    </p>
                  </div>
                  <BotaoWhatsapp
                    principal
                    href={linkWhatsapp(
                      `Rapaziada, o ${time.nome} está na Liga Metrópole SP! Entra no elenco por aqui: ${SITE}/app/jogador?codigo=${extras[i].codigo}`,
                    )}
                  >
                    Convidar jogadores no WhatsApp
                  </BotaoWhatsapp>
                  {extras[i].elenco.length === 0 ? (
                    <p className="text-sm text-suave">Ninguém entrou no elenco ainda.</p>
                  ) : (
                    <details>
                      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-azul-claro">
                        Ver elenco ({extras[i].elenco.length} {extras[i].elenco.length === 1 ? "jogador" : "jogadores"})
                      </summary>
                      <ul className="mt-1 grid gap-1 text-sm sm:grid-cols-2">
                        {extras[i].elenco.map((a) => (
                          <li key={a.athlete_id}>
                            {a.nome}
                            {a.apelido ? <span className="text-suave"> ({a.apelido})</span> : null}
                            {a.posicao ? <span className="text-suave"> · {a.posicao}</span> : null}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}
              {tipo === "misto" && time.status !== "rejected" && (
                <div className="flex flex-col gap-2 text-sm text-suave sm:flex-row sm:items-center sm:justify-between">
                  <p>
                    O time que divide {modalidade.lugar === "campo" ? "o campo" : "a quadra"} com vocês também pode
                    entrar.
                  </p>
                  <BotaoWhatsapp
                    href={linkWhatsapp(
                      `Fala! Inscrevi o ${time.nome} na Liga Metrópole SP. Como a gente divide ${modalidade.lugar === "campo" ? "o campo" : "a quadra"}, vocês podem entrar também: ${SITE}`,
                    )}
                  >
                    Mandar o convite
                  </BotaoWhatsapp>
                </div>
              )}
            </section>
          );
        })}
        {podeInscreverOutro && (
          <Link
            href="/app/inscrever"
            className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border border-dashed border-linha p-5 transition hover:border-azul-claro ${FOCO}`}
          >
            <span>
              <span className="block font-semibold">Inscrever um time em outra modalidade</span>
              <span className="mt-0.5 block text-sm text-suave">Campo, Fut 7 e Salão têm rankings próprios.</span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-xl text-suave">
              →
            </span>
          </Link>
        )}
      </div>

      <Grupo id="convites" titulo="Convites para responder" jogos={convites} urgente />
      <Grupo id="placar" titulo="Placar para lançar ou confirmar" jogos={paraConfirmar} urgente />
      <Grupo
        id="proximos"
        titulo="Próximos jogos"
        jogos={proximos}
        vazio="Nenhum jogo marcado. Marque o próximo jogo do time."
        acaoVazio={temAprovado ? { href: "/app/jogos/novo", rotulo: "Marcar jogo" } : undefined}
      />
      <Grupo id="aguardando" titulo="Esperando o outro time aceitar" jogos={aguardando} />
      <Grupo id="encerrados" titulo="Jogos encerrados" jogos={encerrados} />
    </div>
  );
}
