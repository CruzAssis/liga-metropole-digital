import type { ReactNode } from "react";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { dataJogo } from "@/lib/conta";
import { linkWhatsapp, telefoneLegivel } from "@/lib/contato";
import { nomeDaModalidade } from "@/lib/modalidades";
import { AVISO, espera, PRAZO_DISPUTA, resultadoDoJogo } from "@/lib/organizacao";
import { NOME_DO_TIPO, statusDoJogo, tipoDoRegistro } from "@/lib/regras";
import { nomeDoSetor } from "@/lib/setores";
import type { JogoDaLiga, TimeDaLiga } from "@/lib/tipos";
import { aprovarTime, decidirJogo, recusarTime } from "./actions";

const RESUMO = "abrir text-sm text-suave hover:text-texto";

/** Botão que abre a conversa. Some quando a pessoa não deixou número. */
export function Conversa({
  numero,
  texto,
  children,
  principal = false,
}: {
  numero: string | null;
  texto: string;
  children: ReactNode;
  principal?: boolean;
}) {
  if (!numero) return null;
  return (
    <BotaoWhatsapp href={linkWhatsapp(texto, numero)} principal={principal}>
      {children}
    </BotaoWhatsapp>
  );
}

function Diretor({ time }: { time: TimeDaLiga }) {
  return (
    <p className="text-sm break-words">
      <span className="text-suave">Diretor: </span>
      {time.diretor || "sem nome"}
      {time.whatsapp ? (
        ` · ${telefoneLegivel(time.whatsapp)}`
      ) : (
        <span className="text-alerta"> · sem WhatsApp cadastrado</span>
      )}
      {time.email && (
        <>
          {" · "}
          <a href={`mailto:${time.email}`} className="text-azul-claro hover:underline">
            {time.email}
          </a>
        </>
      )}
    </p>
  );
}

function Recusar({ time, rotulo, ajuda, botao }: { time: TimeDaLiga; rotulo: string; ajuda: string; botao: string }) {
  return (
    <details>
      <summary className={RESUMO}>{rotulo}</summary>
      <Formulario acao={recusarTime} className="mt-2 flex flex-col gap-3">
        <input type="hidden" name="time" value={time.team_id} />
        <label className="rotulo">
          Motivo
          <textarea name="motivo" className="campo" rows={2} maxLength={300} required />
          <span className="ajuda block">{ajuda}</span>
        </label>
        <BotaoEnviar className="botao-secundario text-erro">{botao}</BotaoEnviar>
      </Formulario>
    </details>
  );
}

function Ficha({ time }: { time: TimeDaLiga }) {
  return (
    <p className="mt-1 text-sm text-suave">
      {nomeDaModalidade(time.modalidade)} · {NOME_DO_TIPO[tipoDoRegistro(time.registration_type)]} · Setor{" "}
      {nomeDoSetor(time.zona)}
      {time.bairro ? ` · ${time.bairro}` : ""}
    </p>
  );
}

