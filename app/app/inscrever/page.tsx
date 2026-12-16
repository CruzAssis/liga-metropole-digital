import type { Metadata } from "next";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { MODALIDADES } from "@/lib/modalidades";
import { MENSALIDADE_2027 } from "@/lib/regras";
import { SETORES } from "@/lib/setores";
import { inscreverTime } from "./actions";

export const metadata: Metadata = { title: "Inscrever time" };

const OPCOES_MANDO = [
  { valor: 4, titulo: "Toda semana", tipo: "Mandante" },
  { valor: 2, titulo: "Semana sim, semana não (dividimos com outro time)", tipo: "Misto" },
  { valor: 0, titulo: "Não temos campo nem quadra", tipo: "Visitante" },
];

export default function Inscrever() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Inscrever time</h1>
        <p className="mt-2 text-suave">
          A Liga confere e aprova a inscrição. Mensalidade de R$ {MENSALIDADE_2027} por time em 2027. Quem entra até
          28/02/2027 é Time Fundador e não paga inscrição — sem limite de inscritos. As inscrições estão abertas para
          o Setor Norte; os outros setores abrem em breve. Abertura da temporada em 07/03/2027.
        </p>
      </div>
      <Formulario acao={inscreverTime} className="cartao flex flex-col gap-5">
        <label className="rotulo">
          Nome do time
          <input name="nome" className="campo" maxLength={60} required />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo">Modalidade</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {MODALIDADES.map((m) => (
              <label
                key={m.slug}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro"
              >
                <input
                  type="radio"
                  name="modalidade"
                  value={m.slug}
                  required
                  defaultChecked={m.slug === "campo"}
                  className="size-4 accent-azul"
                />
                <span>
                  {m.nome}
                  <span className="block text-xs text-suave">{m.detalhe}</span>
                </span>
              </label>
            ))}
          </div>
          <span className="ajuda">Um time joga só contra times da mesma modalidade.</span>
        </fieldset>
        <label className="rotulo">
          Setor
          <select name="zona" className="campo" required defaultValue="norte">
            {SETORES.map((s) => (
              <option key={s.zona} value={s.zona} disabled={!s.inscricoesAbertas}>
                {s.nome}
                {s.inscricoesAbertas ? " — inscrições abertas" : " — em breve (lista de interesse)"}
              </option>
            ))}
          </select>
          <span className="ajuda">
            Por enquanto, só o Setor Norte recebe inscrição. Sul, Leste, Oeste e Guarulhos entram pela lista de
            interesse no Instagram @ligametropole.
          </span>
        </label>
        <label className="rotulo">
          Bairro
          <input name="bairro" className="campo" maxLength={60} placeholder="Ex.: Vila Medeiros" />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo">Com que frequência vocês têm o campo ou a quadra para jogar em casa?</legend>
          {OPCOES_MANDO.map((o) => (
            <label
              key={o.valor}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro"
            >
              <span className="flex items-center gap-3">
                <input type="radio" name="mandos" value={o.valor} required className="size-4 accent-azul" />
                {o.titulo}
              </span>
              <span className="selo shrink-0 text-suave">{o.tipo}</span>
            </label>
          ))}
          <span className="ajuda">
            Misto e mandante jogam no ranking de mandantes; visitante tem ranking próprio. Se vocês dividem o campo com
            outro time, podem entrar sozinhos ou mesclar os dois times — nos dois casos, como mandantes.
          </span>
        </fieldset>
        <BotaoEnviar>Enviar inscrição</BotaoEnviar>
      </Formulario>
    </div>
  );
}
