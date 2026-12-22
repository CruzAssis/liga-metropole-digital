import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { dataJogo, inicioDaConta, minhaConta } from "@/lib/conta";
import { falarComALiga, linkWhatsapp, SITE } from "@/lib/contato";
import { infoDaModalidade, MODALIDADES_ABERTAS, modalidadeDe } from "@/lib/modalidades";
import { ABERTURA_2027, NOME_DO_TIPO, statusDoJogo, tipoDoRegistro } from "@/lib/regras";
import { nomeDoSetor, setorPorSlug } from "@/lib/setores";
import { usuarioAtual } from "@/lib/supabase/server";
import type { JogadorDoElenco, MeuJogo, MeuTime } from "@/lib/tipos";
import { tirarDoElenco } from "./actions";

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
  rejected: "Corrija o que a Liga pediu e inscreva o time de novo. Dúvida? Chame a Liga no WhatsApp.",
  waitlist:
    "Avise a Liga no WhatsApp para adiantar a liberação. Assim que ela liberar, o botão Marcar jogo aparece aqui.",
};

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";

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
                    {dataJogo(j.quando)}
                    <span className={`selo ${j.status === "live" ? "border-verde/60 text-verde" : "text-suave"}`}>
                      {statusDoJogo(j)}
                    </span>
                    {j.vale_ponto === false && <span className="selo text-suave">Amistoso</span>}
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
    const [conta, { data: admin }] = await Promise.all([minhaConta(supabase), supabase.rpc("v2_sou_admin")]);
    if (admin === true) redirect("/app/organizacao");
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
            Inscrições abertas na Zona Norte
          </p>
          <h1 className="text-4xl font-bold">Inscreva seu time</h1>
          <p className="max-w-prose text-suave">
            Você ainda não dirige nenhum time na Liga. A inscrição leva 1 minuto e é para time de campo da Zona Norte.
            Quem entra até 28/02/2027 é Time Fundador e não paga inscrição.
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
              <p className="mt-1 text-sm text-suave">Futebol de campo, Setor Norte. Não há limite de times.</p>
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

  // Cada jogo entra em um grupo só, pelo que falta e por quem precisa agir.
  const agora = new Date();
  const jaComecou = (j: MeuJogo) => j.quando !== null && new Date(j.quando) <= agora;
  const placarComigo = (j: MeuJogo) =>
    (j.status === "live" && j.sou_casa && jaComecou(j)) || (j.status === "awaiting_confirmation" && !j.sou_casa);
  const pedidos = meusJogos.filter((j) => j.status === "scheduled" && j.cancelamento === "deles");
  const convites = meusJogos.filter((j) => j.status === "proposed" && !j.proposto_por_mim);
  const placares = meusJogos.filter(placarComigo);
  const proximos = meusJogos
    .filter((j) => ["scheduled", "live"].includes(j.status) && !pedidos.includes(j) && !placares.includes(j))
    .reverse();
  const esperando = meusJogos.filter(
    (j) => (j.status === "proposed" && j.proposto_por_mim) || (j.status === "awaiting_confirmation" && j.sou_casa),
  );
  const disputas = meusJogos.filter((j) => j.status === "disputed");
  const encerrados = meusJogos.filter((j) => ["confirmed", "closed", "wo_host", "wo_visitor"].includes(j.status));

  // Um time por diretor em cada modalidade: só oferece outra inscrição se houver modalidade aberta sem time dele.
  const podeInscreverOutro =
    MODALIDADES_ABERTAS.length > 1 &&
    MODALIDADES_ABERTAS.some((m) => !meusTimes.some((t) => t.status !== "rejected" && t.modalidade === m.slug));
  const temAprovado = meusTimes.some((t) => t.status === "approved");
  const soRecusados = meusTimes.every((t) => t.status === "rejected");

  const pendencias = [
    { href: "#cancelamentos", total: pedidos.length, um: "pedido de cancelamento", varios: "pedidos de cancelamento" },
    { href: "#convites", total: convites.length, um: "convite de jogo", varios: "convites de jogo" },
    { href: "#placar", total: placares.length, um: "placar", varios: "placares" },
  ].filter((p) => p.total > 0);

  const oQueFazerAgora =
    pendencias.length > 0
      ? `Tem ${pendencias.map((p) => `${p.total} ${p.total === 1 ? p.um : p.varios}`).join(" e ")} esperando você.`
      : proximos.length > 0
        ? proximos.length === 1
          ? "Seu próximo jogo já está marcado. Confira data e adversário abaixo."
          : `Você tem ${proximos.length} jogos marcados. Confira as datas abaixo.`
        : temAprovado
          ? agora < new Date(`${ABERTURA_2027}T00:00:00-03:00`)
            ? "Nenhum jogo marcado. Já dá para marcar amistoso; valendo ponto, a partir de 07/03/2027."
            : "Nenhum jogo marcado. Marque o próximo jogo do time e comece a pontuar."
          : soRecusados
            ? "Sua inscrição não foi aprovada. Veja o motivo abaixo e inscreva o time de novo."
            : "Sua inscrição está com a Liga. Assim que liberar, você marca o primeiro jogo aqui.";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold">Painel do time</h1>
        <p className="max-w-prose text-suave">
          <strong className="text-texto">O que fazer agora:</strong> {oQueFazerAgora}
        </p>
        {pendencias.length > 0 && (
          <nav aria-label="Pendências do time" className="flex flex-wrap gap-2">
            {pendencias.map((p) => (
              <a
                key={p.href}
                href={p.href}
                className={`inline-flex min-h-11 items-center rounded-full border border-alerta/60 px-4 text-sm font-semibold text-alerta transition hover:border-alerta ${FOCO}`}
              >
                {p.total} {p.total === 1 ? p.um : p.varios}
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
                  {time.status === "rejected" && time.motivo && (
                    <p className="mt-3 rounded-xl border border-erro/40 border-l-4 border-l-erro bg-erro/10 px-4 py-3 text-sm">
                      <span className="font-semibold">Motivo: </span>
                      {time.motivo}
                    </p>
                  )}
                  {proximoPasso && <p className="mt-2 text-sm text-suave">{proximoPasso}</p>}
                </div>
                <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
                  {time.status === "rejected" && (
                    <Link href="/app/inscrever" className={`botao w-full sm:w-auto ${FOCO}`}>
                      Inscrever de novo
                    </Link>
                  )}
                  {time.status !== "approved" && (
                    <BotaoWhatsapp
                      principal={time.status !== "rejected"}
                      href={falarComALiga(
                        time.status === "rejected"
                          ? `Oi! A inscrição do ${time.nome} (${modalidade.nome}) foi recusada e tenho uma dúvida sobre o motivo.`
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
                      <summary className="abrir text-sm font-semibold text-azul-claro">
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
                      <details className="mt-3">
                        <summary className="abrir text-sm text-suave">Entrou alguém que não é do time?</summary>
                        <Formulario acao={tirarDoElenco}>
                          <label className="rotulo">
                            Tirar do elenco
                            <select name="jogador" className="campo" required defaultValue="">
                              <option value="" disabled>
                                Escolha o jogador
                              </option>
                              {extras[i].elenco.map((a) => (
                                <option key={a.athlete_id} value={a.athlete_id}>
                                  {a.nome}
                                  {a.apelido ? ` (${a.apelido})` : ""}
                                </option>
                              ))}
                            </select>
                          </label>
                          <BotaoEnviar className="botao-secundario">Tirar do elenco</BotaoEnviar>
                        </Formulario>
                      </details>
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
              <span className="mt-0.5 block text-sm text-suave">Cada modalidade tem rankings próprios.</span>
            </span>
            <span aria-hidden="true" className="shrink-0 text-xl text-suave">
              →
            </span>
          </Link>
        )}
      </div>

      <Grupo id="cancelamentos" titulo="Pediram para cancelar" jogos={pedidos} urgente />
      <Grupo id="convites" titulo="Convites para responder" jogos={convites} urgente />
      <Grupo id="placar" titulo="Placar para lançar ou confirmar" jogos={placares} urgente />
      <Grupo
        id="proximos"
        titulo="Próximos jogos"
        jogos={proximos}
        vazio={
          temAprovado
            ? "Nenhum jogo marcado. Marque o próximo jogo do time."
            : "Os jogos aparecem aqui depois que a Liga aprovar o time."
        }
        acaoVazio={temAprovado ? { href: "/app/jogos/novo", rotulo: "Marcar jogo" } : undefined}
      />
      <Grupo id="esperando" titulo="Esperando o outro time" jogos={esperando} />
      <Grupo id="disputas" titulo="Com a Liga para decidir" jogos={disputas} />
      <Grupo id="encerrados" titulo="Jogos encerrados" jogos={encerrados} />
    </div>
  );
}
