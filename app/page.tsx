import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { falarComALiga, LISTA_DE_INTERESSE } from "@/lib/contato";
import { MODALIDADES, modalidadeDe, modalidadeInvalida } from "@/lib/modalidades";
import { FIM_PROMOCAO_FUNDADORES, MENSALIDADE_2027 } from "@/lib/regras";
import { SETORES } from "@/lib/setores";

const PASSOS = [
  {
    titulo: "Inscreva o time",
    texto:
      "As inscrições estão abertas no Setor Norte. Escolha a modalidade e diga com que frequência vocês têm o campo ou a quadra. Isso define se o time é mandante, misto ou visitante.",
  },
  {
    titulo: "Marque os jogos",
    texto:
      "Registre o jogo que já ia acontecer ou desafie um time da Liga. O outro diretor aceita pelo celular e o jogo fica marcado.",
  },
  {
    titulo: "Check-in e placar",
    texto: "Uma foto no campo, o placar do mandante e a confirmação do visitante. Jogo confirmado é ponto no ranking.",
  },
];

const TIPOS = [
  {
    nome: "Mandante",
    selo: "Ranking de mandantes",
    texto: "Tem o campo ou a quadra toda semana e recebe os jogos em casa.",
  },
  {
    nome: "Misto",
    selo: "Ranking de mandantes",
    texto:
      "Divide o campo ou a quadra com outro time e joga em casa semana sim, semana não. Pode entrar sozinho ou mesclar os dois times — nos dois casos, joga como mandante.",
  },
  {
    nome: "Visitante",
    selo: "Ranking de visitantes",
    texto: "Não tem campo nem quadra e joga sempre fora. Tem o próprio ranking, separado do dos mandantes.",
  },
];

const CALENDARIO = [
  { quando: "Até 28/02/2027", oque: "Promoção Times Fundadores: sem inscrição e sem limite de inscritos" },
  { quando: "07/03/2027", oque: "Abertura da temporada 2027" },
  { quando: "Mar a out", oque: "1ª fase: todo jogo da Liga vale ponto" },
  {
    quando: "Novembro",
    oque: "2ª fase: mata-mata em cada ranking — os 8 primeiros (12 a 47 times) ou os 16 melhores (48 ou mais)",
  },
  { quando: "Dezembro", oque: "Final do setor (mandante x visitante) e Copa Metrópole SP entre os campeões" },
];

const DUVIDAS = [
  {
    pergunta: "Quanto custa?",
    resposta: `R$ ${MENSALIDADE_2027} por mês por time em 2027. Quem se inscreve até 28/02/2027 não paga inscrição. A mensalidade é do time, não de cada jogador.`,
  },
  {
    pergunta: "Quem cuida do campo e da arbitragem?",
    resposta:
      "O time da casa recebe no campo ou na quadra dele. Na 1ª fase, a arbitragem é combinada entre os dois times. A Liga cuida do ranking, dos placares e das disputas.",
  },
  {
    pergunta: "E se o outro time não aparecer?",
    resposta: "É W.O.: quem faltou perde por 3 a 0 e ainda perde 1 ponto no ranking.",
  },
  {
    pergunta: "Meu time já joga outro campeonato. Pode entrar?",
    resposta: "Pode. A Liga não pede exclusividade.",
  },
  {
    pergunta: "Precisa baixar aplicativo?",
    resposta: "Não. Abre no navegador do celular, e dá para colocar o atalho na tela inicial.",
  },
];

type Props = { searchParams: Promise<{ modalidade?: string | string[] }> };

