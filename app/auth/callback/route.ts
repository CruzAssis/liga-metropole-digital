import { NextResponse } from "next/server";
import { criarClienteServidor } from "@/lib/supabase/server";

// Volta do login com Google: troca o código pela sessão e segue para a área certa.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const codigo = url.searchParams.get("code");
  const voltar = url.searchParams.get("voltar") ?? "/app";
  const destino = voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/app";

  if (codigo) {
    const supabase = await criarClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL(destino, url.origin));
  }
  return NextResponse.redirect(new URL("/entrar?erro=google", url.origin));
}
