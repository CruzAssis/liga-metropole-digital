import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { criarConta, entrar } from "./actions";

export const metadata: Metadata = { title: "Entrar" };

type Props = { searchParams: Promise<{ modo?: string; voltar?: string }> };

export default async function PaginaEntrar({ searchParams }: Props) {
  const { modo, voltar } = await searchParams;
  const cadastro = modo === "cadastro";

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <div>
        <h1 className="text-3xl font-bold">{cadastro ? "Criar conta do diretor" : "Entrar"}</h1>
        <p className="mt-2 text-suave">
          {cadastro
            ? "Quem cria a conta é o diretor do time. Depois você inscreve o time na Liga."
            : "Área dos diretores de time da Liga Metrópole SP."}
        </p>
      </div>

      <div className="cartao">
        {cadastro ? (
          <Formulario acao={criarConta}>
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
            <input type="hidden" name="voltar" value={voltar ?? "/app"} />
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
              Criar conta do diretor
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
