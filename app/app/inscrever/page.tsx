import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CampoWhatsapp } from "@/components/CampoWhatsapp";
import { BotaoEnviar, Formulario } from "@/components/Formulario";
import { minhaConta } from "@/lib/conta";
import { LISTA_DE_INTERESSE } from "@/lib/contato";
import { MODALIDADES_ABERTAS } from "@/lib/modalidades";
import { MENSALIDADE_2027, PRIMEIRA_MENSALIDADE } from "@/lib/regras";
import { SETORES } from "@/lib/setores";
import { usuarioAtual } from "@/lib/supabase/server";
import { inscreverTime } from "./actions";

export const metadata: Metadata = { title: "Inscrever meu time" };

const FOCO = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-azul-claro";
const OPCAO =
  "cursor-pointer rounded-2xl border border-linha bg-painel-2 px-4 py-3.5 transition has-[:checked]:border-azul has-[:checked]:bg-azul/10 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-azul-claro";

const OPCOES_MANDO = [
  {
    valor: 4,
    titulo: "Toda semana",
    tipo: "Mandante",
    descricao: "Vocês têm campo toda semana e jogam em casa com frequência.",
  },
  {
    valor: 2,
    titulo: "Semana sim, semana não",
    tipo: "Misto",
    descricao: "Vocês dividem o campo com outro time. Podem entrar sozinhos ou juntar os dois times, sempre como mandantes.",
  },
  {
    valor: 0,
    titulo: "Não temos campo",
    tipo: "Visitante",
    descricao: "Vocês jogam sempre na casa dos outros times.",
  },
];

const DESTAQUES = [
  { rotulo: "Time Fundador", valor: "Sem inscrição até 28/02/2027" },
  { rotulo: "Mensalidade", valor: `R$ ${MENSALIDADE_2027}/mês por time em 2027` },
  { rotulo: "Inscrições", valor: "Time de campo do Setor Norte, sem limite" },
  { rotulo: "Temporada", valor: "Abertura em 07/03/2027" },
];

