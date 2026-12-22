"use server";

import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/tipos";

// O banco confere, em cada função, se quem chamou é da organização.

function texto(dados: FormData, campo: string) {
  return String(dados.get(campo) ?? "").trim();
}

export async function aprovarTime(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const time = texto(dados, "time");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_admin_aprovar_time", { _team_id: time });
  if (error) return { erro: mensagemDeErro(error) };
  redirect(`/app/organizacao?feito=aprovado&id=${time}`);
}

export async function recusarTime(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const time = texto(dados, "time");
  const motivo = texto(dados, "motivo");
  if (!motivo) return { erro: "Escreva o motivo. O diretor lê esse texto no painel dele." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_admin_recusar_time", { _team_id: time, _motivo: motivo });
  if (error) return { erro: mensagemDeErro(error) };
  redirect(`/app/organizacao?feito=recusado&id=${time}`);
}

export async function decidirJogo(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const jogo = texto(dados, "jogo");
  const decisao = texto(dados, "decisao");
  if (!["placar", "wo_casa", "wo_fora", "cancelar"].includes(decisao)) return { erro: "Escolha a decisão." };

  const [casa, fora] = ["gols_casa", "gols_fora"].map((campo) => {
    const valor = texto(dados, campo);
    return /^\d{1,2}$/.test(valor) ? Number(valor) : null;
  });
  if (decisao === "placar" && (casa === null || fora === null)) return { erro: "Informe os gols dos dois times." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_admin_decidir_jogo", {
    _match: jogo,
    _decisao: decisao,
    _gols_casa: decisao === "placar" ? casa : null,
    _gols_fora: decisao === "placar" ? fora : null,
  });
  if (error) return { erro: mensagemDeErro(error) };
  redirect(`/app/organizacao?feito=${decisao === "cancelar" ? "cancelado" : "decidido"}&id=${jogo}`);
}
