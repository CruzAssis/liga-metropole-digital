"use server";

import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { SETORES } from "@/lib/setores";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/tipos";

export async function inscreverTime(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const nome = String(dados.get("nome") ?? "").trim();
  const zona = String(dados.get("zona") ?? "");
  const fins = Number(dados.get("fins"));
  const bairro = String(dados.get("bairro") ?? "").trim();

  if (!nome) return { erro: "Informe o nome do time." };
  if (!SETORES.some((s) => s.zona === zona)) return { erro: "Escolha o setor do time." };
  if (!Number.isInteger(fins) || fins < 0 || fins > 4) return { erro: "Diga em quantos fins de semana vocês têm campo." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_inscrever_time", {
    _nome: nome,
    _zona: zona,
    _campo_fins_de_semana: fins,
    _bairro: bairro || null,
  });
  if (error) return { erro: mensagemDeErro(error) };
  redirect("/app");
}
