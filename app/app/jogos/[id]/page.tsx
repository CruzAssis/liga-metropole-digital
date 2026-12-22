import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { dataJogo } from "@/lib/conta";
import { falarComALiga, linkWhatsapp, SITE } from "@/lib/contato";
import { statusDoJogo } from "@/lib/regras";
import { usuarioAtual } from "@/lib/supabase/server";
import type { ContatoAdversario, JogadorDoElenco, MeuJogo, MeuTime } from "@/lib/tipos";
import { avaliarAdversario, cancelarJogo, confirmarPlacar, lancarPlacar, responderConvite } from "./actions";
import { Checkin } from "./Checkin";

export const metadata: Metadata = { title: "Jogo" };

type Props = { params: Promise<{ id: string }> };

const CRITERIOS = [
  { nome: "pontualidade", rotulo: "Pontualidade" },
  { nome: "fair_play", rotulo: "Fair play" },
  { nome: "campo", rotulo: "Campo e estrutura" },
  { nome: "respeito", rotulo: "Respeito com a arbitragem" },
];

function FormularioPlacar({ jogo, corrigir = false }: { jogo: MeuJogo; corrigir?: boolean }) {
  return (
    <Formulario acao={lancarPlacar}>
      <input type="hidden" name="match_id" value={jogo.match_id} />
      <div className="grid grid-cols-2 items-end gap-4">
        {(
          [
            ["gols_casa", jogo.casa_nome, jogo.gols_casa],
            ["gols_fora", jogo.fora_nome, jogo.gols_fora],
          ] as const
        ).map(([campo, time, gols]) => (
          <label key={campo} className="rotulo">
            {time}
            <input
              name={campo}
              type="number"
              inputMode="numeric"
              min={0}
              max={50}
              className="campo"
              defaultValue={corrigir ? (gols ?? undefined) : undefined}
              required
            />
          </label>
        ))}
      </div>
      <BotaoEnviar className={corrigir ? "botao-secundario" : "botao"}>
        {corrigir ? "Corrigir placar" : "Enviar placar"}
      </BotaoEnviar>
    </Formulario>
  );
}

