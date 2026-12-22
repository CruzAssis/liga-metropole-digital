import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { destinoSeguro } from "@/lib/destino";

// Quem chega por estes caminhos quase sempre ainda não tem conta: cai direto em "Criar conta".
const PRIMEIRO_ACESSO = ["/app/inscrever", "/app/jogador"];

// Renova a sessão do Supabase e protege a área logada (/app).
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname, search, searchParams } = request.nextUrl;

  if (!user && pathname.startsWith("/app")) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = "";
    if (PRIMEIRO_ACESSO.includes(pathname)) destino.searchParams.set("modo", "cadastro");
    // Guarda o endereço inteiro: o convite do elenco leva o código em ?codigo=.
    destino.searchParams.set("voltar", pathname + search);
    return redirecionar(destino, response);
  }

  // Já está logado: não faz sentido pedir a senha de novo.
  if (user && pathname === "/entrar") {
    return redirecionar(new URL(destinoSeguro(searchParams.get("voltar")), request.url), response);
  }
  return response;
}

/** Redireciona sem perder os cookies de sessão que acabaram de ser renovados. */
function redirecionar(destino: URL, de: NextResponse) {
  const resposta = NextResponse.redirect(destino);
  de.cookies.getAll().forEach((cookie) => resposta.cookies.set(cookie));
  return resposta;
}

export const config = {
  matcher: ["/app/:path*", "/entrar", "/jogos/:path*"],
};
