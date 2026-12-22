"use client";

import { createContext, startTransition, useActionState, useContext, type FormEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type EstadoForm = { erro?: string; ok?: string } | undefined;
export type AcaoForm = (estado: EstadoForm, dados: FormData) => Promise<EstadoForm>;

const Enviando = createContext(false);

export function BotaoEnviar({
  children,
  className = "botao",
  name,
  value,
}: {
  children: ReactNode;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const enviando = useContext(Enviando) || pending;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={`${className} min-h-12 w-full text-base`}
      disabled={enviando}
      aria-busy={enviando}
    >
      {enviando ? (
        <>
          <span
            aria-hidden="true"
            className="size-4 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
          Enviando…
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function Mensagens({ estado }: { estado: EstadoForm }) {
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

/**
 * Formulário ligado a uma server action que devolve { erro } ou { ok }.
 *
 * O envio passa pelo onSubmit, e não só pelo `action`: quando a action termina, o React limpa os
 * campos, e um erro ("esse e-mail já está em uso") fazia a pessoa digitar tudo de novo no celular.
 * O `action` continua no <form> para funcionar antes de o JavaScript carregar.
 */
export function Formulario({
  acao,
  children,
  className = "flex flex-col gap-4",
  validar,
}: {
  acao: AcaoForm;
  children: ReactNode;
  className?: string;
  /** Confere os campos antes de enviar; devolver false segura o envio. */
  validar?: (dados: FormData) => boolean;
}) {
  const [estado, enviar, enviando] = useActionState(acao, undefined);

  function aoEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    // O botão clicado (aceitar ou recusar) entra à mão: nem todo navegador inclui.
    const botao = (evento.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    if (botao?.name) dados.set(botao.name, botao.value);
    if (validar && !validar(dados)) return;
    startTransition(() => enviar(dados));
  }

  return (
    <Enviando.Provider value={enviando}>
      <form action={enviar} onSubmit={aoEnviar} noValidate={Boolean(validar)} className={className}>
        {children}
        <Mensagens estado={estado} />
      </form>
    </Enviando.Provider>
  );
}
