"use client";

import Link from "next/link";
import { useActionState, useId, useState, type FormEvent } from "react";
import { criarConta, entrar, recuperarSenha, redefinirSenha } from "@/app/entrar/actions";
import { BotaoEnviar, type EstadoForm } from "@/components/Formulario";
import { DESCRICAO_DA_CONTA, NOME_DA_CONTA, type TipoConta } from "@/lib/conta";

const TIPOS: TipoConta[] = ["diretor", "jogador", "torcedor"];
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";

function Mensagens({ estado }: { estado: EstadoForm }) {
  return (
    <>
      {estado?.erro && (
        <p
          role="alert"
          className="rounded-xl border border-erro/40 border-l-4 border-l-erro bg-erro/10 px-4 py-3.5 text-sm leading-relaxed font-medium text-erro"
        >
          {estado.erro}
        </p>
      )}
      {estado?.ok && (
        <p
          role="status"
          className="rounded-xl border border-verde/40 border-l-4 border-l-verde bg-verde/10 px-4 py-3.5 text-sm leading-relaxed font-medium text-verde"
        >
          {estado.ok}
        </p>
      )}
    </>
  );
}

function ErroCampo({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <span id={id} role="alert" className="mt-1.5 block text-sm leading-snug font-medium text-erro">
      {texto}
    </span>
  );
}

export function CampoSenha({
  nome,
  rotulo,
  autoComplete,
  ajuda,
  erro,
  onChange,
}: {
  nome: string;
  rotulo: string;
  autoComplete: string;
  ajuda?: string;
  erro?: string;
  onChange?: () => void;
}) {
  const [mostrar, setMostrar] = useState(false);
  const id = useId();
  const idErro = `${id}-erro`;
  const idAjuda = `${id}-ajuda`;
  return (
    <div className="rotulo">
      <label htmlFor={id}>{rotulo}</label>
      <span className="relative block">
        <input
          id={id}
          name={nome}
          type={mostrar ? "text" : "password"}
          className={`campo min-h-12 pr-24 ${FOCO}`}
          autoComplete={autoComplete}
          aria-invalid={erro ? true : undefined}
          aria-describedby={[erro ? idErro : null, ajuda ? idAjuda : null].filter(Boolean).join(" ") || undefined}
          onChange={onChange}
        />
        <button
          type="button"
          onClick={() => setMostrar((v) => !v)}
          aria-pressed={mostrar}
          aria-label={mostrar ? "Ocultar senha" : "Mostrar senha"}
          className={`absolute inset-y-0 right-1 mt-1 flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-sm font-semibold text-azul-claro underline-offset-4 hover:underline ${FOCO}`}
        >
          {mostrar ? "Ocultar" : "Mostrar"}
        </button>
      </span>
      {ajuda && (
        <span id={idAjuda} className="ajuda block">
          {ajuda}
        </span>
      )}
      <ErroCampo id={idErro} texto={erro} />
    </div>
  );
}

function CampoTexto({
  nome,
  rotulo,
  tipo = "text",
  autoComplete,
  ajuda,
  exemplo,
  erro,
  onChange,
}: {
  nome: string;
  rotulo: string;
  tipo?: string;
  autoComplete?: string;
  ajuda?: string;
  exemplo?: string;
  erro?: string;
  onChange?: () => void;
}) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idAjuda = `${id}-ajuda`;
  const email = tipo === "email";
  return (
    <div className="rotulo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        name={nome}
        type={tipo}
        className={`campo min-h-12 ${FOCO}`}
        autoComplete={autoComplete}
        autoCapitalize={email ? "none" : undefined}
        spellCheck={email ? false : undefined}
        placeholder={exemplo}
        aria-invalid={erro ? true : undefined}
        aria-describedby={[erro ? idErro : null, ajuda ? idAjuda : null].filter(Boolean).join(" ") || undefined}
        onChange={onChange}
      />
      {ajuda && (
        <span id={idAjuda} className="ajuda block">
          {ajuda}
        </span>
      )}
      <ErroCampo id={idErro} texto={erro} />
    </div>
  );
}

