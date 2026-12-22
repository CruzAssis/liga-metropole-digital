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
  /** O que a Liga escreveu ao recusar a inscrição. */
  motivo: string | null;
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
  /** Falso fora da 1ª fase: o jogo é amistoso e não entra no ranking. */
  vale_ponto: boolean;
  /** Quem pediu para cancelar o jogo marcado. */
  cancelamento: "meu" | "deles" | null;
  foto: string | null;
  motivo_disputa: string | null;
}

/** Diretor do outro time; só vem para quem tem convite ou jogo com ele. */
export interface ContatoAdversario {
  time_nome: string;
  diretor: string | null;
  whatsapp: string | null;
}

/** Linha de v2_admin_times (painel da organização). */
export interface TimeDaLiga {
  team_id: string;
  nome: string;
  modalidade: string;
  zona: string | null;
  bairro: string | null;
  registration_type: "host" | "mixed" | "visitor";
  ranking_tipo: "mandantes" | "visitantes";
  status: "pending" | "approved" | "rejected" | "waitlist";
  motivo: string | null;
  fundador: boolean;
  inscrito_em: string;
  aprovado_em: string | null;
  diretor: string | null;
  email: string | null;
  whatsapp: string | null;
  jogadores: number;
  jogos: number;
  wo: number;
}

/** Linha de v2_admin_jogos (painel da organização). */
export interface JogoDaLiga {
  match_id: string;
  status: string;
  quando: string | null;
  local: string | null;
  modalidade: string;
  vale_ponto: boolean;
  casa_nome: string;
  casa_whatsapp: string | null;
  fora_nome: string;
  fora_whatsapp: string | null;
  gols_casa: number | null;
  gols_fora: number | null;
  checkin_em: string | null;
  foto: string | null;
  lat: number | null;
  lng: number | null;
  placar_em: string | null;
  contestado_em: string | null;
  motivo: string | null;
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
