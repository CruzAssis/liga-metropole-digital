import "server-only";
import { supabaseConfig } from "@/lib/env";

/**
 * O botão do Google só aparece quando o provedor está ligado no Supabase
 * (Authentication → Sign In / Providers). Desligado, o clique terminava numa
 * página de erro. Ao ligar lá, o botão volta sozinho em até 5 minutos.
 */
export async function googleLigado(): Promise<boolean> {
  try {
    const { url, anonKey } = supabaseConfig();
    const resposta = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anonKey },
      next: { revalidate: 300 },
    });
    if (!resposta.ok) return false;
    const dados = (await resposta.json()) as { external?: { google?: boolean } };
    return dados.external?.google === true;
  } catch {
    return false;
  }
}