type Erros = Record<string, string>;

function validarEmail(dados: FormData, erros: Erros) {
  const email = String(dados.get("email") ?? "").trim();
  if (!email) erros.email = "Digite seu e-mail.";
  else if (!EMAIL_OK.test(email)) erros.email = "Esse e-mail parece incompleto. Confira e tente de novo.";
}

export function FormularioLogin({ destino, linkRecuperar }: { destino: string; linkRecuperar: string }) {
  const [estado, enviar] = useActionState(entrar, undefined);
  const [erros, setErros] = useState<Erros>({});

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    const dados = new FormData(evento.currentTarget);
    const novos: Erros = {};
    validarEmail(dados, novos);
    if (!String(dados.get("senha") ?? "")) novos.senha = "Digite sua senha.";
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="voltar" value={destino} />
      <CampoTexto
        nome="email"
        rotulo="E-mail"
        tipo="email"
        autoComplete="email"
        exemplo="voce@exemplo.com"
        erro={erros.email}
        onChange={() => setErros((e) => ({ ...e, email: "" }))}
      />
      <CampoSenha nome="senha" rotulo="Senha" autoComplete="current-password" erro={erros.senha} onChange={() => setErros((e) => ({ ...e, senha: "" }))} />
      <p className="-mt-1 flex justify-end">
        <Link
          href={linkRecuperar}
          className={`inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-medium text-azul-claro underline-offset-4 hover:underline ${FOCO}`}
        >
          Esqueci minha senha
        </Link>
      </p>
      <BotaoEnviar>Entrar na Liga</BotaoEnviar>
      <Mensagens estado={estado} />
    </form>
  );
}

