// Contatos oficiais da Liga. Trocou de número? Mude só aqui, ou crie
// NEXT_PUBLIC_WHATSAPP_LIGA na Vercel (só dígitos, com 55 e DDD).

export const WHATSAPP_LIGA = (process.env.NEXT_PUBLIC_WHATSAPP_LIGA || "5511954365533").replace(/\D/g, "");
export const INSTAGRAM = "https://www.instagram.com/ligametropole";
/** Direct do Instagram: lista de interesse dos setores que ainda não abriram. */
export const LISTA_DE_INTERESSE = "https://ig.me/m/ligametropole";
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://liga-metropole-digital.vercel.app").replace(
  /\/$/,
  "",
);

/** Abre o WhatsApp com o texto pronto. Sem número, a pessoa escolhe a conversa. */
export function linkWhatsapp(texto: string, numero?: string | null): string {
  const digitos = (numero ?? "").replace(/\D/g, "");
  const destino = /^\d{10,11}$/.test(digitos) ? `55${digitos}` : digitos;
  return `https://wa.me/${destino}?text=${encodeURIComponent(texto)}`;
}

export function falarComALiga(texto: string): string {
  return linkWhatsapp(texto, WHATSAPP_LIGA);
}

/** 5511954365533 → (11) 95436-5533 */
export function telefoneLegivel(numero: string | null | undefined): string {
  const d = (numero ?? "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (d.length < 10) return numero ?? "";
  return `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`;
}
