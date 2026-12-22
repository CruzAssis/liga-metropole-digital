"use server";

import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { inicioDaConta, tipoDaConta } from "@/lib/conta";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function definirConta(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const tipo = tipoDaConta(String(dados.get("tipo") ?? ""));
  const nome = String(dados.get("nome") ?? "").trim();
  if (!tipo) return { erro: "Escolha se você é diretor, jogador ou torcedor." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_definir_conta", {
    _tipo: tipo,
    _nome: nome,
    _whatsapp: String(dados.get("whatsapp") ?? "").trim(),
  });
  if (error) return { erro: error.message };
  redirect(inicioDaConta(tipo));
}