/** Inscrição esperando a Liga. */
export function CartaoInscricao({ time }: { time: TimeDaLiga }) {
  const dia = new Date(time.inscrito_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
  return (
    <li className="cartao flex flex-col gap-3 border-l-4 border-l-alerta">
      <div>
        <h3 className="text-2xl font-bold">{time.nome}</h3>
        <Ficha time={time} />
        <p className="mt-1 text-sm">
          <span className="text-suave">Inscrito em {dia}: </span>
          <strong className="text-alerta">{espera(time.inscrito_em)}</strong>
        </p>
        <div className="mt-1">
          <Diretor time={time} />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <Formulario acao={aprovarTime} className="flex flex-col gap-2 sm:min-w-44">
          <input type="hidden" name="time" value={time.team_id} />
          <BotaoEnviar>Aprovar time</BotaoEnviar>
        </Formulario>
        <Conversa numero={time.whatsapp} texto={AVISO.recebida(time)}>
          Chamar no WhatsApp
        </Conversa>
      </div>
      <Recusar
        time={time}
        rotulo="Recusar inscrição"
        ajuda="O diretor lê esse texto no painel e pode se inscrever de novo."
        botao="Recusar inscrição"
      />
    </li>
  );
}

/** Time aprovado: números e contato. */
export function LinhaTime({ time }: { time: TimeDaLiga }) {
  return (
    <li className="flex flex-col gap-2 border-t border-linha px-5 py-4 first:border-t-0">
      <div>
        <h3 className="text-xl font-bold">
          {time.nome}
          {time.fundador && <span className="selo selo-azul ml-2 align-middle font-sans normal-case">Fundador</span>}
        </h3>
        <Ficha time={time} />
        <p className="mt-1 text-sm">
          {time.jogadores} {time.jogadores === 1 ? "jogador" : "jogadores"} · {time.jogos}{" "}
          {time.jogos === 1 ? "jogo" : "jogos"} · {time.wo} W.O.
        </p>
        <Diretor time={time} />
      </div>
      <div className="flex flex-col gap-x-4 sm:flex-row sm:items-start">
        <Conversa numero={time.whatsapp} texto={AVISO.conversa(time)}>
          Chamar no WhatsApp
        </Conversa>
        <Recusar
          time={time}
          rotulo="Tirar da Liga"
          ajuda="O time sai do ranking, e os convites e jogos marcados dele caem. O diretor lê esse texto no painel."
          botao="Tirar da Liga"
        />
      </div>
    </li>
  );
}

export function LinhaRecusado({ time }: { time: TimeDaLiga }) {
  return (
    <li className="flex flex-col gap-2 border-t border-linha px-5 py-4 first:border-t-0">
      <div>
        <h3 className="text-xl font-bold">{time.nome}</h3>
        <Ficha time={time} />
        {time.motivo && <p className="mt-1 text-sm">Motivo: {time.motivo}</p>}
        <Diretor time={time} />
      </div>
      <Formulario acao={aprovarTime} className="flex flex-col gap-2 sm:max-w-60">
        <input type="hidden" name="time" value={time.team_id} />
        <BotaoEnviar className="botao-secundario">Aprovar mesmo assim</BotaoEnviar>
      </Formulario>
    </li>
  );
}

/** Jogo com os contatos dos dois lados e a decisão da Liga. */
export function CartaoJogo({ jogo, destaque = false }: { jogo: JogoDaLiga; destaque?: boolean }) {
  const convite = jogo.status === "proposed";
  const encerrado = ["confirmed", "closed", "wo_host", "wo_visitor"].includes(jogo.status);
  return (
    <li className={`cartao flex flex-col gap-3 ${destaque ? "border-l-4 border-l-alerta" : ""}`}>
      <div>
        <h3 className="text-xl font-bold">
          {encerrado ? resultadoDoJogo(jogo) : `${jogo.casa_nome} x ${jogo.fora_nome}`}
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-suave">
          {dataJogo(jogo.quando)}
          {jogo.local ? ` · ${jogo.local}` : ""} · {nomeDaModalidade(jogo.modalidade)}
          <span className="selo text-suave">{statusDoJogo(jogo)}</span>
          {!jogo.vale_ponto && <span className="selo text-suave">Amistoso</span>}
        </p>
        {!encerrado && jogo.gols_casa !== null && (
          <p className="mt-2 text-sm">
            <span className="text-suave">Placar do mandante: </span>
            <strong>
              {jogo.gols_casa} x {jogo.gols_fora}
            </strong>
          </p>
        )}
        {jogo.motivo && !encerrado && (
          <p className="mt-2 rounded-xl bg-painel-2 px-4 py-3 text-sm">
            <span className="text-suave">O visitante contestou: </span>
            {jogo.motivo}
          </p>
        )}
        {jogo.status === "disputed" && jogo.contestado_em && (
          <p className="mt-2 text-sm text-alerta">
            Decidir até {dataJogo(new Date(new Date(jogo.contestado_em).getTime() + PRAZO_DISPUTA).toISOString())}
          </p>
        )}
        <p className="mt-2 flex flex-wrap gap-x-4 text-sm">
          {jogo.foto && (
            <a
              href={jogo.foto}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center font-semibold text-azul-claro hover:underline"
            >
              Ver a foto do check-in ↗
            </a>
          )}
          {jogo.lat !== null && jogo.lng !== null && (
            <a
              href={`https://www.google.com/maps?q=${jogo.lat},${jogo.lng}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center font-semibold text-azul-claro hover:underline"
            >
              Ver onde foi feito ↗
            </a>
          )}
          {!jogo.checkin_em && !convite && !encerrado && <span className="text-suave">Sem check-in.</span>}
        </p>
      </div>
      {(jogo.casa_whatsapp || jogo.fora_whatsapp) && (
        <p className="text-sm text-suave">{encerrado ? "Avisar o resultado:" : "Falar com o diretor:"}</p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Conversa numero={jogo.casa_whatsapp} texto={encerrado ? AVISO.decisao(jogo) : AVISO.jogo(jogo)}>
          {jogo.casa_nome}
        </Conversa>
        <Conversa numero={jogo.fora_whatsapp} texto={encerrado ? AVISO.decisao(jogo) : AVISO.jogo(jogo)}>
          {jogo.fora_nome}
        </Conversa>
      </div>
      <details>
        <summary className={destaque ? "abrir font-semibold" : RESUMO}>
          {encerrado ? "Corrigir o resultado" : convite ? "Cancelar o convite" : "Decidir este jogo"}
        </summary>
        <Formulario acao={decidirJogo} className="mt-2 flex flex-col gap-3">
          <input type="hidden" name="jogo" value={jogo.match_id} />
          {!convite && (
            <>
              <div className="grid grid-cols-2 items-end gap-3">
                <label className="rotulo">
                  Gols do {jogo.casa_nome}
                  <input
                    name="gols_casa"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={50}
                    className="campo"
                    defaultValue={jogo.gols_casa ?? undefined}
                  />
                </label>
                <label className="rotulo">
                  Gols do {jogo.fora_nome}
                  <input
                    name="gols_fora"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={50}
                    className="campo"
                    defaultValue={jogo.gols_fora ?? undefined}
                  />
                </label>
              </div>
              <BotaoEnviar name="decisao" value="placar">
                Vale esse placar
              </BotaoEnviar>
              <div className="grid gap-3 sm:grid-cols-2">
                <BotaoEnviar name="decisao" value="wo_casa" className="botao-secundario">
                  W.O.: {jogo.casa_nome} faltou
                </BotaoEnviar>
                <BotaoEnviar name="decisao" value="wo_fora" className="botao-secundario">
                  W.O.: {jogo.fora_nome} faltou
                </BotaoEnviar>
              </div>
            </>
          )}
          <BotaoEnviar name="decisao" value="cancelar" className="botao-secundario text-erro">
            {convite ? "Cancelar o convite" : "Cancelar o jogo"}
          </BotaoEnviar>
        </Formulario>
      </details>
    </li>
  );
}
