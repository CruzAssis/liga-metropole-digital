"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function entrarNoElenco(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const codigo = String(dados.get("codigo") ?? "").trim();
  if (!codigo) return { erro: "Informe o código que o diretor passou." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_entrar_no_elenco", {
    _codigo: codigo,
    _apelido: String(dados.get("apelido") ?? ""),
    _posicao: String(dados.get("posicao") ?? ""),
  });
  if (error) return { erro: error.message };
  revalidatePath("/app/jogador");
  redirect("/app/jogador?entrou=1");
}

export async function confirmarPresenca(dados: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.rpc("v2_confirmar_presenca", {
    _match: String(dados.get("jogo")),
    _vai: dados.get("vai") === "sim",
  });
  revalidatePath("/app/jogador");
}

export async function sairDoElenco(dados: FormData) {
  const supabase = await criarClienteServidor();
  await supabase.rpc("v2_sair_do_elenco", { _team_id: String(dados.get("time")) });
  revalidatePath("/app/jogador");
}
