import Image from "next/image";
import Link from "next/link";
import { BotaoWhatsapp } from "@/components/BotaoWhatsapp";
import { falarComALiga, LISTA_DE_INTERESSE } from "@/lib/contato";
import { FIM_PROMOCAO_FUNDADORES, MENSALIDADE_2027, PRIMEIRA_MENSALIDADE } from "@/lib/regras";
import { SETORES } from "@/lib/setores";

const ABERTOS = SETORES.filter((s) => s.inscricoesAbertas);
const FECHADOS = SETORES.filter((s) => !s.inscricoesAbertas).map((s) => s.nome);
/** ["Sul", "Leste", "Oeste"] vira "Sul, Leste e Oeste". */
const emLista = (nomes: string[]) =>
  nomes.length < 2 ? nomes.join("") : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;

const PASSOS = [
  {
    titulo: "Inscreva o time",
    texto:
      "As inscrições estão abertas para time de campo da Zona Norte. Diga com que frequência vocês têm o campo: isso define se o time é mandante, misto ou visitante.",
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
    texto: "Tem campo toda semana e recebe os jogos em casa.",
  },
  {
    nome: "Misto",
    selo: "Ranking de mandantes",
    texto:
      "Divide o campo com outro time e joga em casa semana sim, semana não. Pode entrar sozinho ou juntar os dois times num só; nos dois casos, joga como mandante.",
  },
  {
    nome: "Visitante",
    selo: "Ranking de visitantes",
    texto: "Não tem campo e joga sempre fora. Tem o próprio ranking, separado do dos mandantes.",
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
  { quando: "Dezembro", oque: "Final do setor: campeão dos mandantes x campeão dos visitantes" },
];

const DUVIDAS: { pergunta: string; resposta: string; link?: { href: string; texto: string } }[] = [
  {
    pergunta: "Quanto custa?",
    resposta: `R$ ${MENSALIDADE_2027} por mês por time em 2027, o primeiro ano da Liga. A cobrança começa em ${PRIMEIRA_MENSALIDADE}, e quem se inscreve até 28/02/2027 não paga inscrição. A mensalidade é do time, não de cada jogador.`,
  },
  {
    pergunta: "Quem cuida do campo e da arbitragem?",
    resposta:
      "O time da casa recebe no campo dele. Na 1ª fase, a arbitragem é combinada entre os dois times. A Liga cuida do ranking, dos placares e das disputas.",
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
    pergunta: "Meu time é de fut 7, de salão ou de outra região. Pode entrar?",
    resposta:
      "Por enquanto, não. A Liga começa pelo futebol de campo, na Zona Norte. Entre na lista de interesse e a gente avisa quando abrir para o seu time.",
    link: { href: LISTA_DE_INTERESSE, texto: "Entrar na lista de interesse" },
  },
  {
    pergunta: "Precisa baixar aplicativo?",
    resposta: "Não. Abre no navegador do celular, e dá para colocar o atalho na tela inicial.",
  },
];

export default function Inicio() {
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
              Inscrições abertas · Zona Norte
            </span>
            <span className="selo text-suave">Futebol de campo</span>
          </p>
          <h1 className="text-5xl font-bold sm:text-7xl">
            Seu jogo valendo <span className="text-azul-claro">ponto</span> o ano todo.
          </h1>
          <p className="max-w-xl text-lg text-suave">
            A liga dos times de campo da Zona Norte. Todo jogo entre times inscritos conta no ranking: um para quem tem
            campo, outro para quem joga fora. No fim do ano, tem mata-mata e final.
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
        <p className="olho">Começa pela Zona Norte</p>
        <h2 className="titulo-secao mt-2">Setores e rankings</h2>
        <p className="subtitulo-secao">
          Cada setor tem um ranking de mandantes e um de visitantes. As inscrições estão abertas agora só para time de
          campo do <strong className="text-texto">Setor Norte</strong>.
        </p>

        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {ABERTOS.map((s) => (
            <li key={s.slug} className="cartao cartao-destaque flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-2xl font-bold">{s.nome}</h3>
                <span className="selo selo-verde">
                  <span className="selo-ponto" aria-hidden="true" />
                  Aberto
                </span>
              </div>
              <p className="text-sm text-suave">
                Inscrições abertas, sem limite de times. Entre como fundador até 28/02/2027.
              </p>
              <div className="mt-auto flex flex-col gap-1">
                <Link href="/app/inscrever" className="botao w-full px-4">
                  Inscrever meu time
                </Link>
                <Link href={`/setores/${s.slug}`} className="botao-fantasma w-full px-4">
                  Ver ranking →
                </Link>
              </div>
            </li>
          ))}
          {FECHADOS.length > 0 && (
            <li className="cartao flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-2xl font-bold">{emLista(FECHADOS)}</h3>
                <span className="selo shrink-0 text-suave">Em breve</span>
              </div>
              <p className="text-sm text-suave">
                Ainda não abriram. Entre na lista de interesse e a gente avisa quando abrir o seu.
              </p>
              <div className="mt-auto">
                <a
                  href={LISTA_DE_INTERESSE}
                  target="_blank"
                  rel="noreferrer"
                  className="botao-secundario w-full px-4"
                >
                  Entrar na lista de interesse
                </a>
              </div>
            </li>
          )}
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
          O que define o tipo é a frequência com que vocês têm o campo. Mandante e misto jogam no ranking de mandantes;
          visitante tem ranking próprio.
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
              <p className={`max-w-3xl text-suave ${d.link ? "" : "pb-5"}`}>{d.resposta}</p>
              {d.link && (
                <a
                  href={d.link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="mb-3 inline-flex min-h-11 items-center font-semibold text-azul-claro hover:text-texto hover:underline"
                >
                  {d.link.texto} ↗
                </a>
              )}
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
            Quem entra no prazo é Time Fundador: paga só a mensalidade, R$ {MENSALIDADE_2027} por mês em 2027, e fica
            com o selo permanente. Sem limite de inscritos, para time de campo da Zona Norte.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/app/inscrever" className="botao-claro botao-grande">
              Inscrever meu time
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
            Abertura da temporada em 07/03/2027 · futebol de campo · rankings separados de mandantes e visitantes.
          </p>
        </div>
      </section>
    </div>
  );
}
