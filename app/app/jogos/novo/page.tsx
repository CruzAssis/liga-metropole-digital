import type { Metadata } from "next";
import Link from "next/link";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { NOME_DO_TIPO, podeSerCasa, tipoDoRegistro } from "@/lib/regras";
import { SETORES, setorPorSlug } from "@/lib/setores";
import { usuarioAtual } from "@/lib/supabase/server";
import type { MeuTime, TimeDoSetor } from "@/lib/tipos";
import { proporJogo } from "./actions";

export const metadata: Metadata = { title: "Marcar jogo" };

type Props = { searchParams: Promise<{ setor?: string }> };

export default async function MarcarJogo({ searchParams }: Props) {
  const { supabase } = await usuarioAtual();
  const { data: times } = await supabase.rpc("v2_meus_times");
  const meu = ((times ?? []) as MeuTime[])[0];

  if (!meu || meu.status !== "approved") {
    return (
      <div className="cartao flex flex-col items-start gap-3">
        <h1 className="text-2xl font-bold">Marcar jogo</h1>
        <p className="text-suave">Você poderá marcar jogos assim que a inscrição do time for aprovada pela Liga.</p>
        <Link href="/app" className="botao-secundario">
          Voltar ao painel
        </Link>
      </div>
    );
  }

  const { setor: slug } = await searchParams;
  const setor = setorPorSlug(slug ?? "") ?? SETORES.find((s) => s.zona === meu.zona) ?? SETORES[0];
  const { data: lista } = await supabase.rpc("v2_times_do_setor", { _zona: setor.zona });
  const adversarios = ((lista ?? []) as TimeDoSetor[]).filter((t) => t.team_id !== meu.team_id);
  const meuTipo = tipoDoRegistro(meu.registration_type);
  const hoje = new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 16);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Marcar jogo</h1>
        <p className="mt-2 text-suave">
          Todo jogo entre times da Liga vale ponto, inclusive contra times de outros setores. O outro diretor recebe o
          convite e aceita com um toque.
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-2" method="get">
        <label className="rotulo">
          Procurar adversário no setor
          <select name="setor" defaultValue={setor.slug} className="campo">
            {SETORES.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.nome}
              </option>
            ))}
          </select>
        </label>
        <button className="botao-secundario">Trocar</button>
      </form>

      <Formulario acao={proporJogo} className="cartao flex flex-col gap-5">
        <input type="hidden" name="meu_time" value={meu.team_id} />
        <label className="rotulo">
          Adversário ({setor.nome})
          <select name="adversario" className="campo" required defaultValue="">
            <option value="" disabled>
              {adversarios.length ? "Escolha o time" : "Nenhum time aprovado neste setor ainda"}
            </option>
            {adversarios.map((t) => (
              <option key={t.team_id} value={t.team_id}>
                {t.nome} · {NOME_DO_TIPO[tipoDoRegistro(t.registration_type)]}
                {t.bairro ? ` · ${t.bairro}` : ""}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo">Onde é o jogo?</legend>
          <label className="flex items-center gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro">
            <input
              type="radio"
              name="mando"
              value="casa"
              disabled={!podeSerCasa(meuTipo)}
              defaultChecked={podeSerCasa(meuTipo)}
              className="size-4 accent-azul"
            />
            No nosso campo {podeSerCasa(meuTipo) ? "" : "(seu time não tem campo)"}
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro">
            <input
              type="radio"
              name="mando"
              value="fora"
              defaultChecked={!podeSerCasa(meuTipo)}
              className="size-4 accent-azul"
            />
            No campo do adversário
          </label>
        </fieldset>

        <label className="rotulo">
          Dia e horário
          <input name="quando" type="datetime-local" className="campo" min={hoje} required />
        </label>
        <label className="rotulo">
          Campo / endereço
          <input name="local" className="campo" maxLength={120} placeholder="Ex.: Campo do Sporting, Vila Ede" />
        </label>
        <label className="rotulo">
          Tipo de jogo
          <select name="origem" className="campo" defaultValue="registrado">
            <option value="registrado">Jogo que já estava combinado</option>
            <option value="desafio">Desafio a um time da Liga</option>
          </select>
        </label>
        <BotaoEnviar>Enviar convite</BotaoEnviar>
      </Formulario>
    </div>
  );
}