export function FormularioCadastro({ destino, tipoInicial }: { destino: string; tipoInicial: TipoConta }) {
  const [estado, enviar] = useActionState(criarConta, undefined);
  const [erros, setErros] = useState<Erros>({});

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    const dados = new FormData(evento.currentTarget);
    const novos: Erros = {};
    if (!String(dados.get("nome") ?? "").trim()) novos.nome = "Digite seu nome.";
    validarEmail(dados, novos);
    const senha = String(dados.get("senha") ?? "");
    if (senha.length < 8) novos.senha = "A senha precisa ter 8 caracteres ou mais.";
    if (String(dados.get("confirmacao") ?? "") !== senha) novos.confirmacao = "As senhas não conferem. Digite a mesma senha nos dois campos.";
    if (!dados.get("termos")) novos.termos = "Falta aceitar os Termos de Uso e a Política de Privacidade para criar a conta.";
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  const limpar = (campo: string) => () => setErros((e) => ({ ...e, [campo]: "" }));

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="voltar" value={destino} />
      <fieldset className="flex flex-col gap-2.5">
        <legend className="rotulo text-base">Você é</legend>
        <p className="ajuda">Escolha o perfil que combina com você. A conta muda conforme o perfil.</p>
        {TIPOS.map((t) => (
          <label
            key={t}
            className="flex min-h-[4.5rem] cursor-pointer items-center gap-3.5 rounded-2xl border border-linha bg-painel-2 px-4 py-3.5 transition has-[:checked]:border-azul has-[:checked]:bg-azul/10 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-azul-claro"
          >
            <input type="radio" name="tipo" value={t} defaultChecked={t === tipoInicial} className="size-5 shrink-0 accent-azul" />
            <span>
              <span className="block text-base font-semibold">{NOME_DA_CONTA[t]}</span>
              <span className="mt-0.5 block text-sm leading-snug text-suave">{DESCRICAO_DA_CONTA[t]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <CampoTexto
        nome="nome"
        rotulo="Seu nome"
        autoComplete="name"
        exemplo="Ex.: Carlos Silva"
        erro={erros.nome}
        onChange={limpar("nome")}
      />
      <CampoTexto
        nome="email"
        rotulo="E-mail"
        tipo="email"
        autoComplete="email"
        exemplo="voce@exemplo.com"
        ajuda="É com esse e-mail que você entra e recupera a senha."
        erro={erros.email}
        onChange={limpar("email")}
      />
      <CampoSenha
        nome="senha"
        rotulo="Senha"
        autoComplete="new-password"
        ajuda="Pelo menos 8 caracteres."
        erro={erros.senha}
        onChange={limpar("senha")}
      />
      <CampoSenha nome="confirmacao" rotulo="Confirme a senha" autoComplete="new-password" erro={erros.confirmacao} onChange={limpar("confirmacao")} />
      <div className="rounded-2xl border border-linha bg-painel-2 px-4 py-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm leading-relaxed text-suave">
          <input
            type="checkbox"
            name="termos"
            value="aceito"
            className="size-5 shrink-0 accent-azul"
            aria-invalid={erros.termos ? true : undefined}
            aria-describedby={erros.termos ? "termos-erro" : undefined}
            onChange={limpar("termos")}
          />
          <span>
            Li e aceito os{" "}
            <Link href="/termos" target="_blank" className={`rounded font-semibold text-azul-claro underline underline-offset-4 ${FOCO}`}>
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" target="_blank" className={`rounded font-semibold text-azul-claro underline underline-offset-4 ${FOCO}`}>
              Política de Privacidade
            </Link>
            .
          </span>
        </label>
        <ErroCampo id="termos-erro" texto={erros.termos} />
      </div>
      <BotaoEnviar>Criar minha conta</BotaoEnviar>
      <Mensagens estado={estado} />
    </form>
  );
}

export function FormularioRecuperar({ destino }: { destino: string }) {
  const [estado, enviar] = useActionState(recuperarSenha, undefined);
  const [erros, setErros] = useState<Erros>({});

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    const dados = new FormData(evento.currentTarget);
    const novos: Erros = {};
    validarEmail(dados, novos);
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="voltar" value={destino} />
      <CampoTexto
        nome="email"
        rotulo="E-mail da sua conta"
        tipo="email"
        autoComplete="email"
        exemplo="voce@exemplo.com"
        ajuda="O link para criar uma senha nova chega nesse e-mail. Confira também a caixa de spam."
        erro={erros.email}
        onChange={() => setErros((e) => ({ ...e, email: "" }))}
      />
      <BotaoEnviar>Enviar link de recuperação</BotaoEnviar>
      <Mensagens estado={estado} />
    </form>
  );
}

export function FormularioRedefinir() {
  const [estado, enviar] = useActionState(redefinirSenha, undefined);
  const [erros, setErros] = useState<Erros>({});

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    const dados = new FormData(evento.currentTarget);
    const novos: Erros = {};
    const senha = String(dados.get("senha") ?? "");
    if (senha.length < 8) novos.senha = "A senha precisa ter 8 caracteres ou mais.";
    if (String(dados.get("confirmacao") ?? "") !== senha) novos.confirmacao = "As senhas não conferem. Digite a mesma senha nos dois campos.";
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  const limpar = (campo: string) => () => setErros((e) => ({ ...e, [campo]: "" }));

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <CampoSenha
        nome="senha"
        rotulo="Nova senha"
        autoComplete="new-password"
        ajuda="Pelo menos 8 caracteres. Use uma senha que você não usa em outro lugar."
        erro={erros.senha}
        onChange={limpar("senha")}
      />
      <CampoSenha nome="confirmacao" rotulo="Confirme a nova senha" autoComplete="new-password" erro={erros.confirmacao} onChange={limpar("confirmacao")} />
      <BotaoEnviar>Salvar nova senha</BotaoEnviar>
      <Mensagens estado={estado} />
    </form>
  );
}
