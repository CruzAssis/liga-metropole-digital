import { falarComALiga, INSTAGRAM, telefoneLegivel, WHATSAPP_LIGA } from "@/lib/contato";

/** Fecho das páginas de Termos e Privacidade. */
export function DuvidasContato() {
  const estilo = "text-azul-claro hover:underline";
  return (
    <p className="text-sm text-suave">
      Dúvidas, correção ou exclusão dos seus dados: fale com a Liga pelo WhatsApp{" "}
      <a
        href={falarComALiga("Oi! Tenho uma dúvida sobre meus dados ou sobre os termos da Liga Metrópole: ")}
        target="_blank"
        rel="noreferrer"
        className={estilo}
      >
        {telefoneLegivel(WHATSAPP_LIGA)}
      </a>{" "}
      ou pelo Instagram{" "}
      <a href={INSTAGRAM} target="_blank" rel="noreferrer" className={estilo}>
        @ligametropole
      </a>
      . Atualizado em 21/12/2026.
    </p>
  );
}
