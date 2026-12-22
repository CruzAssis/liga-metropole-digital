"use server";

import { revalidatePath } from "next/cache";
import type { EstadoForm } from "@/components/Formulario";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/tipos";

function idDoJogo(dados: FormData) {
  return String(dados.get("match_id") ?? "");
}

export async function responderConvite(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  // Resposta explícita: sem ela, um toque em "Aceitar" num navegador antigo viraria recusa.
  const resposta = dados.get("resposta");
  if (resposta !== "aceitar" && resposta !== "recusar") return { erro: "Toque em aceitar ou recusar." };
  const aceitar = resposta === "aceitar";
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_responder_convite", { _match: idDoJogo(dados), _aceitar: aceitar });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath(`/app/jogos/${idDoJogo(dados)}`);
  return { ok: aceitar ? "Jogo marcado." : "Convite cancelado." };
}

const RESPOSTA_DO_CANCELAMENTO: Record<string, string> = {
  pedido: "Pedido feito. O jogo cai quando o outro diretor concordar.",
  cancelado: "Jogo cancelado.",
  mantido: "Jogo mantido.",
};

export async function cancelarJogo(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const resposta = dados.get("resposta");
  if (resposta !== "cancelar" && resposta !== "manter") return { erro: "Toque em cancelar ou manter." };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("v2_cancelar_jogo", {
    _match: idDoJogo(dados),
    _cancelar: resposta === "cancelar",
  });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath(`/app/jogos/${idDoJogo(dados)}`);
  return { ok: RESPOSTA_DO_CANCELAMENTO[String(data)] ?? "Pronto." };
}

export async function lancarPlacar(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const [casa, fora] = ["gols_casa", "gols_fora"].map((campo) => {
    const valor = String(dados.get(campo) ?? "").trim();
    return /^\d{1,2}$/.test(valor) ? Number(valor) : null;
  });
  if (casa === null || fora === null) return { erro: "Informe os gols dos dois times." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_lancar_placar", {
    _match: idDoJogo(dados),
    _gols_casa: casa,
    _gols_fora: fora,
  });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath(`/app/jogos/${idDoJogo(dados)}`);
  return { ok: "Placar enviado. O visitante tem 48 horas para confirmar." };
}

export async function confirmarPlacar(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const resposta = dados.get("resposta");
  if (resposta !== "confirmar" && resposta !== "contestar") return { erro: "Toque em confirmar ou contestar." };
  const confirmar = resposta === "confirmar";
  const motivo = String(dados.get("motivo") ?? "").trim();
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_confirmar_placar", {
    _match: idDoJogo(dados),
    _confirmar: confirmar,
    _motivo: motivo || null,
  });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath(`/app/jogos/${idDoJogo(dados)}`);
  return { ok: confirmar ? "Placar confirmado. O jogo já vale ponto." : "Placar contestado. A Liga vai analisar." };
}

export async function avaliarAdversario(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const nota = (campo: string) => Number(dados.get(campo));
  const notas = ["pontualidade", "fair_play", "campo", "respeito"].map(nota);
  if (notas.some((n) => !Number.isInteger(n) || n < 1 || n > 5)) return { erro: "Dê uma nota de 1 a 5 em cada item." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("v2_avaliar_adversario", {
    _match: idDoJogo(dados),
    _meu_time: String(dados.get("meu_time") ?? ""),
    _pontualidade: notas[0],
    _fair_play: notas[1],
    _campo: notas[2],
    _respeito: notas[3],
    _comentario: String(dados.get("comentario") ?? "").trim() || null,
  });
  if (error) return { erro: mensagemDeErro(error) };
  return { ok: "Avaliação registrada. Obrigado!" };
}
