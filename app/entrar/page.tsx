import type { Metadata } from "next";
import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { DESCRICAO_DA_CONTA, NOME_DA_CONTA, tipoDaConta, type TipoConta } from "@/lib/conta";
import { criarConta, entrar } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

type Props = { searchParams: Promise<{ modo?: string; voltar?: string; tipo?: string; erro?: string }> };

const TIPOS: TipoConta[] = ["jogador", "torcedor", "diretor"];

export default async function PaginaEntrar({ searchParams }: Props) {
  const { modo, voltar, tipo, erro } = await searchParams;
  const cadastro = modo === "cadastro";
  const tipoInicial = tipoDaConta(tipo) ?? "jogador";
  const destino = voltar ?? "/app";

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <div>
        <h1 className="text-3xl font-bold">{cadastro ? "Criar conta" : "Entrar"}</h1>
        <p className="mt-2 text-suave">
          {cadastro
            ? "Uma conta para diretores, jogadores e torcedores da Liga."
            : "Área de diretores, jogadores e torcedores da Liga Metrópole SP."}
        </p>
      </div>

      {erro === "google" && (
        <p role="alert" className="rounded-xl border border-erro/40 bg-erro/10 px-4 py-3 text-sm text-erro">
          Não deu para entrar com o Google. Tente de novo ou use e-mail e senha.
        </p>
      )}

      <div className="cartao flex flex-col gap-4">
        <BotaoGoogle voltar={destino} />
        <p className="text-center text-xs uppercase tracking-widest text-suave">ou com e-mail</p>
        {cadastro ? (
          <Formulario acao={criarConta}>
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
                    defaultChecked={t === tipoInicial}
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
            <label className="rotulo">
              Seu nome
              <input name="nome" className="campo" autoComplete="name" required />
            </label>
            <label className="rotulo">
              E-mail
              <input name="email" type="email" className="campo" autoComplete="email" required />
            </label>
            <label className="rotulo">
              Senha
              <input name="senha" type="password" className="campo" autoComplete="new-password" minLength={8} required />
              <span className="ajuda">Pelo menos 8 caracteres.</span>
            </label>
            <BotaoEnviar>Criar conta</BotaoEnviar>
          </Formulario>
        ) : (
          <Formulario acao={entrar}>
            <input type="hidden" name="voltar" value={destino} />
            <label className="rotulo">
              E-mail
              <input name="email" type="email" className="campo" autoComplete="email" required />
            </label>
            <label className="rotulo">
              Senha
              <input name="senha" type="password" className="campo" autoComplete="current-password" required />
            </label>
            <BotaoEnviar>Entrar</BotaoEnviar>
          </Formulario>
        )}
      </div>

      <p className="text-center text-sm text-suave">
        {cadastro ? (
          <>
            Já tem conta?{" "}
            <Link href="/entrar" className="text-azul-claro hover:underline">
              Entrar
            </Link>
          </>
        ) : (
          <>
            Primeira vez?{" "}
            <Link href="/entrar?modo=cadastro" className="text-azul-claro hover:underline">
              Criar conta
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
