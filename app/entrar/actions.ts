"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { inicioDaConta, tipoDaConta } from "@/lib/conta";
import { criarClienteServidor } from "@/lib/supabase/server";

function destinoSeguro(valor: FormDataEntryValue | string | null): string {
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
  const tipo = tipoDaConta(String(dados.get("tipo") ?? ""));
  if (!nome || !email) return { erro: "Informe seu nome e e-mail." };
  if (!tipo) return { erro: "Escolha se você é diretor, jogador ou torcedor." };
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { full_name: nome, profile_type: tipo } },
  });
  if (error) return { erro: "Não foi possível criar a conta. Esse e-mail pode já estar em uso." };
  if (!data.session) return { ok: "Conta criada. Confirme pelo link que enviamos para o seu e-mail e depois entre." };
  redirect(tipo === "diretor" ? "/app/inscrever" : inicioDaConta(tipo));
}

export async function entrarComGoogle(dados: FormData) {
  const h = await headers();
  const origem = h.get("origin") ?? `https://${h.get("host")}`;
  const voltar = destinoSeguro(dados.get("voltar"));
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origem}/auth/callback?voltar=${encodeURIComponent(voltar)}` },
  });
  if (error || !data.url) redirect("/entrar?erro=google");
  redirect(data.url);
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/");
}
