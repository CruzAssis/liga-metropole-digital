import type { Metadata } from "next";
import { DuvidasContato } from "@/components/DuvidasContato";

export const metadata: Metadata = { title: "Termos de Uso" };

const SECOES = [
  {
    titulo: "O que é a Liga Metrópole SP",
    texto:
      "A Liga Metrópole SP organiza rankings de futebol amador por setor. Em 2027, começa pelo futebol de campo no Setor Norte. Mandantes e visitantes têm rankings próprios. Todo jogo entre times da Liga, na mesma modalidade, vale ponto no ranking do setor de cada time.",
  },
  {
    titulo: "Conta e inscrição do time",
    texto:
      "Para inscrever um time, o diretor cria uma conta e envia os dados do time. A inscrição passa pela conferência e aprovação da organização. As inscrições estão abertas, por enquanto, apenas para times de campo do Setor Norte, sem limite de inscritos. Time misto pode entrar sozinho ou mesclar com o time com quem divide o campo; nos dois casos, joga no ranking de mandantes.",
  },
  {
    titulo: "Idade",
    texto:
      "O diretor do time precisa ter 18 anos ou mais. Jogador menor de 18 só entra em elenco com autorização do responsável legal, e quem confere isso é o diretor do time.",
  },
  {
    titulo: "Valores",
    texto:
      "A mensalidade é de R$ 99 por time em 2027, o primeiro ano da Liga, com cobrança a partir de março. Quem entra até 28/02/2027 é Time Fundador e não paga inscrição. A abertura da temporada 2027 é em 07/03/2027.",
  },
  {
    titulo: "Jogos, placares e classificação",
    texto:
      "Jogo só vale ponto com check-in e placar confirmado pelos dois times. Vitória vale 3 pontos, empate 1 e W.O. tira 1 ponto. Para o mata-mata, o time precisa de pelo menos 6 jogos: com 12 a 47 times no ranking, classificam os 8 primeiros; com 48 ou mais, os 16 melhores; com menos de 12, não há mata-mata naquele ranking.",
  },
  {
    titulo: "Quem responde pelo jogo",
    texto:
      "Na 1ª fase, quem organiza cada jogo são os dois times: o mandante responde pelo campo, e a arbitragem é combinada entre os dois. A Liga registra o resultado, monta o ranking e decide as disputas de placar.",
  },
  {
    titulo: "Responsabilidades",
    texto:
      "Cada diretor responde pelos dados do seu time, pelo elenco e pelos placares lançados. Informações falsas, placar combinado ou conduta antidesportiva podem levar à perda de pontos e à exclusão do time, após análise da organização. Agressão leva à exclusão.",
  },
  {
    titulo: "Alterações",
    texto:
      "Estes termos podem ser atualizados para acompanhar o regulamento da temporada. Mudanças importantes serão avisadas no aplicativo e nos canais oficiais da Liga.",
  },
];

export default function PaginaTermos() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-12">
      <h1 className="text-3xl font-bold">Termos de Uso</h1>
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
