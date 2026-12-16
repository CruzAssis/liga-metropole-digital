import Image from "next/image";
import Link from "next/link";
import { supabaseConfigurado } from "@/lib/env";
import { infoDaModalidade, MODALIDADES, modalidadeDe, type Modalidade } from "@/lib/modalidades";
import { FIM_PROMOCAO_FUNDADORES, MENSALIDADE_2027, VAGAS_FUNDADOR } from "@/lib/regras";
import { SETORES } from "@/lib/setores";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { VagasFundador } from "@/lib/tipos";

export const dynamic = "force-dynamic";

async function carregarVagas(modalidade: Modalidade): Promise<VagasFundador[] | null> {
  if (!supabaseConfigurado()) return null;
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("v2_vagas_fundador", { _modalidade: modalidade });
    if (error) return null;
    return (data ?? []) as VagasFundador[];
  } catch {
    return null;
  }
}

function vagasDe(vagas: VagasFundador[] | null, zona: string, tipo: "mandantes" | "visitantes") {
  return vagas?.find((v) => v.zona === zona && v.ranking_tipo === tipo)?.vagas ?? VAGAS_FUNDADOR;
}

const PASSOS = [
  {
    titulo: "Inscreva o time",
    texto: "Escolha a modalidade e o setor e diga com que frequência vocês têm o campo ou a quadra. Isso define se o time é mandante, misto ou visitante.",
  },
  {
    titulo: "Marque os jogos",
    texto: "Registre o jogo que já ia acontecer, desafie um time da Liga ou pegue uma data livre no campo ou na quadra de um mandante.",
  },
  {
    titulo: "Check-in e placar",
    texto: "Uma foto no campo, o placar do mandante e a confirmação do visitante. Jogo confirmado é ponto no ranking.",
  },
];

const TIPOS = [
  { nome: "Mandante", texto: "Tem o campo ou a quadra toda semana. Joga no ranking de mandantes." },
  {
    nome: "Misto",
    texto: "Divide o campo ou a quadra com outro time e joga em casa semana sim, semana não. Também joga no ranking de mandantes.",
  },
  { nome: "Visitante", texto: "Não tem campo nem quadra e joga sempre fora. Tem o próprio ranking de visitantes." },
];

const CALENDARIO = [
  { quando: "Até 28/02", oque: "Promoção Times Fundadores: sem inscrição" },
  { quando: "Mar a out", oque: "1ª fase: todo jogo da Liga vale ponto" },
  { quando: "Novembro", oque: "2ª fase: mata-mata 1º x 8º em cada ranking" },
  { quando: "Dezembro", oque: "Final do setor (mandante x visitante) e Copa Metrópole SP entre os campeões" },
];

type Props = { searchParams: Promise<{ modalidade?: string | string[] }> };

