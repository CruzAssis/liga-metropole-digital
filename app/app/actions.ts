"use server";

import { revalidatePath } from "next/cache";
import type { EstadoForm } from "@/components/Formulario";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/tipos";

export async function tirarDoElenco(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const jogador = String(dados.get("jogador") ?? "");
  if (!jogador) return { erro: "Escolha o jogador." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_tirar_do_elenco", { _athlete_id: jogador });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/app");
  return { ok: "Jogador fora do elenco. Os números dele ficam guardados." };
}
