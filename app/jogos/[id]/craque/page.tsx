import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseConfigurado } from "@/lib/env";
import { usuarioAtual } from "@/lib/supabase/server";
import { votar } from "./actions";

export const metadata: Metadata = { title: "Craque do jogo" };
export const dynamic = "force-dynamic";

type Opcao = { athlete_id: string; nome: string; apelido: string | null; time_nome: string; votos: number; meu_voto: boolean; aberto: boolean };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; ok?: string }> };

export default async function Craque({ params, searchParams }: Props) {
  const { id } = await params;
  const { erro, ok } = await searchParams;
  if (!supabaseConfigurado() || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await usuarioAtual();
  const { data } = await supabase.rpc("v2_craque_opcoes", { _match: id });
  const opcoes = (data ?? []) as Opcao[];
  const aberto = opcoes[0]?.aberto ?? false;
  const total = opcoes.reduce((s, o) => s + o.votos, 0);
  const times = [...new Set(opcoes.map((o) => o.time_nome))];

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">
          Craque do <span className="text-azul">jogo</span>
        </h1>
        <p className="mt-2 text-suave">
          {times.join(" x ") || "Jogo"} · {aberto ? "votação aberta por 48 horas depois do placar" : "votação encerrada"} ·{" "}
          {total} {total === 1 ? "voto" : "votos"}
        </p>
      </div>
      {erro && <p role="alert" className="rounded-xl border border-erro/40 bg-erro/10 px-4 py-3 text-sm text-erro">{erro}</p>}
      {ok && <p role="status" className="rounded-xl border border-verde/40 bg-verde/10 px-4 py-3 text-sm text-verde">Voto registrado. Dá para trocar enquanto a votação estiver aberta.</p>}
      {!user && aberto && (
        <p className="text-sm text-suave">
          <Link href={`/entrar?voltar=/jogos/${id}/craque`} className="text-azul-claro hover:underline">Entre</Link> para votar. Um voto por conta.
        </p>
      )}
      {opcoes.length === 0 ? (
        <p className="cartao text-suave">Os elencos desse jogo ainda não estão cadastrados.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {opcoes.map((o) => (
            <li key={o.athlete_id} className="cartao flex items-center justify-between gap-3 p-4">
              <span>
                <span className="font-semibold">{o.apelido || o.nome}</span>
                <span className="block text-sm text-suave">{o.time_nome}</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-lg font-bold">{o.votos}</span>
                {aberto && user && (
                  <form action={votar}>
                    <input type="hidden" name="jogo" value={id} />
                    <input type="hidden" name="atleta" value={o.athlete_id} />
                    <button className={o.meu_voto ? "botao min-h-9 px-3 py-1 text-sm" : "botao-secundario min-h-9 px-3 py-1 text-sm"}>
                      {o.meu_voto ? "Meu voto" : "Votar"}
                    </button>
                  </form>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