export default async function Inicio({ searchParams }: Props) {
  const modalidade = modalidadeDe((await searchParams).modalidade);
  const info = infoDaModalidade(modalidade);
  const vagas = await carregarVagas(modalidade);
  const prazo = new Date(`${FIM_PROMOCAO_FUNDADORES}T23:59:59-03:00`).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

  return (
    <div className="flex flex-col gap-16 py-10">
      <section className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-5">
          <p className="text-sm font-semibold uppercase tracking-widest text-azul-claro">
            Temporada 2027 · 5 setores · campo, fut 7 e salão
          </p>
          <h1 className="text-5xl font-bold sm:text-6xl">
            A várzea de São Paulo valendo <span className="text-azul">ponto</span> o ano todo.
          </h1>
          <p className="max-w-xl text-lg text-suave">
            Todo jogo entre times da Liga conta no ranking do seu setor, inclusive contra times de outros setores.
            Mandantes e visitantes têm rankings próprios em cada modalidade, e no fim do ano o campeão dos mandantes
            enfrenta o campeão dos visitantes.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/app/inscrever" className="botao">
              Inscrever meu time
            </Link>
            <Link href="/entrar?modo=cadastro&tipo=jogador" className="botao-secundario">
              Sou jogador
            </Link>
            <Link href="/entrar?modo=cadastro&tipo=torcedor" className="botao-secundario">
              Sou torcedor
            </Link>
          </div>
        </div>
        <Image
          src="/img/lm.svg"
          alt="Monograma LM da Liga Metrópole"
          width={240}
          height={190}
          className="mx-auto hidden md:block"
          priority
        />
      </section>

      <section id="fundadores" className="cartao scroll-mt-20 border-t-2 border-t-azul">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Times Fundadores</h2>
            <p className="mt-1 max-w-2xl text-suave">
              Quem entra até {prazo} não paga inscrição, só a mensalidade. São {VAGAS_FUNDADOR} vagas por ranking em
              cada setor e modalidade. Fundador ganha selo permanente e, se tiver campo ou quadra, a placa oficial.
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-azul/40 px-5 py-3 text-center">
            <p className="text-3xl font-bold">R$ {MENSALIDADE_2027}</p>
            <p className="text-sm text-suave">por time, por mês, em 2027</p>
          </div>
        </div>
        <nav aria-label="Modalidade" className="mt-5 flex flex-wrap gap-2">
          {MODALIDADES.map((m) => (
            <Link
              key={m.slug}
              href={m.slug === "campo" ? "/#fundadores" : `/?modalidade=${m.slug}#fundadores`}
              className={m.slug === modalidade ? "selo border-azul bg-azul text-white" : "selo text-suave hover:text-texto"}
            >
              {m.nome}
            </Link>
          ))}
        </nav>
        <table className="mt-3 w-full text-left">
          <caption className="sr-only">Vagas de fundador no {info.nome.toLowerCase()}</caption>
          <thead className="text-xs uppercase tracking-wide text-suave">
            <tr>
              <th className="py-2 font-medium">Setor</th>
              <th className="py-2 text-right font-medium">Vagas de mandante</th>
              <th className="py-2 text-right font-medium">Vagas de visitante</th>
            </tr>
          </thead>
          <tbody>
            {SETORES.map((s) => (
              <tr key={s.slug} className="border-t border-linha">
                <td className="py-3 font-semibold">{s.nome}</td>
                <td className="py-3 text-right text-xl font-bold">{vagasDe(vagas, s.zona, "mandantes")}</td>
                <td className="py-3 text-right text-xl font-bold">{vagasDe(vagas, s.zona, "visitantes")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="setores" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">Rankings por setor</h2>
        <p className="mt-1 text-suave">
          Cada setor tem um ranking de mandantes e um de visitantes em cada modalidade.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-5">
          {SETORES.map((s) => (
            <Link
              key={s.slug}
              href={modalidade === "campo" ? `/setores/${s.slug}` : `/setores/${s.slug}?modalidade=${modalidade}`}
              className="cartao flex items-center justify-between transition hover:border-azul-claro sm:flex-col sm:items-start sm:gap-6"
            >
              <span className="text-lg font-semibold">{s.nome}</span>
              <span className="text-sm text-azul-claro">Ver ranking →</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="modalidades" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">Três modalidades</h2>
        <p className="mt-1 text-suave">
          Mesma regra e mesmo calendário em todas. Um time só enfrenta times da mesma modalidade.
        </p>
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          {MODALIDADES.map((m) => (
            <li key={m.slug} className="cartao">
              <p className="text-lg font-semibold">{m.nome}</p>
              <p className="text-sm text-azul-claro">{m.detalhe}</p>
              <p className="mt-2 text-suave">
                Mandante é quem tem {m.lugar === "campo" ? "o campo" : "horário fixo na quadra"} toda semana. Jogos{" "}
                {m.quando}.
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="como-funciona" className="scroll-mt-20">
        <h2 className="text-2xl font-bold">Como funciona</h2>
        <ol className="mt-5 grid gap-3 md:grid-cols-3">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className="cartao">
              <span className="text-sm font-bold text-azul-claro">Passo {i + 1}</span>
              <h3 className="mt-1 text-lg font-semibold">{p.titulo}</h3>
              <p className="mt-2 text-suave">{p.texto}</p>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold">Três tipos de time</h3>
            <ul className="mt-3 flex flex-col gap-3">
              {TIPOS.map((t) => (
                <li key={t.nome} className="rounded-xl border border-linha p-4">
                  <p className="font-semibold">{t.nome}</p>
                  <p className="text-sm text-suave">{t.texto}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-lg font-semibold">Calendário 2027</h3>
            <ol className="mt-3 flex flex-col gap-3">
              {CALENDARIO.map((c) => (
                <li key={c.quando} className="flex gap-4 rounded-xl border border-linha p-4">
                  <span className="w-24 shrink-0 font-semibold text-azul-claro">{c.quando}</span>
                  <span className="text-suave">{c.oque}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
}
