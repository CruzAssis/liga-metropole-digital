// Regras da Liga Metrópole SP (plano 2027). Funções puras, sem banco: o banco
// aplica as mesmas regras nas funções v2_* (supabase/migrations/20261216120000_v2_liga_ano_todo.sql).

export type TipoTime = "mandante" | "misto" | "visitante";
export type RankingTipo = "mandantes" | "visitantes";
export type RegistrationType = "host" | "mixed" | "visitor";

export const PONTOS = { vitoria: 3, empate: 1, derrota: 0, wo: -1 } as const;
export const MINIMO_JOGOS_2A_FASE = 6;
export const TETO_SERIE_A = 60;
export const VAGAS_FUNDADOR = 30;
export const MAX_JOGOS_POR_SEMANA = 2;
export const FIM_PROMOCAO_FUNDADORES = "2027-02-28";
/** Mensalidade por time em 2027, em reais. Quem entra até 28/02 não paga inscrição. */
export const MENSALIDADE_2027 = 99;

/**
 * Pela resposta "quantas vezes por mês o time tem o campo ou a quadra" (0 a 4):
 * 4 = mandante; 1 a 3 = misto (em geral, divide o campo com outro time); 0 = visitante.
 */
export function tipoPorMandos(mandosPorMes: number): TipoTime {
  if (!Number.isInteger(mandosPorMes) || mandosPorMes < 0 || mandosPorMes > 4) {
    throw new RangeError("Informe de 0 a 4 vezes por mês.");
  }
  if (mandosPorMes === 4) return "mandante";
  if (mandosPorMes >= 1) return "misto";
  return "visitante";
}

/** Recomendação do plano: o misto joga no ranking de mandantes. */
export function rankingDoTipo(tipo: TipoTime): RankingTipo {
  return tipo === "visitante" ? "visitantes" : "mandantes";
}

export function tipoDoRegistro(registrationType: string): TipoTime {
  if (registrationType === "host") return "mandante";
  if (registrationType === "mixed") return "misto";
  return "visitante";
}

export const NOME_DO_TIPO: Record<TipoTime, string> = {
  mandante: "Mandante",
  misto: "Misto",
  visitante: "Visitante",
};

/** Só mandante e misto podem ser o time da casa. */
export function podeSerCasa(tipo: TipoTime): boolean {
  return tipo !== "visitante";
}

export function pontos(l: { vitorias: number; empates: number; wo: number }): number {
  return PONTOS.vitoria * l.vitorias + PONTOS.empate * l.empates + PONTOS.wo * l.wo;
}

/** 8 classificados com 12 a 47 times no ranking; 16 com 48 a 60; nenhum abaixo de 12. */
export function classificadosPorTamanho(timesNoRanking: number): 0 | 8 | 16 {
  const n = Math.min(timesNoRanking, TETO_SERIE_A);
  if (n >= 48) return 16;
  if (n >= 12) return 8;
  return 0;
}

export interface LinhaRanking {
  team_id: string;
  nome: string;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  gols_pro: number;
  gols_contra: number;
  saldo: number;
  wo: number;
  pontos: number;
  aproveitamento: number;
  fair_play: number;
}

/** Pontos; depois aproveitamento, vitórias, saldo, gols pró, fair play e nome. */
export function ordenarRanking<T extends LinhaRanking>(linhas: readonly T[]): T[] {
  return [...linhas].sort(
    (a, b) =>
      b.pontos - a.pontos ||
      Number(b.aproveitamento) - Number(a.aproveitamento) ||
      b.vitorias - a.vitorias ||
      b.saldo - a.saldo ||
      b.gols_pro - a.gols_pro ||
      Number(b.fair_play) - Number(a.fair_play) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
}

/** Quem vai para a 2ª fase: os melhores do ranking que cumpriram o mínimo de jogos. */
export function classificados<T extends LinhaRanking>(linhas: readonly T[]) {
  const vagas = classificadosPorTamanho(linhas.length);
  const aptos = ordenarRanking(linhas).filter((l) => l.jogos >= MINIMO_JOGOS_2A_FASE);
  return { vagas, lista: aptos.slice(0, vagas), completo: vagas > 0 && aptos.length >= vagas };
}

/**
 * Ordem do chaveamento em que 1º e 2º só se encontram na final.
 * 8 → (1x8)(4x5)(2x7)(3x6); 16 → (1x16)(8x9)(4x13)(5x12)(2x15)(7x10)(3x14)(6x11).
 */
export function chaveamento(n: 8 | 16): Array<[number, number]> {
  let posicoes = [1, 2];
  while (posicoes.length < n) {
    const total = posicoes.length * 2;
    posicoes = posicoes.flatMap((p) => [p, total + 1 - p]);
  }
  const jogos: Array<[number, number]> = [];
  for (let i = 0; i < posicoes.length; i += 2) jogos.push([posicoes[i], posicoes[i + 1]]);
  return jogos;
}

/** Confrontos da 2ª fase a partir do ranking (ex.: 1º x 8º). */
export function confrontosSegundaFase<T extends LinhaRanking>(linhas: readonly T[]) {
  const { vagas, lista, completo } = classificados(linhas);
  if (!completo || (vagas !== 8 && vagas !== 16)) return [];
  return chaveamento(vagas).map(([a, b]) => ({ casa: lista[a - 1], fora: lista[b - 1], seeds: [a, b] as const }));
}

/** Tradução do status do jogo para a tela. */
export const STATUS_JOGO: Record<string, string> = {
  proposed: "Convite enviado",
  scheduled: "Marcado",
  live: "Check-in feito",
  awaiting_confirmation: "Placar esperando confirmação",
  pending_confirm: "Placar esperando confirmação",
  confirmed: "Valendo ponto",
  closed: "Encerrado",
  disputed: "Em disputa",
  wo: "W.O.",
  wo_host: "W.O. do time da casa",
  wo_visitor: "W.O. do visitante",
  cancelled: "Cancelado",
};
