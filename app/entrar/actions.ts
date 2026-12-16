"use server";

import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { criarClienteServidor } from "@/lib/supabase/server";

function destinoSeguro(valor: FormDataEntryValue | null): string {
  const v = typeof valor === "string" ? valor : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/app";
}

export async function entrar(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: "E-mail ou senha incorretos." };
  redirect(destinoSeguro(dados.get("voltar")));
}

export async function criarConta(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const nome = String(dados.get("nome") ?? "").trim();
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  if (!nome || !email) return { erro: "Informe seu nome e e-mail." };
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { full_name: nome, profile_type: "director" } },
  });
  if (error) return { erro: "Não foi possível criar a conta. Esse e-mail pode já estar em uso." };
  if (!data.session) return { ok: "Conta criada. Confirme pelo link que enviamos para o seu e-mail e depois entre." };
  redirect("/app/inscrever");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/");
}