export default async function PaginaJogo({ params }: Props) {
  const { id } = await params;
  const { supabase } = await usuarioAtual();
  const [{ data: jogos }, { data: times }, { data: contatos }] = await Promise.all([
    supabase.rpc("v2_meus_jogos"),
    supabase.rpc("v2_meus_times"),
    supabase.rpc("v2_contato_adversario", { _match: id }),
  ]);
  const jogo = ((jogos ?? []) as MeuJogo[]).find((j) => j.match_id === id);
  if (!jogo) notFound();
  const meuTime = ((times ?? []) as MeuTime[]).find((t) => t.team_id === jogo.casa_id || t.team_id === jogo.fora_id);
  const contato = ((contatos ?? []) as ContatoAdversario[])[0] ?? null;
  const adversario = jogo.sou_casa ? jogo.fora_nome : jogo.casa_nome;

  const agora = new Date();
  const quando = jogo.quando
    ? new Date(jogo.quando).toLocaleString("pt-BR", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: "America/Sao_Paulo",
      })
    : "Sem data";
  const resumo = `${jogo.casa_nome} x ${jogo.fora_nome}, ${quando}${jogo.local ? `, ${jogo.local}` : ""}`;
  const link = `${SITE}/app/jogos/${jogo.match_id}`;
  const jaComecou = jogo.quando !== null && new Date(jogo.quando) <= agora;
  const abreCheckin = jogo.quando ? new Date(new Date(jogo.quando).getTime() - 3 * 3600_000) : null;
  const checkinAberto = !abreCheckin || abreCheckin <= agora;

  // Com o número do outro diretor, o botão abre direto a conversa com ele.
  const falarComAdversario = (texto: string) => linkWhatsapp(texto, contato?.whatsapp);
  const outroDiretor = contato?.diretor || "o outro diretor";

  let elenco: JogadorDoElenco[] = [];
  if (meuTime && ["scheduled", "live"].includes(jogo.status)) {
    const { data } = await supabase.rpc("v2_elenco", { _team_id: meuTime.team_id, _match: jogo.match_id });
    elenco = (data ?? []) as JogadorDoElenco[];
  }
  const vao = elenco.filter((a) => a.vai === true);
  const naoVao = elenco.filter((a) => a.vai === false);
  const semResposta = elenco.filter((a) => a.vai === null);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <Link href="/app" className="text-sm text-suave hover:text-texto">
        ← Painel do time
      </Link>
      <section className="cartao text-center">
        <p className="text-sm text-suave">{statusDoJogo(jogo)}</p>
        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div>
            <p className="text-lg font-bold">{jogo.casa_nome}</p>
            <p className="text-xs text-suave">casa</p>
          </div>
          <p className="text-3xl font-bold">
            {jogo.gols_casa ?? "–"} <span className="text-suave">x</span> {jogo.gols_fora ?? "–"}
          </p>
          <div>
            <p className="text-lg font-bold">{jogo.fora_nome}</p>
            <p className="text-xs text-suave">fora</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-suave">
          {quando}
          {jogo.local ? ` · ${jogo.local}` : ""}
        </p>
        {jogo.vale_ponto === false && jogo.status !== "cancelled" && (
          <p className="mt-4 rounded-xl bg-painel-2 px-4 py-3 text-sm">
            <strong>Amistoso.</strong> Fica registrado, mas não vale ponto: o ranking conta os jogos de 07/03 a
            31/10/2027.
          </p>
        )}
      </section>

      {jogo.cancelamento === "deles" && jogo.status === "scheduled" && (
        <section className="cartao border-l-4 border-l-alerta">
          <h2 className="text-lg font-semibold">O {adversario} pediu para cancelar</h2>
          <p className="mt-1 mb-4 text-sm text-suave">
            O jogo só cai se você concordar. Para mudar a data, cancelem e mandem um convite novo.
          </p>
          <Formulario acao={cancelarJogo}>
            <input type="hidden" name="match_id" value={jogo.match_id} />
            <BotaoEnviar name="resposta" value="manter">
              Manter o jogo
            </BotaoEnviar>
            <BotaoEnviar name="resposta" value="cancelar" className="botao-secundario">
              Concordar e cancelar
            </BotaoEnviar>
          </Formulario>
          <BotaoWhatsapp className="mt-3 sm:w-full" href={falarComAdversario(`Fala! Sobre o nosso jogo: ${resumo}. `)}>
            Conversar com {outroDiretor}
          </BotaoWhatsapp>
        </section>
      )}

      {jogo.status === "proposed" && !jogo.proposto_por_mim && (
        <section className="cartao">
          <h2 className="mb-3 text-lg font-semibold">Convite de jogo</h2>
          <Formulario acao={responderConvite} className="flex flex-col gap-3">
            <input type="hidden" name="match_id" value={jogo.match_id} />
            <BotaoEnviar name="resposta" value="aceitar">
              Aceitar jogo
            </BotaoEnviar>
            <BotaoEnviar name="resposta" value="recusar" className="botao-secundario">
              Recusar
            </BotaoEnviar>
          </Formulario>
          <BotaoWhatsapp
            className="mt-3 sm:w-full"
            href={falarComAdversario(`Fala! Recebi o convite do nosso jogo na Liga Metrópole: ${resumo}. `)}
          >
            Conversar com {outroDiretor} antes
          </BotaoWhatsapp>
        </section>
      )}

      {jogo.status === "proposed" && jogo.proposto_por_mim && (
        <section className="cartao flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold">Agora avise o outro diretor</h2>
            <p className="mt-1 text-sm text-suave">
              Ele aceita pelo app, e aí o jogo fica marcado. Mande o link: ele abre direto neste convite.
            </p>
          </div>
          <BotaoWhatsapp
            principal
            className="sm:w-full"
            href={falarComAdversario(`Fala! Marquei nosso jogo na Liga Metrópole: ${resumo}. Aceita por aqui: ${link}`)}
          >
            Mandar convite no WhatsApp
          </BotaoWhatsapp>
          <Formulario acao={responderConvite}>
            <input type="hidden" name="match_id" value={jogo.match_id} />
            <BotaoEnviar name="resposta" value="recusar" className="botao-secundario">
              Cancelar convite
            </BotaoEnviar>
          </Formulario>
        </section>
      )}

      {jogo.status === "scheduled" && (
        <section className="cartao">
          <h2 className="mb-1 text-lg font-semibold">Check-in no campo</h2>
          <p className="mb-4 text-sm text-suave">
            Basta um dos dois diretores fazer. Sem check-in, o jogo não vale ponto.
          </p>
          {checkinAberto ? (
            <Checkin matchId={jogo.match_id} />
          ) : (
            <p className="rounded-xl bg-painel-2 px-4 py-3 text-sm">
              Abre 3 horas antes do jogo: <strong>{dataJogo(abreCheckin.toISOString())}</strong>.
            </p>
          )}
        </section>
      )}

      {jogo.status === "live" && (
        <section className="cartao">
          <h2 className="mb-1 text-lg font-semibold">
            {jogo.sou_casa && jaComecou ? "Lançar placar" : "Check-in feito"}
          </h2>
          {jogo.sou_casa && jaComecou ? (
            <>
              <p className="mb-4 text-sm text-suave">
                Você lança como mandante. O visitante confirma em até 48 horas; sem resposta, vale o seu placar.
              </p>
              <FormularioPlacar jogo={jogo} />
            </>
          ) : (
            <p className="text-sm text-suave">
              {jogo.sou_casa
                ? "O placar abre aqui depois do horário do jogo."
                : "Depois do jogo, o diretor do time da casa lança o placar e você confirma por aqui."}
            </p>
          )}
        </section>
      )}

      {jogo.status === "awaiting_confirmation" && !jogo.sou_casa && (
        <section className="cartao">
          <h2 className="mb-1 text-lg font-semibold">O placar está certo?</h2>
          <p className="mb-4 text-sm text-suave">Sem resposta em 48 horas, o placar se confirma sozinho.</p>
          <Formulario acao={confirmarPlacar}>
            <input type="hidden" name="match_id" value={jogo.match_id} />
            <BotaoEnviar name="resposta" value="confirmar">
              Placar certo, confirmar
            </BotaoEnviar>
            <details className="rounded-xl border border-linha p-4">
              <summary className="cursor-pointer text-sm text-suave">O placar está errado</summary>
              <label className="rotulo mt-3">
                O que está errado?
                <textarea name="motivo" className="campo" rows={3} maxLength={500} />
              </label>
              <BotaoEnviar name="resposta" value="contestar" className="botao-secundario mt-3">
                Contestar placar
              </BotaoEnviar>
            </details>
          </Formulario>
        </section>
      )}

      {jogo.status === "awaiting_confirmation" && jogo.sou_casa && (
        <section className="cartao flex flex-col gap-4">
          <p className="text-suave">
            Placar enviado. O visitante tem 48 horas para confirmar; sem resposta, ele se confirma sozinho.
          </p>
          <BotaoWhatsapp
            className="sm:w-full"
            href={falarComAdversario(
              `Lancei o placar: ${jogo.casa_nome} ${jogo.gols_casa} x ${jogo.gols_fora} ${jogo.fora_nome}. Confirma aqui: ${link}`,
            )}
          >
            Pedir a confirmação no WhatsApp
          </BotaoWhatsapp>
          <details className="rounded-xl border border-linha p-4">
            <summary className="cursor-pointer text-sm text-suave">Digitou errado? Corrija o placar</summary>
            <p className="mt-3 mb-4 text-sm text-suave">As 48 horas do visitante começam de novo.</p>
            <FormularioPlacar jogo={jogo} corrigir />
          </details>
        </section>
      )}

      {jogo.status === "disputed" && (
        <section className="cartao flex flex-col gap-4 border-l-4 border-l-alerta">
          <div>
            <h2 className="text-lg font-semibold">Placar em disputa</h2>
            <p className="mt-1 text-sm text-suave">
              A Liga ouve os dois lados, confere a foto e decide em até 72 horas. Até lá, o jogo não entra no ranking.
            </p>
          </div>
          {jogo.motivo_disputa && (
            <p className="rounded-xl bg-painel-2 px-4 py-3 text-sm">
              <span className="text-suave">O visitante escreveu: </span>
              {jogo.motivo_disputa}
            </p>
          )}
          <BotaoWhatsapp
            principal
            className="sm:w-full"
            href={falarComALiga(`Oi! Sobre o placar em disputa: ${resumo}. ${link} Minha versão: `)}
          >
            Contar minha versão para a Liga
          </BotaoWhatsapp>
        </section>
      )}

      {["scheduled", "live"].includes(jogo.status) && jaComecou && (
        <section className="cartao">
          <details>
            <summary className="cursor-pointer font-semibold">O outro time não apareceu?</summary>
            <p className="mt-3 mb-4 text-sm text-suave">
              {jogo.status === "scheduled"
                ? "Faça o check-in com a foto do seu time no campo e avise a Liga. "
                : "O check-in já está feito. Avise a Liga. "}
              Ela confere e lança o W.O.: quem faltou perde por 3 a 0 e perde 1 ponto.
            </p>
            <BotaoWhatsapp
              className="sm:w-full"
              href={falarComALiga(`W.O.: ${resumo}. O ${adversario} não apareceu. ${link}`)}
            >
              Avisar a Liga do W.O.
            </BotaoWhatsapp>
          </details>
        </section>
      )}

      {meuTime && ["scheduled", "live"].includes(jogo.status) && (
        <section className="cartao flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Quem vai pelo {meuTime.nome}</h2>
          {elenco.length === 0 ? (
            <p className="text-sm text-suave">
              Ninguém no elenco ainda. Mande o convite do elenco pelo{" "}
              <Link href="/app" className="font-semibold text-azul-claro hover:underline">
                painel do time
              </Link>
              .
            </p>
          ) : (
            <>
              <dl className="grid grid-cols-3 gap-2 text-center">
                {(
                  [
                    ["Vão", vao.length],
                    ["Não vão", naoVao.length],
                    ["Sem resposta", semResposta.length],
                  ] as const
                ).map(([rotulo, total]) => (
                  <div key={rotulo} className="flex flex-col-reverse rounded-xl bg-painel-2 p-3">
                    <dt className="text-xs text-suave">{rotulo}</dt>
                    <dd className="text-2xl font-bold">{total}</dd>
                  </div>
                ))}
              </dl>
              {vao.length > 0 && (
                <p className="text-sm">
                  <span className="text-suave">Confirmados: </span>
                  {vao.map((a) => a.apelido || a.nome).join(", ")}
                </p>
              )}
              {semResposta.length > 0 && !jaComecou && (
                <BotaoWhatsapp
                  href={linkWhatsapp(
                    `Rapaziada, confirma presença no jogo: ${resumo}. Responde aqui: ${SITE}/app/jogador`,
                  )}
                  className="sm:w-full"
                >
                  Cobrar resposta no grupo
                </BotaoWhatsapp>
              )}
            </>
          )}
        </section>
      )}

      {["scheduled", "live"].includes(jogo.status) && jogo.cancelamento !== "deles" && (
        <section className="cartao flex flex-col gap-4">
          <BotaoWhatsapp className="sm:w-full" href={falarComAdversario(`Fala! Sobre o nosso jogo: ${resumo}. `)}>
            Falar com {contato?.diretor ? `${contato.diretor}, do ${adversario}` : `o diretor do ${adversario}`}
          </BotaoWhatsapp>
          {jogo.status === "scheduled" && jogo.cancelamento === "meu" && (
            <div className="rounded-xl bg-painel-2 p-4">
              <p className="mb-3 text-sm">
                <strong>Você pediu para cancelar.</strong> Falta o {adversario} concordar pelo app. Avise pelo WhatsApp.
              </p>
              <Formulario acao={cancelarJogo}>
                <input type="hidden" name="match_id" value={jogo.match_id} />
                <BotaoEnviar name="resposta" value="manter" className="botao-secundario">
                  Desistir e manter o jogo
                </BotaoEnviar>
              </Formulario>
            </div>
          )}
          {jogo.status === "scheduled" && jogo.cancelamento === null && (
            <details>
              <summary className="cursor-pointer text-sm text-suave">Precisa cancelar ou mudar a data?</summary>
              <p className="mt-3 mb-4 text-sm text-suave">
                O jogo só cai quando os dois diretores concordam. Para mudar a data, cancelem e mandem um convite novo.
              </p>
              <Formulario acao={cancelarJogo}>
                <input type="hidden" name="match_id" value={jogo.match_id} />
                <BotaoEnviar name="resposta" value="cancelar" className="botao-secundario">
                  Pedir para cancelar
                </BotaoEnviar>
              </Formulario>
            </details>
          )}
        </section>
      )}

      {["confirmed", "closed"].includes(jogo.status) && meuTime && (
        <section className="cartao">
          <h2 className="mb-1 text-lg font-semibold">Avaliar o adversário</h2>
          <p className="mb-4 text-sm text-suave">
            A nota forma a reputação pública de cada time e desempata o ranking.
          </p>
          <Formulario acao={avaliarAdversario}>
            <input type="hidden" name="match_id" value={jogo.match_id} />
            <input type="hidden" name="meu_time" value={meuTime.team_id} />
            {CRITERIOS.map((c) => (
              <fieldset key={c.nome} className="flex items-center justify-between gap-3">
                <legend className="float-left text-sm">{c.rotulo}</legend>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label
                      key={n}
                      className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-linha text-sm has-[:checked]:border-azul has-[:checked]:bg-azul has-[:checked]:text-white"
                    >
                      <input type="radio" name={c.nome} value={n} required className="sr-only" />
                      {n}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="rotulo">
              Comentário (opcional)
              <textarea name="comentario" className="campo" rows={2} maxLength={300} />
            </label>
            <BotaoEnviar>Enviar avaliação</BotaoEnviar>
          </Formulario>
        </section>
      )}
    </div>
  );
}