export default async function Inicio({ searchParams }: Props) {
  const parametroModalidade = (await searchParams).modalidade;
  if (modalidadeInvalida(parametroModalidade)) redirect("/");
  const modalidade = modalidadeDe(parametroModalidade);
  const prazo = new Date(`${FIM_PROMOCAO_FUNDADORES}T23:59:59-03:00`).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });

  const fatos = [
    { valor: `R$ ${MENSALIDADE_2027}`, rotulo: "por time, por mês, em 2027" },
    { valor: "28/02/2027", rotulo: "fundador entra sem pagar inscrição" },
    { valor: "07/03/2027", rotulo: "abertura da temporada" },
    { valor: "Sem limite", rotulo: "de times inscritos" },
  ];

  return (
    <div className="flex flex-col gap-16 py-6 sm:gap-20 sm:py-10">
      {/* ---------------- Hero ---------------- */}
      <section className="relative isolate overflow-hidden rounded-painel border border-linha bg-painel shadow-elevado">
        {/* No celular a foto fica só no alto, com os rostos livres; o texto começa embaixo dela. */}
        <div className="absolute inset-x-0 top-0 h-80 sm:inset-0 sm:h-auto">
          <Image
            src="/img/home-topo.jpg"
            alt=""
            fill
            priority
            sizes="(max-width: 639px) 610px, (max-width: 1152px) 100vw, 1152px"
            className="object-cover object-[88%_top] sm:object-right"
          />
        </div>
        {/* Véu escuro para leitura: sólido sob o texto, abre para a foto */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,13,20,0.96)_0%,rgba(9,13,20,0.88)_52%,rgba(9,13,20,0.35)_78%,rgba(9,13,20,0.15)_100%)] max-sm:bg-[linear-gradient(180deg,rgba(9,13,20,0)_0,rgba(9,13,20,0.15)_130px,rgba(9,13,20,0.9)_235px,#090d14_310px)]"
        />
        <div className="relative flex max-w-2xl flex-col gap-5 px-5 pt-56 pb-8 sm:px-10 sm:py-16">
          <p className="flex flex-wrap items-center gap-2">
            <span className="selo selo-verde">
              <span className="selo-ponto" aria-hidden="true" />
              Inscrições abertas · Setor Norte
            </span>
            <span className="selo text-suave">Campo · Fut 7 · Salão</span>
          </p>
          <h1 className="text-5xl font-bold sm:text-7xl">
            Seu jogo valendo <span className="text-azul-claro">ponto</span> o ano todo.
          </h1>
          <p className="max-w-xl text-lg text-suave">
            A várzea de São Paulo oficializada: todo jogo entre times da Liga conta no ranking do seu setor — inclusive
            contra times de outros setores. Mandantes e visitantes têm rankings próprios, com mata-mata e final no fim
            do ano.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/app/inscrever" className="botao botao-grande">
              Inscrever meu time
            </Link>
            <Link href="#setores" className="botao-secundario botao-grande">
              Ver os rankings
            </Link>
          </div>
          <p className="text-sm text-suave">
            R$ {MENSALIDADE_2027}/mês por time · fundador sem inscrição até {prazo} · sem limite de inscritos.
          </p>
          <p className="text-sm text-suave">
            É jogador ou torcedor?{" "}
            <Link
              href="/entrar?modo=cadastro&tipo=jogador"
              className="font-semibold text-azul-claro hover:text-texto hover:underline"
            >
              Entrar como jogador
            </Link>{" "}
            ou{" "}
            <Link
              href="/entrar?modo=cadastro&tipo=torcedor"
              className="font-semibold text-azul-claro hover:text-texto hover:underline"
            >
              como torcedor
            </Link>
            .
          </p>
        </div>
      </section>

      {/* ---------------- Faixa de fatos ---------------- */}
      <section aria-label="Resumo da temporada 2027" className="-mt-8 sm:-mt-12">
        <ul className="faixa-fatos">
          {fatos.map((fato, i) => (
            <li
              key={fato.rotulo}
              className={`fato ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} ${i > 0 ? "lg:border-l" : ""}`}
            >
              <p className="fato-valor">{fato.valor}</p>
              <p className="fato-rotulo">{fato.rotulo}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Setores e rankings ---------------- */}
      <section id="setores" className="secao">
        <p className="olho">Cinco setores, dez rankings por modalidade</p>
        <h2 className="titulo-secao mt-2">Setores e rankings</h2>
        <p className="subtitulo-secao">
          Cada setor tem um ranking de mandantes e um de visitantes em cada modalidade. As inscrições estão abertas
          agora só para o <strong className="text-texto">Setor Norte</strong>; Sul, Leste, Oeste e Guarulhos entram em
          breve — deixe seu nome na lista de interesse.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Modalidade dos rankings">
          <span className="text-sm font-medium text-suave">Modalidade:</span>
          {MODALIDADES.map((m) => {
            const ativa = m.slug === modalidade;
            return (
              <Link
                key={m.slug}
                href={`/?modalidade=${m.slug}#setores`}
                aria-current={ativa ? "true" : undefined}
                className={
                  ativa
                    ? "inline-flex min-h-11 items-center rounded-full bg-azul px-4 py-2 font-semibold text-white"
                    : "inline-flex min-h-11 items-center rounded-full border border-linha bg-painel-2 px-4 py-2 font-semibold text-suave transition hover:border-azul-claro hover:text-texto"
                }
              >
                {m.nome}
              </Link>
            );
          })}
        </div>

        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {SETORES.map((s) => (
            <li
              key={s.slug}
              className={`cartao flex flex-col gap-3 ${s.inscricoesAbertas ? "cartao-destaque lg:col-span-1" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-2xl font-bold">{s.nome}</h3>
                {s.inscricoesAbertas ? (
                  <span className="selo selo-verde">
                    <span className="selo-ponto" aria-hidden="true" />
                    Aberto
                  </span>
                ) : (
                  <span className="selo text-suave">Em breve</span>
                )}
              </div>
              <p className="text-sm text-suave">
                {s.inscricoesAbertas
                  ? "Inscrições abertas, sem limite de times. Entre como fundador até 28/02/2027."
                  : "Ainda não abriu. Entre na lista de interesse e a gente avisa."}
              </p>
              <div className="mt-auto flex flex-col gap-1">
                {s.inscricoesAbertas ? (
                  <Link href="/app/inscrever" className="botao w-full px-4">
                    Inscrever meu time
                  </Link>
                ) : (
                  <a
                    href={LISTA_DE_INTERESSE}
                    target="_blank"
                    rel="noreferrer"
                    className="botao-secundario w-full px-4"
                  >
                    Lista de interesse
                  </a>
                )}
                <Link
                  href={modalidade === "campo" ? `/setores/${s.slug}` : `/setores/${s.slug}?modalidade=${modalidade}`}
                  className="botao-fantasma w-full px-4"
                >
                  Ver ranking de {MODALIDADES.find((m) => m.slug === modalidade)?.nome.toLowerCase()} →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Modalidades ---------------- */}
      <section id="modalidades" className="secao">
        <p className="olho">Mesma regra, mesmo calendário</p>
        <h2 className="titulo-secao mt-2">Três modalidades</h2>
        <p className="subtitulo-secao">
          Um time só enfrenta times da mesma modalidade, e cada modalidade tem seus rankings de mandantes e visitantes
          em cada setor.
        </p>
        <ul className="mt-6 grid gap-3 md:grid-cols-3">
          {MODALIDADES.map((m) => (
            <li key={m.slug} className="cartao flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-3xl font-bold">{m.nome}</h3>
                <span className="selo selo-azul">{m.detalhe}</span>
              </div>
              <p className="text-suave">
                Mandante é quem tem {m.lugar === "campo" ? "o campo" : "horário fixo na quadra"} toda semana. Jogos{" "}
                {m.quando}.
              </p>
              <Link
                href={`/?modalidade=${m.slug}#setores`}
                className="mt-auto inline-flex min-h-11 items-center font-semibold text-azul-claro hover:text-texto hover:underline"
              >
                Ver rankings de {m.nome.toLowerCase()} →
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Como funciona ---------------- */}
      <section id="como-funciona" className="secao">
        <p className="olho">Sem burocracia</p>
        <h2 className="titulo-secao mt-2">Como funciona</h2>
        <ol className="mt-6 grid gap-3 md:grid-cols-3">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className="cartao relative overflow-hidden">
              <span aria-hidden="true" className="font-display text-6xl leading-none font-bold text-azul/25">
                {i + 1}
              </span>
              <h3 className="mt-2 text-2xl font-bold">{p.titulo}</h3>
              <p className="mt-2 text-suave">{p.texto}</p>
            </li>
          ))}
        </ol>

        <h3 className="mt-10 text-2xl font-bold">Três tipos de time</h3>
        <p className="subtitulo-secao">
          O que define o tipo é a frequência com que vocês têm o campo ou a quadra. Mandante e misto jogam no ranking de
          mandantes; visitante tem ranking próprio.
        </p>
        <ul className="mt-5 grid gap-3 md:grid-cols-3">
          {TIPOS.map((t) => (
            <li key={t.nome} className={`cartao flex flex-col gap-2 ${t.nome === "Misto" ? "cartao-destaque" : ""}`}>
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-display text-2xl font-bold uppercase">{t.nome}</h4>
                <span className="selo text-suave">{t.selo}</span>
              </div>
              <p className="text-suave">{t.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------- Calendário ---------------- */}
      <section id="calendario" className="secao">
        <p className="olho">Temporada 2027</p>
        <h2 className="titulo-secao mt-2">Calendário</h2>
        <ol className="mt-6 overflow-hidden rounded-cartao border border-linha bg-painel shadow-cartao">
          {CALENDARIO.map((c, i) => (
            <li
              key={c.quando}
              className={`flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-6 ${i > 0 ? "border-t border-linha" : ""}`}
            >
              <span className="w-36 shrink-0 font-display text-xl font-bold whitespace-nowrap text-azul-claro uppercase tabular-nums">
                {c.quando}
              </span>
              <span className="text-suave">{c.oque}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------------- Dúvidas ---------------- */}
      <section id="duvidas" className="secao">
        <p className="olho">Antes de inscrever</p>
        <h2 className="titulo-secao mt-2">Dúvidas</h2>
        <div className="mt-6 overflow-hidden rounded-cartao border border-linha bg-painel shadow-cartao">
          {DUVIDAS.map((d, i) => (
            <details key={d.pergunta} className={`group px-5 ${i > 0 ? "border-t border-linha" : ""}`}>
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                {d.pergunta}
                <span aria-hidden="true" className="text-xl text-azul-claro transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="max-w-3xl pb-5 text-suave">{d.resposta}</p>
            </details>
          ))}
        </div>
        <div className="mt-4">
          <BotaoWhatsapp href={falarComALiga("Oi! Vim pelo site da Liga Metrópole e tenho uma dúvida: ")}>
            Perguntar no WhatsApp
          </BotaoWhatsapp>
        </div>
      </section>

      {/* ---------------- Fundadores + fechamento ---------------- */}
      <section id="fundadores" className="secao relative isolate overflow-hidden rounded-painel bg-azul shadow-elevado">
        <Image
          src="/img/lm-shield.png"
          alt=""
          width={512}
          height={512}
          className="pointer-events-none absolute -right-16 -bottom-24 w-72 opacity-15 select-none sm:w-96"
        />
        <div className="relative flex flex-col gap-5 px-5 py-10 sm:px-10 sm:py-14">
          <p className="text-sm font-semibold tracking-widest text-white/80 uppercase">Times Fundadores</p>
          <h2 className="max-w-xl text-4xl font-bold sm:text-5xl">Entre até {prazo} e não pague inscrição.</h2>
          <p className="max-w-2xl text-lg text-white/90">
            Quem entra no prazo é Time Fundador: paga só a mensalidade de R$ {MENSALIDADE_2027}/mês, ganha selo
            permanente e, se tiver campo ou quadra, a placa oficial da Liga. Sem limite de inscritos — as inscrições
            estão abertas para o Setor Norte.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/app/inscrever" className="botao-claro botao-grande">
              Inscrever meu time no Norte
            </Link>
            <a
              href={LISTA_DE_INTERESSE}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-13 items-center justify-center gap-2 rounded-controle border border-white/60 px-7 py-3.5 text-lg font-semibold text-white transition hover:bg-white/10"
            >
              Outro setor? Lista de interesse
            </a>
          </div>
          <p className="text-sm text-white/80">
            Abertura da temporada em 07/03/2027 · campo, fut 7 e salão · rankings separados de mandantes e visitantes.
          </p>
        </div>
      </section>
    </div>
  );
}
