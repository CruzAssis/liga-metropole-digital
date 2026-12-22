import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BotaoGoogle } from "@/components/BotaoGoogle";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { FormularioCadastro, FormularioLogin, FormularioRecuperar } from "@/components/EntrarFormularios";
import { tipoDaConta } from "@/lib/conta";
import { falarComALiga } from "@/lib/contato";
import { destinoSeguro } from "@/lib/destino";
import { navegadorDeAplicativo } from "@/lib/navegador";
import { googleLigado } from "@/lib/provedores";

type Props = { searchParams: Promise<{ modo?: string; voltar?: string; tipo?: string; erro?: string }> };

const CONVITE_DO_ELENCO = "/app/jogador?codigo=";
const INSCRICAO = "/app/inscrever";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { modo, voltar } = await searchParams;
  if (modo === "recuperar") return { title: "Recuperar senha" };
  // O convite do elenco e o link de inscrição caem aqui para quem não tem conta: é este título que
  // aparece na prévia do WhatsApp quando alguém manda um deles.
  const destino = destinoSeguro(voltar);
  if (destino.startsWith(CONVITE_DO_ELENCO)) {
    return {
      title: "Entre no elenco do seu time",
      description: "Crie sua conta de jogador, entre no elenco e confirme presença nos jogos pelo celular.",
    };
  }
  if (destino.startsWith(INSCRICAO)) {
    return {
      title: "Inscreva seu time",
      description:
        "Para time de campo da Zona Norte. R$ 99 por mês, o time todo, e sem inscrição para quem entra até 28/02/2027.",
    };
  }
  return { title: modo === "cadastro" ? "Criar conta" : "Entrar" };
}

const AVISOS: Record<string, string> = {
  google: "Não deu para entrar com o Google. Tente de novo ou use e-mail e senha.",
  link: "Esse link expirou, já foi usado ou foi aberto em outro navegador. Peça um novo e abra no mesmo celular em que pediu.",
};

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";

