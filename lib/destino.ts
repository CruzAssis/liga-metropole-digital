const BASE = "http://interno.invalid";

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
