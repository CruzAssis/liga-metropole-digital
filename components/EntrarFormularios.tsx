"use client";

import Link from "next/link";
import { useActionState, useId, useState, type FormEvent } from "react";
import { criarConta, entrar, recuperarSenha, redefinirSenha } from "@/app/entrar/actions";
import { BotaoEnviar, type EstadoForm } from "@/components/Formulario";
import { DESCRICAO_DA_CONTA, NOME_DA_CONTA, type TipoConta } from "@/lib/conta";

const TIPOS: TipoConta[] = ["jogador", "torcedor", "diretor"];
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Mensagens({ estado }: { estado: EstadoForm }) {
  return (
    <>
      {estado?.erro && (
        <p role="alert" className="rounded-xl border border-erro/40 bg-erro/10 px-4 py-3 text-sm text-erro">
          {estado.erro}
        </p>
      )}
      {estado?.ok && (
        <p role="status" className="rounded-xl border border-verde/40 bg-verde/10 px-4 py-3 text-sm text-verde">
          {estado.ok}
        </p>
      )}
    </>
  );
}

function ErroCampo({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <span id={id} role="alert" className="mt-1 block text-sm text-erro">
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
          className="campo pr-24"
          autoComplete={autoComplete}
          aria-invalid={erro ? true : undefined}
          aria-describedby={[erro ? idErro : null, ajuda ? idAjuda : null].filter(Boolean).join(" ") || undefined}
          onChange={onChange}
        />
        <button
          type="button"
          onClick={() => setMostrar((v) => !v)}
          aria-pressed={mostrar}
          className="absolute inset-y-0 right-2 mt-1 px-2 text-sm font-semibold text-azul-claro hover:underline"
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
  erro,
  onChange,
}: {
  nome: string;
  rotulo: string;
  tipo?: string;
  autoComplete?: string;
  erro?: string;
  onChange?: () => void;
}) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className="rotulo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        name={nome}
        type={tipo}
        className="campo"
        autoComplete={autoComplete}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        onChange={onChange}
      />
      <ErroCampo id={idErro} texto={erro} />
    </div>
  );
}

type Erros = Record<string, string>;

function validarEmail(dados: FormData, erros: Erros) {
  const email = String(dados.get("email") ?? "").trim();
  if (!email) erros.email = "Informe seu e-mail.";
  else if (!EMAIL_OK.test(email)) erros.email = "Confira o e-mail: parece faltar alguma coisa.";
}

export function FormularioLogin({ destino, linkRecuperar }: { destino: string; linkRecuperar: string }) {
  const [estado, enviar] = useActionState(entrar, undefined);
  const [erros, setErros] = useState<Erros>({});

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    const dados = new FormData(evento.currentTarget);
    const novos: Erros = {};
    validarEmail(dados, novos);
    if (!String(dados.get("senha") ?? "")) novos.senha = "Informe sua senha.";
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="voltar" value={destino} />
      <CampoTexto nome="email" rotulo="E-mail" tipo="email" autoComplete="email" erro={erros.email} onChange={() => setErros((e) => ({ ...e, email: "" }))} />
      <CampoSenha nome="senha" rotulo="Senha" autoComplete="current-password" erro={erros.senha} onChange={() => setErros((e) => ({ ...e, senha: "" }))} />
      <p className="text-right text-sm">
        <Link href={linkRecuperar} className="text-azul-claro hover:underline">
          Esqueci minha senha
        </Link>
      </p>
      <BotaoEnviar>Entrar</BotaoEnviar>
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
    if (!String(dados.get("nome") ?? "").trim()) novos.nome = "Informe seu nome.";
    validarEmail(dados, novos);
    const senha = String(dados.get("senha") ?? "");
    if (senha.length < 8) novos.senha = "A senha precisa ter pelo menos 8 caracteres.";
    if (String(dados.get("confirmacao") ?? "") !== senha) novos.confirmacao = "As senhas não conferem. Digite a mesma senha nos dois campos.";
    if (!dados.get("termos")) novos.termos = "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.";
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  const limpar = (campo: string) => () => setErros((e) => ({ ...e, [campo]: "" }));

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="voltar" value={destino} />
      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo">Você é</legend>
        {TIPOS.map((t) => (
          <label
            key={t}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro"
          >
            <input type="radio" name="tipo" value={t} defaultChecked={t === tipoInicial} className="mt-1 size-4 accent-azul" />
            <span>
              <span className="font-semibold">{NOME_DA_CONTA[t]}</span>
              <span className="block text-sm text-suave">{DESCRICAO_DA_CONTA[t]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <CampoTexto nome="nome" rotulo="Seu nome" autoComplete="name" erro={erros.nome} onChange={limpar("nome")} />
      <CampoTexto nome="email" rotulo="E-mail" tipo="email" autoComplete="email" erro={erros.email} onChange={limpar("email")} />
      <CampoSenha nome="senha" rotulo="Senha" autoComplete="new-password" ajuda="Pelo menos 8 caracteres." erro={erros.senha} onChange={limpar("senha")} />
      <CampoSenha nome="confirmacao" rotulo="Confirme a senha" autoComplete="new-password" erro={erros.confirmacao} onChange={limpar("confirmacao")} />
      <div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-suave">
          <input
            type="checkbox"
            name="termos"
            value="aceito"
            className="mt-0.5 size-4 accent-azul"
            aria-invalid={erros.termos ? true : undefined}
            onChange={limpar("termos")}
          />
          <span>
            Li e aceito os{" "}
            <Link href="/termos" target="_blank" className="text-azul-claro hover:underline">
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" target="_blank" className="text-azul-claro hover:underline">
              Política de Privacidade
            </Link>
            .
          </span>
        </label>
        <ErroCampo id="termos-erro" texto={erros.termos} />
      </div>
      <BotaoEnviar>Criar conta</BotaoEnviar>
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
      <CampoTexto nome="email" rotulo="E-mail da sua conta" tipo="email" autoComplete="email" erro={erros.email} onChange={() => setErros((e) => ({ ...e, email: "" }))} />
      <BotaoEnviar>Enviar link para redefinir a senha</BotaoEnviar>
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
    if (senha.length < 8) novos.senha = "A senha precisa ter pelo menos 8 caracteres.";
    if (String(dados.get("confirmacao") ?? "") !== senha) novos.confirmacao = "As senhas não conferem. Digite a mesma senha nos dois campos.";
    setErros(novos);
    if (Object.keys(novos).length > 0) evento.preventDefault();
  }

  const limpar = (campo: string) => () => setErros((e) => ({ ...e, [campo]: "" }));

  return (
    <form action={enviar} onSubmit={aoEnviar} noValidate className="flex flex-col gap-4">
      <CampoSenha nome="senha" rotulo="Nova senha" autoComplete="new-password" ajuda="Pelo menos 8 caracteres." erro={erros.senha} onChange={limpar("senha")} />
      <CampoSenha nome="confirmacao" rotulo="Confirme a nova senha" autoComplete="new-password" erro={erros.confirmacao} onChange={limpar("confirmacao")} />
      <BotaoEnviar>Salvar nova senha</BotaoEnviar>
      <Mensagens estado={estado} />
    </form>
  );
}
