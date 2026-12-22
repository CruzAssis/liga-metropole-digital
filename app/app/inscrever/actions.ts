"use server";

import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { ehModalidade, modalidadeComInscricoesAbertas } from "@/lib/modalidades";
import { SETORES, setorComInscricoesAbertas } from "@/lib/setores";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/tipos";

export async function inscreverTime(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const nome = String(dados.get("nome") ?? "").trim();
  const zona = String(dados.get("zona") ?? "");
  const modalidade = String(dados.get("modalidade") ?? "");
  const mandos = Number(dados.get("mandos"));
  const bairro = String(dados.get("bairro") ?? "").trim();
  const whatsapp = String(dados.get("whatsapp") ?? "").trim();

  if (!nome) return { erro: "Informe o nome do time." };
  if (!whatsapp) return { erro: "Informe seu WhatsApp com DDD. É por ele que a Liga fala com o time." };
  if (!ehModalidade(modalidade)) return { erro: "Escolha a modalidade do time." };
  if (!modalidadeComInscricoesAbertas(modalidade)) {
    return {
      erro: "Por enquanto, a Liga recebe só time de campo. Fut 7 e salão entram pela lista de interesse no Instagram @ligametropole.",
    };
  }
  if (!SETORES.some((s) => s.zona === zona)) return { erro: "Escolha o setor do time." };
  if (!setorComInscricoesAbertas(zona)) {
    return {
      erro: "As inscrições estão abertas só para o Setor Norte por enquanto. Os outros setores entram pela lista de interesse no Instagram @ligametropole.",
    };
  }
  if (!Number.isInteger(mandos) || mandos < 0 || mandos > 4) {
    return { erro: "Diga com que frequência vocês têm campo." };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_inscrever_time", {
    _nome: nome,
    _zona: zona,
    _modalidade: modalidade,
    _mandos_por_mes: mandos,
    _bairro: bairro || null,
    _whatsapp: whatsapp,
  });
  if (error) return { erro: mensagemDeErro(error) };
  redirect("/app");
}
