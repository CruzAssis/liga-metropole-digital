// Regras de tela do painel da organização: o que está esperando a Liga e o texto pronto de cada aviso.
import { dataJogo } from "@/lib/conta";
import { SITE } from "@/lib/contato";
import { nomeDaModalidade } from "@/lib/modalidades";
import { NOME_DO_TIPO, tipoDoRegistro } from "@/lib/regras";
import type { JogoDaLiga, TimeDaLiga } from "@/lib/tipos";

const HORA = 3600_000;
const DIA = 24 * HORA;

/** Prazo da Liga para decidir uma contestação, prometido na tela do jogo. */
export const PRAZO_DISPUTA = 72 * HORA;

export function primeiroNome(nome: string | null | undefined): string {
  return (nome ?? "").trim().split(/\s+/)[0] ?? "";
}

function ola(nome: string | null): string {
  const n = primeiroNome(nome);
  return n ? `Oi, ${n}!` : "Oi!";
}

/** "chegou hoje", "esperando há 1 dia", "esperando há 130 dias" */
export function espera(desde: string, agora = new Date()): string {
  const dias = Math.floor((agora.getTime() - new Date(desde).getTime()) / DIA);
  if (dias <= 0) return "chegou hoje";
  return dias === 1 ? "esperando há 1 dia" : `esperando há ${dias} dias`;
}

/**
 * Separa os jogos pelo que falta fazer. "Sem desfecho" é o jogo que já devia ter acabado e
 * ninguém lançou: marcado sem check-in 6 horas depois do horário, ou com check-in e sem placar no
 * dia seguinte. É onde aparece o W.O.
 */
export function separarJogos(jogos: readonly JogoDaLiga[], agora = new Date()) {
  const passou = (j: JogoDaLiga, horas: number) =>
    j.quando !== null && agora.getTime() - new Date(j.quando).getTime() > horas * HORA;
  const semDesfecho = (j: JogoDaLiga) =>
    (j.status === "scheduled" && passou(j, 6)) || (j.status === "live" && passou(j, 24));
  return {
    disputas: jogos.filter((j) => j.status === "disputed"),
    semDesfecho: jogos.filter(semDesfecho),
    andamento: jogos.filter(
      (j) => ["scheduled", "live", "awaiting_confirmation"].includes(j.status) && !semDesfecho(j),
    ),
    // Convite que venceu sem resposta não precisa de ninguém.
    convites: jogos.filter((j) => j.status === "proposed" && !passou(j, 0)),
    encerrados: jogos.filter((j) => ["confirmed", "closed", "wo_host", "wo_visitor"].includes(j.status)).reverse(),
  };
}

export function resumoDoTime(t: TimeDaLiga): string {
  return `${nomeDaModalidade(t.modalidade)}, ${NOME_DO_TIPO[tipoDoRegistro(t.registration_type)].toLowerCase()}`;
}

export function resultadoDoJogo(j: JogoDaLiga): string {
  if (j.status === "wo_host") return `W.O. do ${j.casa_nome}: vitória do ${j.fora_nome} por 3 a 0`;
  if (j.status === "wo_visitor") return `W.O. do ${j.fora_nome}: vitória do ${j.casa_nome} por 3 a 0`;
  return `${j.casa_nome} ${j.gols_casa ?? 0} x ${j.gols_fora ?? 0} ${j.fora_nome}`;
}

/** Textos que a Liga manda no WhatsApp. Abrem prontos, e dá para mudar antes de enviar. */
export const AVISO = {
  recebida: (t: TimeDaLiga) =>
    `${ola(t.diretor)} Aqui é da Liga Metrópole SP. Recebi a inscrição do ${t.nome} (${resumoDoTime(t)}). Posso confirmar uns dados com você?`,
  aprovado: (t: TimeDaLiga) =>
    `${ola(t.diretor)} O ${t.nome} está aprovado na Liga Metrópole SP. Agora é chamar os jogadores pelo link do elenco e marcar o primeiro jogo. Está tudo aqui: ${SITE}/app`,
  recusado: (t: TimeDaLiga) =>
    `${ola(t.diretor)} A inscrição do ${t.nome} na Liga Metrópole SP não foi aprovada: ${t.motivo ?? ""}. Se der para corrigir, é só se inscrever de novo: ${SITE}/app/inscrever`,
  conversa: (t: TimeDaLiga) => `${ola(t.diretor)} Aqui é da Liga Metrópole SP, sobre o ${t.nome}: `,
  jogo: (j: JogoDaLiga) =>
    `Oi! Aqui é da Liga Metrópole SP, sobre o jogo ${j.casa_nome} x ${j.fora_nome} (${dataJogo(j.quando)}): `,
  decisao: (j: JogoDaLiga) =>
    `Oi! Decisão da Liga Metrópole SP sobre o jogo de ${dataJogo(j.quando)}: ${resultadoDoJogo(j)}. Está no app: ${SITE}/app/jogos/${j.match_id}`,
};
