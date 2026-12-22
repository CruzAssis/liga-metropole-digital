// Modalidades da Liga. Cada uma tem rankings próprios por setor; um time só
// enfrenta times da mesma modalidade.
//
// Em 2027 a Liga começa pelo campo, na Zona Norte. Para abrir fut 7 ou salão, troque
// inscricoesAbertas para true: a escolha volta para a inscrição, e as abas, para os rankings.
// Os textos da página inicial falam só de campo e precisam ser revistos junto.

export type Modalidade = "campo" | "fut7" | "salao";

export interface InfoModalidade {
  slug: Modalidade;
  nome: string;
  detalhe: string;
  /** Onde o mandante joga em casa: "campo" ou "quadra". */
  lugar: "campo" | "quadra";
  quando: string;
  /** Recebe inscrição de time agora? Fechada, vai para a lista de interesse. */
  inscricoesAbertas: boolean;
}

export const MODALIDADES: readonly InfoModalidade[] = [
  { slug: "campo", nome: "Campo", detalhe: "futebol de 11", lugar: "campo", quando: "sábado e domingo", inscricoesAbertas: true },
  {
    slug: "fut7",
    nome: "Fut 7",
    detalhe: "society",
    lugar: "quadra",
    quando: "noites de semana e fins de semana",
    inscricoesAbertas: false,
  },
  {
    slug: "salao",
    nome: "Salão",
    detalhe: "futsal",
    lugar: "quadra",
    quando: "noites de semana e fins de semana",
    inscricoesAbertas: false,
  },
];

export const MODALIDADES_ABERTAS = MODALIDADES.filter((m) => m.inscricoesAbertas);

export const MODALIDADE_PADRAO: Modalidade = "campo";

export function ehModalidade(valor: unknown): valor is Modalidade {
  return valor === "campo" || valor === "fut7" || valor === "salao";
}

export function modalidadeComInscricoesAbertas(valor: unknown): valor is Modalidade {
  return MODALIDADES_ABERTAS.some((m) => m.slug === valor);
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
