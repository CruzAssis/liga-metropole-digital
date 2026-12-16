"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export type EstadoForm = { erro?: string; ok?: string } | undefined;

export function BotaoEnviar({ children, className = "botao" }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`${className} min-h-12 w-full text-base`} disabled={pending} aria-busy={pending}>
      {pending ? (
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

/** Formulário ligado a uma server action que devolve { erro } ou { ok }. */
export function Formulario({
  acao,
  children,
  className = "flex flex-col gap-4",
}: {
  acao: (estado: EstadoForm, dados: FormData) => Promise<EstadoForm>;
  children: ReactNode;
  className?: string;
}) {
  const [estado, enviar] = useActionState(acao, undefined);
  return (
    <form action={enviar} className={className}>
      {children}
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
    </form>
  );
}
