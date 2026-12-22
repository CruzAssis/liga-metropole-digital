import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AVISO, resultadoDoJogo, separarJogos } from "@/lib/organizacao";
import { usuarioAtual } from "@/lib/supabase/server";
import { mensagemDeErro, type JogoDaLiga, type TimeDaLiga } from "@/lib/tipos";
import { CartaoInscricao, CartaoJogo, Conversa, LinhaRecusado, LinhaTime } from "./Cartoes";

export const metadata: Metadata = { title: "Organização" };

type Props = { searchParams: Promise<{ feito?: string; id?: string }> };

function Secao({ id, titulo, ajuda, children }: { id: string; titulo: string; ajuda?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="flex scroll-mt-24 flex-col gap-3">
      <div>
        <h2 id={`${id}-titulo`} className="text-2xl font-bold">
          {titulo}
        </h2>
        {ajuda && <p className="mt-1 text-sm text-suave">{ajuda}</p>}
      </div>
      {children}
    </section>
  );
}

function Recolhida({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <details id={id} className="scroll-mt-24">
      <summary className="abrir font-display text-2xl font-bold uppercase">{titulo}</summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

const LISTA = "flex flex-col gap-3";
const TABELA = "overflow-hidden rounded-cartao border border-linha bg-painel shadow-cartao";

export default async function Organizacao({ searchParams }: Props) {
  const { supabase } = await usuarioAtual();
  const { data: admin } = await supabase.rpc("v2_sou_admin");
  if (admin !== true) notFound();

  const [{ feito, id }, { data: t, error: erroTimes }, { data: j, error: erroJogos }] = await Promise.all([
    searchParams,
    supabase.rpc("v2_admin_times"),
    supabase.rpc("v2_admin_jogos"),
  ]);
  const erro = erroTimes ?? erroJogos;
  if (erro) {
    return (
      <section className="cartao flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Organização</h1>
        <p role="alert" className="text-erro">
          Não deu para carregar o painel: {mensagemDeErro(erro)} Atualize a página.
        </p>
      </section>
    );
  }

  const times = (t ?? []) as TimeDaLiga[];
  const jogos = (j ?? []) as JogoDaLiga[];
  // Quem espera há mais tempo vem primeiro.
  const inscricoes = times.filter((x) => x.status === "pending" || x.status === "waitlist").reverse();
  const aprovados = times.filter((x) => x.status === "approved").sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const recusados = times.filter((x) => x.status === "rejected");
  const { disputas, semDesfecho, andamento, convites, encerrados } = separarJogos(jogos);

  // Disputas e jogos sem desfecho só têm seção na página quando existe algum: zerado, o número não vira link.
  const numeros = [
    { href: "#inscricoes", rotulo: "inscrições", total: inscricoes.length, urgente: true },
    { href: disputas.length ? "#disputas" : null, rotulo: "disputas", total: disputas.length, urgente: true },
    { href: semDesfecho.length ? "#sem-desfecho" : null, rotulo: "sem desfecho", total: semDesfecho.length, urgente: true },
    { href: "#times", rotulo: "times na Liga", total: aprovados.length, urgente: false },
  ];
  const pendencias = inscricoes.length + disputas.length + semDesfecho.length;

  const timeFeito = times.find((x) => x.team_id === id);
  const jogoFeito = jogos.find((x) => x.match_id === id);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-4xl font-bold">Organização</h1>
          <p className="mt-1 text-suave">
            {pendencias === 0
              ? "Nada esperando a Liga agora."
              : `${pendencias} ${pendencias === 1 ? "pendência esperando" : "pendências esperando"} a Liga.`}
          </p>
        </div>
        <nav aria-label="Resumo" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {numeros.map((n) => {
            const alerta = n.urgente && n.total > 0;
            const numero = (
              <>
                <span className={`block font-display text-3xl font-bold ${alerta ? "text-alerta" : ""}`}>{n.total}</span>
                <span className="text-sm text-suave">{n.rotulo}</span>
              </>
            );
            return n.href ? (
              <a key={n.rotulo} href={n.href} className={`cartao cartao-link p-4 ${alerta ? "border-alerta/60" : ""}`}>
                {numero}
              </a>
            ) : (
              <div key={n.rotulo} className="cartao p-4">
                {numero}
              </div>
            );
          })}
        </nav>
      </div>

      {feito === "aprovado" && timeFeito?.status === "approved" && (
        <section role="status" className="cartao flex flex-col gap-3 border-l-4 border-l-verde">
          <p className="font-semibold">{timeFeito.nome} aprovado. Agora avise o diretor.</p>
          <Conversa numero={timeFeito.whatsapp} texto={AVISO.aprovado(timeFeito)} principal>
            Avisar {timeFeito.diretor || "o diretor"}
          </Conversa>
          {!timeFeito.whatsapp && (
            <p className="text-sm text-suave">Ele não deixou WhatsApp. O e-mail está na lista de times.</p>
          )}
        </section>
      )}
      {feito === "recusado" && timeFeito?.status === "rejected" && (
        <section role="status" className="cartao flex flex-col gap-3 border-l-4 border-l-alerta">
          <p className="font-semibold">{timeFeito.nome} fora da Liga. O motivo já aparece no painel do diretor.</p>
          <Conversa numero={timeFeito.whatsapp} texto={AVISO.recusado(timeFeito)}>
            Avisar {timeFeito.diretor || "o diretor"}
          </Conversa>
        </section>
      )}
      {feito === "decidido" && jogoFeito && (
        <section role="status" className="cartao flex flex-col gap-3 border-l-4 border-l-verde">
          <p className="font-semibold">Decidido: {resultadoDoJogo(jogoFeito)}. Agora avise os dois diretores.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Conversa numero={jogoFeito.casa_whatsapp} texto={AVISO.decisao(jogoFeito)} principal>
              Avisar o {jogoFeito.casa_nome}
            </Conversa>
            <Conversa numero={jogoFeito.fora_whatsapp} texto={AVISO.decisao(jogoFeito)} principal>
              Avisar o {jogoFeito.fora_nome}
            </Conversa>
          </div>
        </section>
      )}
      {feito === "cancelado" && (
        <p role="status" className="cartao border-l-4 border-l-alerta font-semibold">
          Jogo cancelado. Ele saiu do painel dos dois times; se ainda não avisou os diretores, avise pela lista de
          times.
        </p>
      )}

      <Secao id="inscricoes" titulo="Inscrições para conferir">
        {inscricoes.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-linha p-5 text-suave">Nenhuma inscrição esperando.</p>
        ) : (
          <ul className={LISTA}>
            {inscricoes.map((x) => (
              <CartaoInscricao key={x.team_id} time={x} />
            ))}
          </ul>
        )}
      </Secao>

      {disputas.length > 0 && (
        <Secao
          id="disputas"
          titulo="Placar em disputa"
          ajuda="Ouça os dois diretores, confira a foto e decida em até 72 horas."
        >
          <ul className={LISTA}>
            {disputas.map((x) => (
              <CartaoJogo key={x.match_id} jogo={x} destaque />
            ))}
          </ul>
        </Secao>
      )}

      {semDesfecho.length > 0 && (
        <Secao
          id="sem-desfecho"
          titulo="Jogos sem desfecho"
          ajuda="Já passou da hora e falta check-in ou placar. Fale com os diretores: pode ser W.O., placar esquecido ou jogo que não aconteceu."
        >
          <ul className={LISTA}>
            {semDesfecho.map((x) => (
              <CartaoJogo key={x.match_id} jogo={x} destaque />
            ))}
          </ul>
        </Secao>
      )}

      <Secao id="times" titulo={`Times na Liga (${aprovados.length})`}>
        {aprovados.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-linha p-5 text-suave">
            Nenhum time aprovado ainda. Aprove as inscrições acima e chame os times da sua lista.
          </p>
        ) : (
          <ul className={TABELA}>
            {aprovados.map((x) => (
              <LinhaTime key={x.team_id} time={x} />
            ))}
          </ul>
        )}
      </Secao>

      {andamento.length > 0 && (
        <Recolhida id="andamento" titulo={`Jogos marcados (${andamento.length})`}>
          <ul className={LISTA}>
            {andamento.map((x) => (
              <CartaoJogo key={x.match_id} jogo={x} />
            ))}
          </ul>
        </Recolhida>
      )}
      {convites.length > 0 && (
        <Recolhida id="convites" titulo={`Convites sem resposta (${convites.length})`}>
          <ul className={LISTA}>
            {convites.map((x) => (
              <CartaoJogo key={x.match_id} jogo={x} />
            ))}
          </ul>
        </Recolhida>
      )}
      {encerrados.length > 0 && (
        <Recolhida id="encerrados" titulo={`Encerrados nos últimos 14 dias (${encerrados.length})`}>
          <ul className={LISTA}>
            {encerrados.map((x) => (
              <CartaoJogo key={x.match_id} jogo={x} />
            ))}
          </ul>
        </Recolhida>
      )}
      {recusados.length > 0 && (
        <Recolhida id="recusados" titulo={`Recusados (${recusados.length})`}>
          <ul className={TABELA}>
            {recusados.map((x) => (
              <LinhaRecusado key={x.team_id} time={x} />
            ))}
          </ul>
        </Recolhida>
      )}
    </div>
  );
}
