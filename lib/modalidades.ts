// Modalidades da Liga. Cada uma tem rankings próprios por setor; um time só
// enfrenta times da mesma modalidade.

export type Modalidade = "campo" | "fut7" | "salao";

export interface InfoModalidade {
  slug: Modalidade;
  nome: string;
  detalhe: string;
  /** Onde o mandante joga em casa: "campo" ou "quadra". */
  lugar: "campo" | "quadra";
  quando: string;
}

export const MODALIDADES: readonly InfoModalidade[] = [
  { slug: "campo", nome: "Campo", detalhe: "futebol de 11", lugar: "campo", quando: "sábado e domingo" },
  { slug: "fut7", nome: "Fut 7", detalhe: "society", lugar: "quadra", quando: "noites de semana e fins de semana" },
  { slug: "salao", nome: "Salão", detalhe: "futsal", lugar: "quadra", quando: "noites de semana e fins de semana" },
];

export const MODALIDADE_PADRAO: Modalidade = "campo";

export function ehModalidade(valor: unknown): valor is Modalidade {
  return valor === "campo" || valor === "fut7" || valor === "salao";
}

/** Lê a modalidade de um parâmetro de URL ou formulário; qualquer outra coisa vira "campo". */
export function modalidadeDe(valor: string | string[] | null | undefined): Modalidade {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return ehModalidade(v) ? v : MODALIDADE_PADRAO;
}

export function infoDaModalidade(m: Modalidade): InfoModalidade {
  return MODALIDADES.find((x) => x.slug === m) ?? MODALIDADES[0];
}

export function nomeDaModalidade(m: string | null | undefined): string {
  return ehModalidade(m) ? infoDaModalidade(m).nome : "Campo";
}

/** O parâmetro veio na URL, mas não é uma modalidade válida (ex.: ?modalidade=xyz). */
export function modalidadeInvalida(valor: string | string[] | null | undefined): boolean {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return v !== undefined && v !== "" && !ehModalidade(v);
}
