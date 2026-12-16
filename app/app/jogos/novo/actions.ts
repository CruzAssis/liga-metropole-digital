"use server";

import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { criarClienteServidor } from "@/lib/supabase/server";
import { mensagemDeErro } from "@/lib/tipos";

export async function proporJogo(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const meuTime = String(dados.get("meu_time") ?? "");
  const adversario = String(dados.get("adversario") ?? "");
  const mando = String(dados.get("mando") ?? "");
  const quando = String(dados.get("quando") ?? "");
  const local = String(dados.get("local") ?? "").trim();
  const origem = String(dados.get("origem") ?? "registrado");

  if (!adversario) return { erro: "Escolha o adversário." };
  if (mando !== "casa" && mando !== "fora") return { erro: "Diga se o jogo é no seu campo ou no do adversário." };
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(quando)) return { erro: "Informe dia e horário do jogo." };

  // O horário digitado é de São Paulo (UTC-3, sem horário de verão).
  const quandoIso = new Date(`${quando}:00-03:00`).toISOString();

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("v2_propor_jogo", {
    _meu_time: meuTime,
    _adversario: adversario,
    _sou_mandante: mando === "casa",
    _quando: quandoIso,
    _local: local || null,
    _origem: origem === "desafio" ? "desafio" : "registrado",
  });
  if (error) return { erro: mensagemDeErro(error) };
  redirect(`/app/jogos/${data}`);
}
