import Link from "next/link";
import { dataJogo } from "@/lib/conta";

export type Aviso = {
  match_id: string;
  tipo: "proximo" | "resultado";
  quando: string | null;
  local: string | null;
  casa_nome: string;
  fora_nome: string;
  gols_casa: number | null;
  gols_fora: number | null;
  voto_aberto: boolean;
};

export function Avisos({ avisos }: { avisos: Aviso[] }) {
  if (avisos.length === 0) {
    return <p className="text-sm text-suave">Nenhum jogo nos próximos 7 dias nem resultado recente dos seus times.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {avisos.map((a) => (
        <li key={a.match_id} className="cartao flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-azul-claro">
              {a.tipo === "resultado" ? "Resultado" : "Próximo jogo"}
            </p>
            <p className="font-semibold">
              {a.casa_nome} {a.tipo === "resultado" ? `${a.gols_casa ?? 0} x ${a.gols_fora ?? 0}` : "x"} {a.fora_nome}
            </p>
            <p className="text-sm text-suave">
              {dataJogo(a.quando)}
              {a.local ? ` · ${a.local}` : ""}
            </p>
          </div>
          {a.voto_aberto && (
            <Link href={`/jogos/${a.match_id}/craque`} className="botao min-h-10 px-4 py-2 text-sm">
              Votar no craque
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
