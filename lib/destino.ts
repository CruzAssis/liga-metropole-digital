const BASE = "http://interno.invalid";

/** O Google falhou ou a pessoa desistiu: volta para a entrada sem perder o convite ou a inscrição que a trouxe. */
export function falhaDoGoogle(destino: string): string {
  const parametros = new URLSearchParams({ erro: "google" });
  if (destino !== "/app") {
    parametros.set("modo", "cadastro");
    parametros.set("voltar", destino);
  }
  return `/entrar?${parametros}`;
}

/**
 * Para onde ir depois de entrar. Só aceita caminho deste site: "//outro.com", "/\outro.com" e
 * variações que o navegador leria como outro endereço viram o painel.
 */
export function destinoSeguro(valor: FormDataEntryValue | string | null | undefined): string {
  if (typeof valor !== "string" || !valor.startsWith("/")) return "/app";
  try {
    const url = new URL(valor, BASE);
    const caminho = url.pathname + url.search + url.hash;
    return url.origin === BASE && !caminho.startsWith("//") ? caminho : "/app";
  } catch {
    return "/app";
  }
}
