import { NextResponse } from "next/server";
import { destinoSeguro, falhaDoGoogle } from "@/lib/destino";
import { criarClienteServidor } from "@/lib/supabase/server";

// Volta do login com Google e dos links de e-mail (confirmação e senha nova):
// troca o código pela sessão e segue para a área certa.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const codigo = url.searchParams.get("code");
  const destino = destinoSeguro(url.searchParams.get("voltar"));

  if (codigo) {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL(destino, url.origin));
  }
  // O link de senha só abre no mesmo navegador em que foi pedido, e uma vez só.
  const erro = destino === "/entrar/redefinir" ? "/entrar?modo=recuperar&erro=link" : falhaDoGoogle(destino);
  return NextResponse.redirect(new URL(erro, url.origin));
}
