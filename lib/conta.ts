import type { SupabaseClient } from "@supabase/supabase-js";

export type TipoConta = "diretor" | "jogador" | "torcedor";

export const NOME_DA_CONTA: Record<TipoConta, string> = {
  diretor: "Diretor de time",
  jogador: "Jogador",
  torcedor: "Torcedor",
};

export const DESCRICAO_DA_CONTA: Record<TipoConta, string> = {
  diretor: "Inscreve o time, marca os jogos e lança os placares.",
  jogador: "Entra no elenco do time, confirma presença e acompanha os números.",
  torcedor: "Segue times, recebe os avisos de jogo e vota no craque.",
};

/** Normaliza o valor salvo no perfil (o app antigo gravava "director"). */
export function tipoDaConta(valor: string | null | undefined): TipoConta | null {
  if (valor === "diretor" || valor === "director") return "diretor";
  if (valor === "jogador" || valor === "player" || valor === "atleta") return "jogador";
  if (valor === "torcedor" || valor === "supporter") return "torcedor";
  return null;
}

export function inicioDaConta(tipo: TipoConta | null): string {
  if (tipo === "jogador") return "/app/jogador";
  if (tipo === "torcedor") return "/app/torcedor";
  if (tipo === "diretor") return "/app";
  return "/app/conta";
}

export async function minhaConta(supabase: SupabaseClient) {
  const { data } = await supabase.rpc("v2_minha_conta");
  const linha = (data ?? [])[0] as
    { nome: string | null; tipo: string | null; email: string | null; whatsapp: string | null } | undefined;
  return {
    nome: linha?.nome ?? "",
    tipo: tipoDaConta(linha?.tipo),
    email: linha?.email ?? "",
    whatsapp: linha?.whatsapp ?? null,
  };
}

export function dataJogo(quando: string | null) {
  if (!quando) return "Sem data";
  return new Date(quando).toLocaleString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });
}
