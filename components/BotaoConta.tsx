"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const semAssinatura = () => () => {};
// O cookie de sessão do Supabase é legível pelo navegador; aqui ele só troca o texto do botão.
const logado = () => /(?:^|;\s*)sb-[^=]*-auth-token(?:\.\d+)?=/.test(document.cookie);

/** "Entrar" para quem chega; "Meu painel" para quem já entrou. */
export function BotaoConta() {
  const temSessao = useSyncExternalStore(semAssinatura, logado, () => false);
  return (
    <Link href="/app" className="botao px-4 py-2 text-sm">
      {temSessao ? "Meu painel" : "Entrar"}
    </Link>
  );
}
