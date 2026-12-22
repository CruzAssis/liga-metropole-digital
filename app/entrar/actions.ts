"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/components/Formulario";
import { inicioDaConta, tipoDaConta } from "@/lib/conta";
import { destinoSeguro, falhaDoGoogle } from "@/lib/destino";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function entrar(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  if (!email || !senha) return { erro: "Informe e-mail e senha." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) {
    if (error.status === 429) return { erro: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
    return { erro: "E-mail ou senha incorretos." };
  }
  redirect(destinoSeguro(dados.get("voltar")));
}

export async function criarConta(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const nome = String(dados.get("nome") ?? "").trim();
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");
  const tipo = tipoDaConta(String(dados.get("tipo") ?? ""));
  if (!nome || !email) return { erro: "Informe seu nome e e-mail." };
  if (!tipo) return { erro: "Escolha se você é diretor, jogador ou torcedor." };
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (confirmacao !== senha) return { erro: "As senhas não conferem. Digite a mesma senha nos dois campos." };
  if (!dados.get("termos")) {
    return { erro: "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade." };
  }

  const destino = destinoSeguro(dados.get("voltar"));
  const h = await headers();
  const origem = h.get("origin") ?? `https://${h.get("host")}`;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: {
      data: { full_name: nome, profile_type: tipo },
      emailRedirectTo: `${origem}/auth/callback?voltar=${encodeURIComponent(destino)}`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { erro: "Esse e-mail já tem conta na Liga. Toque em “Entrar” e use a sua senha." };
    }
    if (error.code === "weak_password")
      return { erro: "Senha fraca. Misture letras e números, com 8 caracteres ou mais." };
    if (error.status === 429) return { erro: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo." };
    return { erro: "Não foi possível criar a conta agora. Confira o e-mail e tente de novo." };
  }
  if (!data.session) return { ok: "Conta criada. Confirme pelo link que enviamos para o seu e-mail e depois entre." };
  redirect(destino !== "/app" ? destino : tipo === "diretor" ? "/app/inscrever" : inicioDaConta(tipo));
}

export async function recuperarSenha(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const email = String(dados.get("email") ?? "").trim();
  if (!email) return { erro: "Informe o e-mail da sua conta." };

  const h = await headers();
  const origem = h.get("origin") ?? `https://${h.get("host")}`;
  const supabase = await criarClienteServidor();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origem}/auth/callback?voltar=${encodeURIComponent("/entrar/redefinir")}`,
  });
  // Resposta igual exista ou não a conta, para não revelar e-mails cadastrados.
  return {
    ok: "Se esse e-mail tiver conta na Liga, o link para criar uma senha nova está a caminho. Olhe também o spam. Se não chegar em 10 minutos, chame a Liga no WhatsApp, no botão abaixo.",
  };
}

export async function redefinirSenha(_: EstadoForm, dados: FormData): Promise<EstadoForm> {
  const senha = String(dados.get("senha") ?? "");
  const confirmacao = String(dados.get("confirmacao") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (confirmacao !== senha) return { erro: "As senhas não conferem. Digite a mesma senha nos dois campos." };

  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "O link expirou ou já foi usado. Peça um novo link em “Esqueci minha senha”." };
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) return { erro: "Não deu para salvar a nova senha. Peça um novo link e tente de novo." };
  redirect("/app");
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
  if (error || !data.url) redirect(falhaDoGoogle(voltar));
  redirect(data.url);
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/");
}
