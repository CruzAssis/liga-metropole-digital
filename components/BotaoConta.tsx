"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type MouseEvent } from "react";

const semAssinatura = () => () => {};
// O cookie de sessão do Supabase é legível pelo navegador; aqui ele só troca o texto do botão.
const logado = () => /(?:^|;\s*)sb-[^=]*-auth-token(?:\.\d+)?=/.test(document.cookie);

/** "Entrar" para quem chega; "Meu painel" para quem já entrou. */
export function BotaoConta() {
  const temSessao = useSyncExternalStore(semAssinatura, logado, () => false);
  const router = useRouter();

  // Quem abriu um convite e já tem conta toca aqui, na tela de criar conta: vai para a aba Entrar
  // sem perder o convite (ou a inscrição) que trouxe a pessoa.
  function manterDestino(evento: MouseEvent) {
    const { pathname, search } = window.location;
    const voltar = pathname === "/entrar" ? new URLSearchParams(search).get("voltar") : null;
    if (!voltar) return;
    evento.preventDefault();
    router.push(`/entrar?voltar=${encodeURIComponent(voltar)}`);
  }

  return (
    <Link href="/app" className="botao px-4 py-2 text-sm" onClick={manterDestino}>
      {temSessao ? "Meu painel" : "Entrar"}
    </Link>
  );
}
