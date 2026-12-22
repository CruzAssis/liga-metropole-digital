import type { Metadata } from "next";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { DESCRICAO_DA_CONTA, minhaConta, NOME_DA_CONTA, type TipoConta } from "@/lib/conta";
import { usuarioAtual } from "@/lib/supabase/server";
import { definirConta } from "./actions";

export const metadata: Metadata = { title: "Minha conta" };

const TIPOS: TipoConta[] = ["jogador", "torcedor", "diretor"];

export default async function Conta() {
  const { supabase, user } = await usuarioAtual();
  const conta = await minhaConta(supabase);
  const nomeGoogle = (user?.user_metadata?.full_name as string | undefined) ?? "";

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">{conta.tipo ? "Minha conta" : "Como você vai usar a Liga?"}</h1>
        <p className="mt-2 text-suave">
          {conta.email}. Dá para trocar depois: um jogador também pode seguir times, e um diretor pode jogar.
        </p>
      </div>
      <Formulario acao={definirConta} className="cartao flex flex-col gap-4">
        <label className="rotulo">
          Seu nome
          <input name="nome" className="campo" defaultValue={conta.nome || nomeGoogle} maxLength={80} required />
        </label>
        <CampoWhatsapp
          valor={conta.whatsapp}
          ajuda="Quem dirige time precisa deixar. Só a Liga e o diretor de um time com jogo marcado com o seu veem o número."
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo">Você é</legend>
          {TIPOS.map((t) => (
            <label
              key={t}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro"
            >
              <input
                type="radio"
                name="tipo"
                value={t}
                defaultChecked={t === (conta.tipo ?? "jogador")}
                required
                className="mt-1 size-4 accent-azul"
              />
              <span>
                <span className="font-semibold">{NOME_DA_CONTA[t]}</span>
                <span className="block text-sm text-suave">{DESCRICAO_DA_CONTA[t]}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <BotaoEnviar>Salvar</BotaoEnviar>
      </Formulario>
    </div>
  );
}
