export const TEMPORADA_ATUAL = 2027;

export const SETORES = [
  { slug: "norte", nome: "Norte", zona: "norte", inscricoesAbertas: true },
  { slug: "sul", nome: "Sul", zona: "sul", inscricoesAbertas: false },
  { slug: "leste", nome: "Leste", zona: "leste", inscricoesAbertas: false },
  { slug: "oeste", nome: "Oeste", zona: "oeste", inscricoesAbertas: false },
  { slug: "guarulhos", nome: "Guarulhos", zona: "guarulhos", inscricoesAbertas: false },
] as const;

/** Por enquanto, só o Setor Norte recebe inscrição de time. */
export function setorComInscricoesAbertas(zona: string | null | undefined): boolean {
  return SETORES.some((s) => s.zona === zona && s.inscricoesAbertas);
}

export type Setor = (typeof SETORES)[number];
export type Zona = Setor["zona"];

export function setorPorSlug(slug: string): Setor | null {
  return SETORES.find((s) => s.slug === slug) ?? null;
}

export function nomeDoSetor(zona: string | null | undefined): string {
  return SETORES.find((s) => s.zona === zona)?.nome ?? "Sem setor";
}
