"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/supabase/server";

export async function votar(dados: FormData) {
  const jogo = String(dados.get("jogo"));
  const { supabase, user } = await usuarioAtual();
  if (!user) redirect(`/entrar?voltar=/jogos/${jogo}/craque`);
  const { error } = await supabase.rpc("v2_votar_craque", { _match: jogo, _athlete: String(dados.get("atleta")) });
  if (error) redirect(`/jogos/${jogo}/craque?erro=${encodeURIComponent(error.message)}`);
  revalidatePath(`/jogos/${jogo}/craque`);
  redirect(`/jogos/${jogo}/craque?ok=1`);
}
