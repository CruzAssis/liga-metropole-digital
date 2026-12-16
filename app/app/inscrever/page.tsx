import type { Metadata } from "next";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { SETORES } from "@/lib/setores";
import { inscreverTime } from "./actions";

export const metadata: Metadata = { title: "Inscrever time" };

const OPCOES_CAMPO = [
  { valor: 4, titulo: "Todos os fins de semana", tipo: "Mandante" },
  { valor: 2, titulo: "Em parte dos fins de semana", tipo: "Misto" },
  { valor: 0, titulo: "Não temos campo", tipo: "Visitante" },
];

export default function Inscrever() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Inscrever time</h1>
        <p className="mt-2 text-suave">
          A Liga confere e aprova a inscrição. Até 28/02, os 30 primeiros aprovados de cada ranking em cada setor são
          Times Fundadores.
        </p>
      </div>
      <Formulario acao={inscreverTime} className="cartao flex flex-col gap-5">
        <label className="rotulo">
          Nome do time
          <input name="nome" className="campo" maxLength={60} required />
        </label>
        <label className="rotulo">
          Setor
          <select name="zona" className="campo" required defaultValue="">
            <option value="" disabled>
              Escolha o setor
            </option>
            {SETORES.map((s) => (
              <option key={s.zona} value={s.zona}>
                {s.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="rotulo">
          Bairro
          <input name="bairro" className="campo" maxLength={60} placeholder="Ex.: Vila Medeiros" />
        </label>
        <fieldset className="flex flex-col gap-2">
          <legend className="rotulo">Em quantos fins de semana do mês vocês têm campo para jogar em casa?</legend>
          {OPCOES_CAMPO.map((o) => (
            <label
              key={o.valor}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-linha bg-painel-2 px-4 py-3 has-[:checked]:border-azul-claro"
            >
              <span className="flex items-center gap-3">
                <input type="radio" name="fins" value={o.valor} required className="size-4 accent-azul" />
                {o.titulo}
              </span>
              <span className="selo text-suave">{o.tipo}</span>
            </label>
          ))}
          <span className="ajuda">Misto e mandante jogam no ranking de mandantes; visitante tem ranking próprio.</span>
        </fieldset>
        <BotaoEnviar>Enviar inscrição</BotaoEnviar>
      </Formulario>
    </div>
  );
}
