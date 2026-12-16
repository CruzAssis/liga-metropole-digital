import type { Metadata } from "next";
import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { FormularioCadastro, FormularioLogin, FormularioRecuperar } from "@/components/EntrarFormularios";
import { tipoDaConta } from "@/lib/conta";

type Props = { searchParams: Promise<{ modo?: string; voltar?: string; tipo?: string; erro?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { modo } = await searchParams;
  if (modo === "cadastro") return { title: "Criar conta" };
  if (modo === "recuperar") return { title: "Recuperar senha" };
  return { title: "Entrar" };
}

function destinoSeguro(valor: string | undefined): string {
  return valor && valor.startsWith("/") && !valor.startsWith("//") ? valor : "/app";
}

export default async function PaginaEntrar({ searchParams }: Props) {
  const { modo, voltar, tipo, erro } = await searchParams;
  const cadastro = modo === "cadastro";
  const recuperar = modo === "recuperar";
  const destino = destinoSeguro(voltar);
  // Quem veio de "Inscrever meu time" é diretor, salvo escolha explícita na URL.
  const tipoInicial = tipoDaConta(tipo) ?? (destino.startsWith("/app/inscrever") ? "diretor" : "jogador");

  const parametros = new URLSearchParams();
  if (destino !== "/app") parametros.set("voltar", destino);
  if (tipoInicial !== "jogador") parametros.set("tipo", tipoInicial);
  const sufixo = parametros.toString() ? `?${parametros.toString()}` : "";
  const linkEntrar = `/entrar${sufixo}`;
  const linkCadastro = `/entrar?modo=cadastro${sufixo ? `&${parametros.toString()}` : ""}`;
  const linkRecuperar = `/entrar?modo=recuperar${sufixo ? `&${parametros.toString()}` : ""}`;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-12">
      <div>
        <h1 className="text-3xl font-bold">{cadastro ? "Criar conta" : recuperar ? "Recuperar senha" : "Entrar"}</h1>
        <p className="mt-2 text-suave">
          {cadastro
            ? destino.startsWith("/app/inscrever")
              ? "Crie a conta de diretor e você volta direto para a inscrição do time."
              : "Uma conta para diretores, jogadores e torcedores da Liga."
            : recuperar
              ? "Informe o e-mail da sua conta e enviamos um link para criar uma senha nova."
              : "Área de diretores, jogadores e torcedores da Liga Metrópole SP."}
        </p>
      </div>

      {erro === "google" && (
        <p role="alert" className="rounded-xl border border-erro/40 bg-erro/10 px-4 py-3 text-sm text-erro">
          Não deu para entrar com o Google. Tente de novo ou use e-mail e senha.
        </p>
      )}

      <div className="cartao flex flex-col gap-4">
        {recuperar ? (
          <FormularioRecuperar destino={destino} />
        ) : (
          <>
            <BotaoGoogle voltar={destino} />
            <p className="text-center text-xs uppercase tracking-widest text-suave">ou com e-mail</p>
            {cadastro ? (
              <FormularioCadastro destino={destino} tipoInicial={tipoInicial} />
            ) : (
              <FormularioLogin destino={destino} linkRecuperar={linkRecuperar} />
            )}
          </>
        )}
      </div>

      <p className="text-center text-sm text-suave">
        {cadastro || recuperar ? (
          <>
            Já tem conta?{" "}
            <Link href={linkEntrar} className="text-azul-claro hover:underline">
              Entrar
            </Link>
          </>
        ) : (
          <>
            Primeira vez?{" "}
            <Link href={linkCadastro} className="text-azul-claro hover:underline">
              Criar conta
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
