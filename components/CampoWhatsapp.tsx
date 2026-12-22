import type { ReactNode } from "react";
import { telefoneLegivel } from "@/lib/contato";

/** WhatsApp do diretor. O banco aceita com ou sem parênteses, traço, 55 e zero na frente. */
export function CampoWhatsapp({
  valor,
  obrigatorio = false,
  ajuda,
}: {
  valor: string | null;
  obrigatorio?: boolean;
  ajuda: ReactNode;
}) {
  return (
    <label className="rotulo">
      Seu WhatsApp{!obrigatorio && <span className="font-normal text-suave"> (opcional para jogador e torcedor)</span>}
      <input
        name="whatsapp"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        className="campo min-h-12"
        maxLength={25}
        required={obrigatorio}
        placeholder="(11) 98888-7777"
        defaultValue={telefoneLegivel(valor)}
      />
      <span className="ajuda block">{ajuda}</span>
    </label>
  );
}
