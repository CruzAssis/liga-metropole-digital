// Formato do que as funções v2_* do banco devolvem.

export interface MeuTime {
  team_id: string;
  nome: string;
  escudo: string | null;
  registration_type: "host" | "mixed" | "visitor";
  ranking_tipo: "mandantes" | "visitantes";
  zona: string | null;
  modalidade: "campo" | "fut7" | "salao";
  status: "pending" | "approved" | "rejected" | "waitlist";
  fundador: boolean;
}

export interface JogadorDoElenco {
  athlete_id: string;
  nome: string;
  apelido: string | null;
  posicao: string | null;
  /** Resposta à convocação de um jogo; null enquanto não respondeu. */
  vai: boolean | null;
}

export interface MeuJogo {
  match_id: string;
  status: string;
  quando: string | null;
  local: string | null;
  origem: string | null;
  casa_id: string;
  casa_nome: string;
  fora_id: string;
  fora_nome: string;
  gols_casa: number | null;
  gols_fora: number | null;
  checkin_em: string | null;
  proposto_por_mim: boolean;
  sou_casa: boolean;
}

export interface LinhaRankingBanco {
  team_id: string;
  nome: string;
  escudo: string | null;
  slug: string | null;
  ranking_tipo: "mandantes" | "visitantes";
  fundador: boolean;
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

export interface TimeDoSetor {
  team_id: string;
  nome: string;
  escudo: string | null;
  ranking_tipo: "mandantes" | "visitantes";
  registration_type: "host" | "mixed" | "visitor";
  bairro: string | null;
}

/** Mensagem legível de um erro do Supabase (as funções do banco já falam português). */
export function mensagemDeErro(erro: unknown): string {
  if (erro && typeof erro === "object" && "message" in erro && typeof erro.message === "string") {
    return erro.message;
  }
  return "Não deu certo. Tente de novo.";
}
