import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { dataJogo } from "@/lib/conta";
import { linkWhatsapp, SITE } from "@/lib/contato";
import { STATUS_JOGO } from "@/lib/regras";
import { usuarioAtual } from "@/lib/supabase/server";
import type { JogadorDoElenco, MeuJogo, MeuTime } from "@/lib/tipos";
import { avaliarAdversario, confirmarPlacar, lancarPlacar, responderConvite } from "./actions";
import { Checkin } from "./Checkin";

export const metadata: Metadata = { title: "Jogo" };

type Props = { params: Promise<{ id: string }> };

const NOTAS = [
  { campo: "pontualidade", nome: "Pontualidade" },
  { campo: "fair_play", nome: "Fair play" },
  { campo: "campo", nome: "Campo e estrutura" },
  { campo: "respeito", nome: "Respeito com a arbitragem" },
];

export default async function PaginaJogo({ params }: Props) {
  const { id } = await params;
  const { supabase } = await usuarioAtual();
  const [{ data: jogos }, { data: times }] = await Promise.all([
    supabase.rpc("v2_meus_jogos"),
    supabase.rpc("v2_meus_times"),
  ]);
  const jogo = ((jogos ?? []) as MeuJogo[]).find((j) => j.match_id === id);
  if (!jogo) notFound();
  const meuTime = ((times ?? []) as MeuTime[]).find((t) => t.team_id === jogo.casa_id || t.team_id === jogo.fora_id);

  const quando = jogo.quando
    ? new Date(jogo.quando).toLocaleString("pt-BR", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: "America/Sao_Paulo",
      })
    : "Sem data";
  const resumo = `${jogo.casa_nome} x ${jogo.fora_nome}, ${quando}${jogo.local ? `, ${jogo.local}` : ""}`;
  const link = `${SITE}/app/jogos/${jogo.match_id}`;

  let elenco: JogadorDoElenco[] = [];
  if (meuTime && ["scheduled", "live"].includes(jogo.status)) {
    const { data } = await supabase.rpc("v2_elenco", { _team_id: meuTime.team_id, _match: jogo.match_id });
    elenco = (data ?? []) as JogadorDoElenco[];
  }
  const abreCheckin = jogo.quando ? new Date(new Date(jogo.quando).getTime() - 3 * 3600_000) : null;
  const checkinAberto = !abreCheckin || abreCheckin <= new Date();
  const vao = elenco.filter((a) => a.vai === true);
  const naoVao = elenco.filter((a) => a.vai === false);
  const semResposta = elenco.filter((a) => a.vai === null);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <Link href="/app" className="text-sm text-suave hover:text-texto">
        ← Painel do time
      </Link>

      <section className="cartao flex flex-col gap-4 text-center">
        <p className="text-sm text-suave">{STATUS_JOGO[jogo.status] ?? jogo.status}</p>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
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
        <p className="text-sm text-suave">
          {quando}
          {jogo.local ? ` · ${jogo.local}` : ""}
        </p>
      </section>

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
            href={linkWhatsapp(`Fala! Marquei nosso jogo na Liga Metrópole: ${resumo}. Aceita por aqui: ${link}`)}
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
              {semResposta.length > 0 && (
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

      {jogo.status === "live" && jogo.sou_casa && (
        <section className="cartao">
          <h2 className="mb-3 text-lg font-semibold">Lançar placar</h2>
          <Formulario acao={lancarPlacar}>
            <input type="hidden" name="match_id" value={jogo.match_id} />
            <div className="grid grid-cols-2 gap-3">
              <label className="rotulo">
                {jogo.casa_nome}
                <input name="gols_casa" type="number" min={0} max={50} inputMode="numeric" className="campo" required />
              </label>
              <label className="rotulo">
                {jogo.fora_nome}
                <input name="gols_fora" type="number" min={0} max={50} inputMode="numeric" className="campo" required />
              </label>
            </div>
            <BotaoEnviar>Enviar placar</BotaoEnviar>
          </Formulario>
        </section>
      )}

      {jogo.status === "live" && !jogo.sou_casa && (
        <p className="cartao text-suave">Check-in feito. Agora o diretor do time da casa lança o placar.</p>
      )}

      {jogo.status === "awaiting_confirmation" && !jogo.sou_casa && (
        <section className="cartao">
          <h2 className="mb-1 text-lg font-semibold">Confirmar placar</h2>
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
            href={linkWhatsapp(
              `Lancei o placar: ${jogo.casa_nome} ${jogo.gols_casa} x ${jogo.gols_fora} ${jogo.fora_nome}. Confirma aqui: ${link}`,
            )}
          >
            Pedir a confirmação no WhatsApp
          </BotaoWhatsapp>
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
            {NOTAS.map((n) => (
              <fieldset key={n.campo} className="flex items-center justify-between gap-3">
                <legend className="sr-only">{n.nome}</legend>
                <span className="text-sm">{n.nome}</span>
                <span className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((v) => (
                    <label
                      key={v}
                      className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-linha text-sm has-[:checked]:border-azul has-[:checked]:bg-azul has-[:checked]:text-white"
                    >
                      <input type="radio" name={n.campo} value={v} required className="sr-only" />
                      {v}
                    </label>
                  ))}
                </span>
              </fieldset>
            ))}
            <label className="rotulo">
              Comentário (opcional)
              <input name="comentario" className="campo" maxLength={200} />
            </label>
            <BotaoEnviar>Enviar avaliação</BotaoEnviar>
          </Formulario>
        </section>
      )}

      {jogo.status === "disputed" && (
        <p className="cartao text-suave">
          Placar em disputa. A Liga analisa as fotos e a súmula e decide em até 72 horas.
        </p>
      )}
    </div>
  );
}