function Bloco({
  numero,
  titulo,
  descricao,
  children,
}: {
  numero: number;
  titulo: string;
  descricao: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-linha pt-6 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-azul font-display text-lg font-bold text-white"
        >
          {numero}
        </span>
        <div>
          <h2 className="text-2xl font-bold">{titulo}</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-suave">{descricao}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default async function Inscrever() {
  const { supabase } = await usuarioAtual();
  const conta = await minhaConta(supabase);
  const unica = MODALIDADES_ABERTAS.length === 1 ? MODALIDADES_ABERTAS[0] : null;

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 py-6 sm:py-10">
      <div>
        <p>
          <span className="selo border-azul/60 bg-azul/10 text-azul-claro">Futebol de campo · Zona Norte</span>
        </p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Inscrever meu time</h1>
        <p className="mt-2 leading-relaxed text-suave">
          São 3 passos rápidos. Você preenche, a Liga confere os dados e aprova a inscrição do seu time.
        </p>
        <dl className="mt-5 grid grid-cols-2 gap-2.5">
          {DESTAQUES.map((d) => (
            <div key={d.rotulo} className="rounded-2xl border border-linha bg-painel px-4 py-3">
              <dt className="text-xs font-semibold tracking-widest text-suave uppercase">{d.rotulo}</dt>
              <dd className="mt-1 leading-snug font-semibold">{d.valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Formulario acao={inscreverTime} className="cartao flex flex-col gap-6 border-t-4 border-t-azul sm:p-7">
        <Bloco numero={1} titulo="Seu time" descricao="Como o time se chama e o WhatsApp de quem responde por ele.">
          <label className="rotulo">
            Nome do time
            <input
              name="nome"
              className={`campo min-h-12 ${FOCO}`}
              maxLength={60}
              required
              autoComplete="organization"
              placeholder="Ex.: Unidos da Vila"
            />
            <span className="ajuda block">Do jeito que o time é conhecido na várzea.</span>
          </label>
          <CampoWhatsapp
            valor={conta.whatsapp}
            obrigatorio
            ajuda="É por ele que a Liga fala com você. Além da Liga, só vê esse número o diretor de um time com convite ou jogo marcado com o seu."
          />
          {unica ? (
            <p className="rounded-2xl border border-linha bg-painel-2 px-4 py-3 text-sm leading-relaxed text-suave">
              <input type="hidden" name="modalidade" value={unica.slug} />
              <strong className="text-texto">
                Só time de {unica.nome.toLowerCase()} ({unica.detalhe}) por enquanto.
              </strong>{" "}
              Seu time é de fut 7 ou salão?{" "}
              <a
                href={LISTA_DE_INTERESSE}
                target="_blank"
                rel="noreferrer"
                className={`rounded font-semibold text-azul-claro underline underline-offset-4 ${FOCO}`}
              >
                Entre na lista de interesse
              </a>
              .
            </p>
          ) : (
            <fieldset className="flex flex-col gap-2.5">
              <legend className="rotulo">Modalidade</legend>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {MODALIDADES_ABERTAS.map((m) => (
                  <label key={m.slug} className={`flex min-h-16 items-center gap-3 ${OPCAO}`}>
                    <input
                      type="radio"
                      name="modalidade"
                      value={m.slug}
                      required
                      defaultChecked={m.slug === "campo"}
                      className="size-5 shrink-0 accent-azul"
                    />
                    <span>
                      <span className="block font-semibold">{m.nome}</span>
                      <span className="block text-sm text-suave">{m.detalhe}</span>
                    </span>
                  </label>
                ))}
              </div>
              <span className="ajuda">Seu time só joga contra times da mesma modalidade.</span>
            </fieldset>
          )}
        </Bloco>

        <Bloco numero={2} titulo="Onde vocês jogam" descricao="O setor e o bairro de onde o time é.">
          <label className="rotulo">
            Setor
            <select name="zona" className={`campo min-h-12 ${FOCO}`} required defaultValue="norte">
              {SETORES.map((s) => (
                <option key={s.zona} value={s.zona} disabled={!s.inscricoesAbertas}>
                  {s.nome}
                  {s.inscricoesAbertas ? " — inscrições abertas" : " — em breve (lista de interesse)"}
                </option>
              ))}
            </select>
            <span className="ajuda block">
              Hoje, só o Setor Norte está com inscrição aberta. Para os outros, a lista de interesse é no Instagram
              @ligametropole.
            </span>
          </label>
          <label className="rotulo">
            Bairro <span className="font-normal text-suave">(opcional)</span>
            <input
              name="bairro"
              className={`campo min-h-12 ${FOCO}`}
              maxLength={60}
              autoComplete="address-level3"
              placeholder="Ex.: Vila Medeiros"
            />
            <span className="ajuda block">O bairro onde o time costuma jogar.</span>
          </label>
        </Bloco>

        <Bloco
          numero={3}
          titulo="O campo de vocês"
          descricao="Isso define se o time entra como mandante, misto ou visitante."
        >
          <fieldset className="flex flex-col gap-2.5">
            <legend className="rotulo">Com que frequência vocês têm campo para jogar em casa?</legend>
            {OPCOES_MANDO.map((o) => (
              <label key={o.valor} className={`group flex min-h-[4.5rem] items-center gap-3.5 ${OPCAO}`}>
                <input type="radio" name="mandos" value={o.valor} required className="size-5 shrink-0 accent-azul" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{o.titulo}</span>
                  <span className="mt-0.5 block text-sm leading-snug text-suave">{o.descricao}</span>
                </span>
                <span className="selo shrink-0 text-suave group-has-[:checked]:border-azul-claro group-has-[:checked]:text-azul-claro">
                  {o.tipo}
                </span>
              </label>
            ))}
            <span className="ajuda">
              Mandante e misto ficam no ranking de mandantes. Visitante tem ranking próprio.
            </span>
          </fieldset>
        </Bloco>

        <section aria-labelledby="depois-de-enviar" className="rounded-2xl border border-linha bg-painel-2 p-4 sm:p-5">
          <h2 id="depois-de-enviar" className="text-2xl font-bold">
            Depois que você enviar
          </h2>
          <ol className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-suave">
            <li className="flex gap-2.5">
              <span aria-hidden="true" className="font-display text-base leading-snug font-bold text-azul-claro">
                1.
              </span>
              A Liga confere os dados e aprova a inscrição do time.
            </li>
            <li className="flex gap-2.5">
              <span aria-hidden="true" className="font-display text-base leading-snug font-bold text-azul-claro">
                2.
              </span>
              Entrando até 28/02/2027, seu time é Time Fundador e não paga inscrição.
            </li>
            <li className="flex gap-2.5">
              <span aria-hidden="true" className="font-display text-base leading-snug font-bold text-azul-claro">
                3.
              </span>
              A mensalidade é de R$ {MENSALIDADE_2027} por time em 2027 e começa em {PRIMEIRA_MENSALIDADE}. A temporada
              abre em 07/03/2027.
            </li>
          </ol>
        </section>

        <BotaoEnviar>Enviar inscrição do time</BotaoEnviar>
      </Formulario>
    </div>
  );
}
