export const TEMPORADA_ATUAL = 2027;

export const SETORES = [
  { slug: "norte", nome: "Norte", zona: "norte" },
  { slug: "sul", nome: "Sul", zona: "sul" },
  { slug: "leste", nome: "Leste", zona: "leste" },
  { slug: "oeste", nome: "Oeste", zona: "oeste" },
  { slug: "guarulhos", nome: "Guarulhos", zona: "guarulhos" },
] as const;

export type Setor = (typeof SETORES)[number];
export type Zona = Setor["zona"];

export function setorPorSlug(slug: string): Setor | null {
  return SETORES.find((s) => s.slug === slug) ?? null;
}

export function nomeDoSetor(zona: string | null | undefined): string {
  return SETORES.find((s) => s.zona === zona)?.nome ?? "Sem setor";
}
