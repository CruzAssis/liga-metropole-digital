import type { MetadataRoute } from "next";
import { MODALIDADES } from "@/lib/modalidades";
import { SETORES } from "@/lib/setores";

const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://liga-metropole-digital.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const paginas: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/termos`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/privacidade`, changeFrequency: "monthly", priority: 0.3 },
  ];
  for (const setor of SETORES) {
    for (const modalidade of MODALIDADES) {
      paginas.push({
        url:
          modalidade.slug === "campo"
            ? `${BASE}/setores/${setor.slug}`
            : `${BASE}/setores/${setor.slug}?modalidade=${modalidade.slug}`,
        changeFrequency: "weekly",
        priority: setor.inscricoesAbertas ? 0.9 : 0.6,
      });
    }
  }
  return paginas;
}
