import type { Metadata } from "next";
import { Avisos, type Aviso } from "@/components/Avisos";
import { BotaoEnviar, Formulario, Mensagens } from "@/components/Formulario";
import { dataJogo } from "@/lib/conta";
import { infoDaModalidade, modalidadeDe } from "@/lib/modalidades";
import { nomeDoSetor } from "@/lib/setores";
import { usuarioAtual } from "@/lib/supabase/server";
import { confirmarPresenca, entrarNoElenco, sairDoElenco } from "./actions";

export const metadata: Metadata = { title: "Área do jogador" };

type Elenco = {
  team_id: string;
  time_nome: string;
  modalidade: string;
  zona: string | null;
  apelido: string | null;
  posicao: string | null;
  jogos: number;
  gols: number;
  assistencias: number;
  amarelos: number;
  vermelhos: number;
  craque: number;
};
type Jogo = {
  match_id: string;
  status: string;
  quando: string | null;
  local: string | null;
  casa_nome: string;
  fora_nome: string;
};

type Props = { searchParams: Promise<{ codigo?: string | string[]; entrou?: string }> };

export default async function AreaJogador({ searchParams }: Props) {
  const { codigo: parametro, entrou } = await searchParams;
  const codigo = String(Array.isArray(parametro) ? parametro[0] : (parametro ?? ""))
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  const { supabase } = await usuarioAtual();
  const [{ data: el }, { data: av }, { data: pr }] = await Promise.all([
    supabase.rpc("v2_meus_elencos"),
    supabase.rpc("v2_avisos"),
    supabase.rpc("v2_minhas_presencas"),
  ]);
  const elencos = (el ?? []) as Elenco[];
  const avisos = (av ?? []) as Aviso[];
  const presencas = new Map(((pr ?? []) as { match_id: string; vai: boolean }[]).map((p) => [p.match_id, p.vai]));

  const jogosPorTime = await Promise.all(
    elencos.map(async (e) => {
      const { data } = await supabase.rpc("v2_jogos_do_time", { _team_id: e.team_id });
      return ((data ?? []) as Jogo[]).filter((j) => ["scheduled", "live"].includes(j.status));
    }),
  );

  const entrar = (
    <section className={`cartao flex flex-col gap-3 ${codigo ? "cartao-destaque" : ""}`}>
      <h2 className="text-xl font-bold">{elencos.length ? "Entrar em outro elenco" : "Entre no elenco do seu time"}</h2>
      <p className="text-sm text-suave">
        {codigo
          ? "O código do convite já está preenchido. Coloque seu apelido e sua posição e confirme."
          : "Peça o código ao diretor do time: ele aparece no painel do time. Um time por modalidade em cada temporada."}
      </p>
      <Formulario acao={entrarNoElenco}>
        <label className="rotulo">
          Código do time
          <input
            name="codigo"
            className="campo uppercase"
            maxLength={12}
            required
            defaultValue={codigo}
            autoCapitalize="characters"
            placeholder="Ex.: VF72A6TG"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="rotulo">
            Apelido
            <input name="apelido" className="campo" maxLength={30} />
          </label>
          <label className="rotulo">
            Posição
            <input name="posicao" className="campo" maxLength={30} placeholder="Ex.: Zagueiro" />
          </label>
        </div>
        <BotaoEnviar>Entrar no elenco</BotaoEnviar>
      </Formulario>
    </section>
  );

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-3xl font-bold">Área do jogador</h1>

      {entrou && (
        <Mensagens
          estado={{
            ok: "Pronto, você está no elenco. Quando marcarem jogo, ele aparece aqui para você confirmar presença.",
          }}
        />
      )}
      {codigo && entrar}

      {elencos.map((e, i) => {
        const modalidade = infoDaModalidade(modalidadeDe(e.modalidade));
        // Gols, assistências e cartões ainda não têm onde ser lançados. Zero para todo mundo parece
        // erro, então cada número só aparece quando existir.
        const numeros = [
          ["Jogos", e.jogos],
          ["Craque", e.craque],
          ...(
            [
              ["Gols", e.gols],
              ["Assist.", e.assistencias],
              ["Amarelos", e.amarelos],
              ["Vermelhos", e.vermelhos],
            ] as const
          ).filter(([, valor]) => valor > 0),
        ] as const;
        return (
          <section key={e.team_id} className="cartao flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{e.time_nome}</h2>
                <p className="text-suave">
                  {modalidade.nome} · Setor {nomeDoSetor(e.zona)}
                  {e.posicao ? ` · ${e.posicao}` : ""}
                  {e.apelido ? ` · "${e.apelido}"` : ""}
                </p>
              </div>
              <details className="text-sm">
                <summary className="cursor-pointer text-suave hover:text-texto">Sair do elenco</summary>
                <form action={sairDoElenco} className="mt-2">
                  <input type="hidden" name="time" value={e.team_id} />
                  <button className="botao-secundario min-h-10 px-3 py-1 text-sm text-erro">Confirmar saída</button>
                </form>
              </details>
            </div>
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {numeros.map(([rotulo, valor]) => (
                <div key={rotulo} className="rounded-xl bg-painel-2 p-3 text-center">
                  <dd className="text-2xl font-bold">{valor}</dd>
                  <dt className="text-xs uppercase tracking-wide text-suave">{rotulo}</dt>
                </div>
              ))}
            </dl>
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold">Convocação</h3>
              {jogosPorTime[i].length === 0 ? (
                <p className="text-sm text-suave">Nenhum jogo marcado para o time.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {jogosPorTime[i].map((j) => {
                    const resposta = presencas.get(j.match_id);
                    return (
                      <li
                        key={j.match_id}
                        className="flex flex-col gap-2 rounded-xl border border-linha p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span>
                          <span className="font-semibold">
                            {j.casa_nome} x {j.fora_nome}
                          </span>
                          <span className="block text-sm text-suave">
                            {dataJogo(j.quando)}
                            {j.local ? ` · ${j.local}` : ""}
                          </span>
                        </span>
                        <form action={confirmarPresenca} className="flex gap-2">
                          <input type="hidden" name="jogo" value={j.match_id} />
                          <button
                            name="vai"
                            value="sim"
                            className={
                              resposta === true
                                ? "botao min-h-9 px-3 py-1 text-sm"
                                : "botao-secundario min-h-9 px-3 py-1 text-sm"
                            }
                          >
                            Vou
                          </button>
                          <button
                            name="vai"
                            value="nao"
                            className={
                              resposta === false
                                ? "botao min-h-9 bg-erro px-3 py-1 text-sm"
                                : "botao-secundario min-h-9 px-3 py-1 text-sm"
                            }
                          >
                            Não vou
                          </button>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        );
      })}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Avisos</h2>
        <Avisos avisos={avisos} />
      </section>

      {!codigo && entrar}
    </div>
  );
}
