import type { Metadata } from "next";
import { DuvidasContato } from "@/components/DuvidasContato";

export const metadata: Metadata = { title: "Política de Privacidade" };

const SECOES = [
  {
    titulo: "Dados que coletamos",
    texto:
      "Dados da conta (nome, e-mail e, de quem dirige time, o WhatsApp), dados do time (nome, setor, bairro, modalidade e tipo), apelido e posição de quem entra no elenco, presença nos jogos, placares, avaliações, votos de craque do jogo e, no check-in, a foto do jogo e a localização do celular de quem fez. Não pedimos dados de pagamento neste aplicativo.",
  },
  {
    titulo: "Quem entra com o Google",
    texto:
      "Se você cria a conta com o Google, a Liga recebe dele o seu nome, o seu e-mail e a sua foto de perfil, e usa isso só para criar e identificar a sua conta. A Liga não vê a sua senha do Google nem tem acesso ao seu Gmail, contatos ou arquivos.",
  },
  {
    titulo: "Para que usamos",
    texto:
      "Para operar a Liga: montar rankings, marcar e confirmar jogos, avisar sobre partidas e resultados e mostrar as páginas públicas de ranking com nome do time, setor e números esportivos. O apelido ou o nome de quem está no elenco aparece na votação de craque do jogo. E-mail e WhatsApp não aparecem em página pública.",
  },
  {
    titulo: "Quem vê o WhatsApp do diretor",
    texto:
      "A Liga, para falar com o time, e o diretor de um time com convite ou jogo marcado com o dele, para os dois combinarem o jogo. Mais ninguém.",
  },
  {
    titulo: "Fotos do jogo",
    texto:
      "A foto do check-in prova que o jogo aconteceu e pode ser usada pela Liga para divulgar a rodada. Quem aparece na foto e não quiser essa divulgação pode pedir a retirada pelos canais da Liga.",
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
      <DuvidasContato />
    </div>
  );
}