export default async function PaginaEntrar({ searchParams }: Props) {
  const { modo, voltar, tipo, erro } = await searchParams;
  const cadastro = modo === "cadastro";
  const recuperar = modo === "recuperar";
  const destino = destinoSeguro(voltar);
  // Quem veio de "Inscrever meu time" é diretor, salvo escolha explícita na URL.
  const veioInscrever = destino.startsWith(INSCRICAO);
  const veioDoElenco = destino.startsWith(CONVITE_DO_ELENCO);
  const tipoInicial = tipoDaConta(tipo) ?? (veioInscrever ? "diretor" : "jogador");
  const google = !recuperar && (await googleLigado());
  const embutido = google && navegadorDeAplicativo((await headers()).get("user-agent"));
  const aviso = erro ? AVISOS[erro] : undefined;

  const parametros = new URLSearchParams();
  if (destino !== "/app") parametros.set("voltar", destino);
  if (tipoInicial !== "jogador") parametros.set("tipo", tipoInicial);
  const sufixo = parametros.toString() ? `?${parametros.toString()}` : "";
  const linkEntrar = `/entrar${sufixo}`;
  const linkCadastro = `/entrar?modo=cadastro${sufixo ? `&${parametros.toString()}` : ""}`;
  const linkRecuperar = `/entrar?modo=recuperar${sufixo ? `&${parametros.toString()}` : ""}`;

  const aba = (ativa: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-lg px-4 text-sm font-semibold transition ${FOCO} ${
      ativa ? "bg-azul text-white" : "text-suave hover:text-texto"
    }`;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-5 py-8 sm:py-12">
      <div className="flex flex-col items-center text-center">
        <p className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-xl bg-azul font-display text-xl font-bold tracking-wide text-white"
          >
            LM
          </span>
          <span className="font-display text-2xl font-bold tracking-wide uppercase">Liga Metrópole SP</span>
        </p>
        <h1 className="mt-5 text-4xl font-bold sm:text-5xl">
          {cadastro ? "Criar conta" : recuperar ? "Recuperar senha" : "Entrar na Liga"}
        </h1>
        <p className="mt-2 max-w-sm leading-relaxed text-suave">
          {cadastro
            ? veioInscrever
              ? "Crie a conta de diretor e você já volta para a inscrição do seu time."
              : veioDoElenco
                ? "Crie a conta de jogador e você já volta para entrar no elenco do seu time."
                : "Diretor inscreve o time, jogador entra no elenco e torcedor acompanha os jogos. Uma conta só para tudo isso."
            : recuperar
              ? "Digite o e-mail da sua conta. A gente envia um link para você criar uma senha nova."
              : veioInscrever
                ? "Entre com sua conta de diretor e você volta direto para a inscrição do time."
                : veioDoElenco
                  ? "Entre com sua conta e você volta direto para o elenco do seu time."
                  : "Diretor, jogador ou torcedor: entre para acompanhar seu time na Liga."}
        </p>
      </div>

      {aviso && (
        <p
          role="alert"
          className="rounded-xl border border-erro/40 border-l-4 border-l-erro bg-erro/10 px-4 py-3.5 text-sm leading-relaxed font-medium text-erro"
        >
          {aviso}
        </p>
      )}

      <div className="cartao flex flex-col gap-5 border-t-4 border-t-azul sm:p-7">
        {recuperar ? (
          <>
            <FormularioRecuperar destino={destino} />
            <BotaoWhatsapp
              href={falarComALiga(
                "Oi! Esqueci minha senha da Liga Metrópole e o link não chegou. Meu e-mail da conta é: ",
              )}
              className="sm:w-full"
            >
              O link não chegou? Chame a Liga
            </BotaoWhatsapp>
            <p className="text-center text-sm text-suave">
              Lembrou a senha?{" "}
              <Link
                href={linkEntrar}
                className={`inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-azul-claro underline-offset-4 hover:underline ${FOCO}`}
              >
                Voltar para entrar
              </Link>
            </p>
          </>
        ) : (
          <>
            <nav
              aria-label="Entrar ou criar conta"
              className="flex gap-1 rounded-xl border border-linha bg-painel-2 p-1"
            >
              <Link href={linkEntrar} aria-current={!cadastro ? "page" : undefined} className={aba(!cadastro)}>
                Entrar
              </Link>
              <Link href={linkCadastro} aria-current={cadastro ? "page" : undefined} className={aba(cadastro)}>
                Criar conta
              </Link>
            </nav>
            {embutido && (
              <p className="rounded-xl border border-linha bg-painel-2 px-4 py-3 text-sm leading-relaxed text-suave">
                Quer usar sua conta do Google? Abra esta página no navegador do celular: toque nos três pontinhos e em
                abrir no navegador. Aqui dentro, use e-mail e senha.
              </p>
            )}
            {google && !embutido && (
              <>
                <BotaoGoogle voltar={destino} cadastro={cadastro} />
                <p className="flex items-center gap-3 text-xs tracking-widest text-suave uppercase">
                  <span className="h-px flex-1 bg-linha" />
                  ou com e-mail
                  <span className="h-px flex-1 bg-linha" />
                </p>
              </>
            )}
            {cadastro ? (
              <FormularioCadastro
                destino={destino}
                tipoInicial={tipoInicial}
                tipoFixo={(veioDoElenco && tipoInicial === "jogador") || (veioInscrever && tipoInicial === "diretor")}
              />
            ) : (
              <FormularioLogin destino={destino} linkRecuperar={linkRecuperar} />
            )}
          </>
        )}
      </div>

      {!recuperar && (
        <p className="text-center text-sm text-suave">
          {cadastro ? (
            <>
              Já tem conta?{" "}
              <Link
                href={linkEntrar}
                className={`inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-azul-claro underline-offset-4 hover:underline ${FOCO}`}
              >
                Entrar
              </Link>
            </>
          ) : (
            <>
              Primeira vez na Liga?{" "}
              <Link
                href={linkCadastro}
                className={`inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-azul-claro underline-offset-4 hover:underline ${FOCO}`}
              >
                Criar conta
              </Link>
            </>
          )}
        </p>
      )}
    </div>
  );
}
