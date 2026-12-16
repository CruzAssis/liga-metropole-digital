import type { Metadata } from "next";

export const metadata: Metadata = { title: "Política de Privacidade" };

const SECOES = [
  {
    titulo: "Dados que coletamos",
    texto:
      "Dados da conta (nome e e-mail), dados do time (nome, setor, bairro, modalidade e tipo), elenco informado pelo diretor, jogos, placares, fotos de check-in e votos de craque do jogo. Não pedimos dados de pagamento neste aplicativo.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Para operar a Liga: montar rankings, marcar e confirmar jogos, avisar sobre partidas e resultados e mostrar as páginas públicas de ranking com nome do time, setor e números esportivos. Nome e e-mail de diretores, jogadores e torcedores não aparecem nas páginas públicas.",
  },
  {
    titulo: "Compartilhamento",
    texto:
      "Usamos fornecedores de infraestrutura (hospedagem e banco de dados) apenas para operar o serviço. Não vendemos dados pessoais nem compartilhamos para publicidade de terceiros.",
  },
  {
    titulo: "Seus direitos",
    texto:
      "Você pode pedir acesso, correção ou exclusão dos seus dados pessoais pelos canais oficiais da Liga. A exclusão da conta remove seus dados de acesso; registros esportivos já consolidados no ranking podem ser mantidos de forma agregada para preservar o histórico da competição.",
  },
  {
    titulo: "Segurança",
    texto:
      "O acesso é protegido por login e por regras de permissão no banco de dados: cada conta só vê e altera o que é dela, e as páginas públicas mostram apenas dados esportivos dos times aprovados.",
  },
];

export default function PaginaPrivacidade() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-12">
      <h1 className="text-3xl font-bold">Política de Privacidade</h1>
      {SECOES.map((s) => (
        <section key={s.titulo}>
          <h2 className="text-xl font-bold">{s.titulo}</h2>
          <p className="mt-2 text-suave">{s.texto}</p>
        </section>
      ))}
      <p className="text-sm text-suave">
        Dúvidas: fale com a Liga pelo Instagram{" "}
        <a href="https://www.instagram.com/ligametropole" target="_blank" rel="noreferrer" className="text-azul-claro hover:underline">
          @ligametropole
        </a>
        .
      </p>
    </div>
  );
}
