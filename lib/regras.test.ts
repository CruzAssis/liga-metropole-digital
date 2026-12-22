import { describe, expect, test } from "vitest";
import {
  chaveamento,
  classificados,
  classificadosPorTamanho,
  confrontosSegundaFase,
  ordenarRanking,
  pontos,
  primeiraDivisaoPorTamanho,
  rankingDoTipo,
  tipoPorMandos,
  type LinhaRanking,
} from "./regras";
import {
  modalidadeComInscricoesAbertas,
  modalidadeDe,
  modalidadeInvalida,
  MODALIDADES_ABERTAS,
  nomeDaModalidade,
} from "./modalidades";
import { setorComInscricoesAbertas } from "./setores";

function linha(nome: string, p: Partial<LinhaRanking> = {}): LinhaRanking {
  const base = { vitorias: 0, empates: 0, derrotas: 0, gols_pro: 0, gols_contra: 0, wo: 0, jogos: 0, fair_play: 0 };
  const l = { ...base, ...p };
  const pts = pontos(l);
  const jogos = l.jogos || l.vitorias + l.empates + l.derrotas;
  return {
    team_id: nome,
    nome,
    ...l,
    jogos,
    saldo: l.gols_pro - l.gols_contra,
    pontos: pts,
    aproveitamento: jogos ? Math.round((1000 * (3 * l.vitorias + l.empates)) / (3 * jogos)) / 10 : 0,
  };
}

describe("tipo de time", () => {
  test("pelo número de vezes por mês com campo ou quadra", () => {
    expect(tipoPorMandos(4)).toBe("mandante");
    expect(tipoPorMandos(3)).toBe("misto");
    expect(tipoPorMandos(2)).toBe("misto");
    expect(tipoPorMandos(1)).toBe("misto");
    expect(tipoPorMandos(0)).toBe("visitante");
    expect(() => tipoPorMandos(5)).toThrow();
  });

  test("misto joga no ranking de mandantes", () => {
    expect(rankingDoTipo("misto")).toBe("mandantes");
    expect(rankingDoTipo("mandante")).toBe("mandantes");
    expect(rankingDoTipo("visitante")).toBe("visitantes");
  });
});

describe("pontos", () => {
  test("3 por vitória, 1 por empate e -1 por W.O.", () => {
    expect(pontos({ vitorias: 2, empates: 1, wo: 0 })).toBe(7);
    expect(pontos({ vitorias: 0, empates: 0, wo: 1 })).toBe(-1);
  });
});

describe("classificação", () => {
  test("8 ou 16 classificados pelo tamanho do ranking", () => {
    expect(classificadosPorTamanho(11)).toBe(0);
    expect(classificadosPorTamanho(12)).toBe(8);
    expect(classificadosPorTamanho(30)).toBe(8);
    expect(classificadosPorTamanho(47)).toBe(8);
    expect(classificadosPorTamanho(48)).toBe(16);
    expect(classificadosPorTamanho(60)).toBe(16);
    expect(classificadosPorTamanho(75)).toBe(16);
    expect(classificadosPorTamanho(200)).toBe(16);
  });

  test("primeira divisão pela tabela aprovada, sem limite de inscritos", () => {
    expect(primeiraDivisaoPorTamanho(0)).toBe(0);
    expect(primeiraDivisaoPorTamanho(11)).toBe(11);
    expect(primeiraDivisaoPorTamanho(12)).toBe(20);
    expect(primeiraDivisaoPorTamanho(29)).toBe(20);
    expect(primeiraDivisaoPorTamanho(30)).toBe(25);
    expect(primeiraDivisaoPorTamanho(47)).toBe(25);
    expect(primeiraDivisaoPorTamanho(48)).toBe(25);
    expect(primeiraDivisaoPorTamanho(50)).toBe(25);
    expect(primeiraDivisaoPorTamanho(51)).toBe(30);
    expect(primeiraDivisaoPorTamanho(120)).toBe(30);
  });

  test("ordem: pontos, aproveitamento, vitórias, saldo", () => {
    const r = ordenarRanking([
      linha("Muitos jogos", { vitorias: 4, derrotas: 6, gols_pro: 10, gols_contra: 12 }),
      linha("Poucos jogos", { vitorias: 4, derrotas: 0, gols_pro: 9, gols_contra: 2 }),
      linha("Empates", { vitorias: 3, empates: 3, gols_pro: 8, gols_contra: 5 }),
    ]);
    // os três têm 12 pontos; desempata o aproveitamento
    expect(r.map((l) => l.nome)).toEqual(["Poucos jogos", "Empates", "Muitos jogos"]);
  });

  test("só entra quem cumpriu 6 jogos", () => {
    const linhas = Array.from({ length: 30 }, (_, i) =>
      linha(`Time ${i + 1}`, { vitorias: 30 - i, derrotas: i < 3 ? 0 : 6 }),
    );
    linhas[0] = linha("Time 1", { vitorias: 5 }); // muitos pontos? não: só 5 jogos
    const { vagas, lista, completo } = classificados(linhas);
    expect(vagas).toBe(8);
    expect(completo).toBe(true);
    expect(lista.map((l) => l.nome)).not.toContain("Time 1");
  });
});

describe("chaveamento", () => {
  test("1º x 8º e 1º e 2º só na final", () => {
    expect(chaveamento(8)).toEqual([
      [1, 8],
      [4, 5],
      [2, 7],
      [3, 6],
    ]);
    expect(chaveamento(16)).toEqual([
      [1, 16],
      [8, 9],
      [4, 13],
      [5, 12],
      [2, 15],
      [7, 10],
      [3, 14],
      [6, 11],
    ]);
  });

  test("confrontos montados a partir do ranking", () => {
    const linhas = Array.from({ length: 20 }, (_, i) => linha(`T${i + 1}`, { vitorias: 20 - i, derrotas: 6 }));
    const jogos = confrontosSegundaFase(linhas);
    expect(jogos).toHaveLength(4);
    expect(jogos[0].casa.nome).toBe("T1");
    expect(jogos[0].fora.nome).toBe("T8");
  });
});

describe("modalidades", () => {
  test("parâmetro inválido vira campo", () => {
    expect(modalidadeDe("fut7")).toBe("fut7");
    expect(modalidadeDe(["salao"])).toBe("salao");
    expect(modalidadeDe("futebol")).toBe("campo");
    expect(modalidadeDe(undefined)).toBe("campo");
  });

  test("modalidade inválida é detectada para redirecionar", () => {
    expect(modalidadeInvalida("xyz")).toBe(true);
    expect(modalidadeInvalida("fut7")).toBe(false);
    expect(modalidadeInvalida(undefined)).toBe(false);
    expect(modalidadeInvalida("")).toBe(false);
  });

  test("em 2027, só o campo recebe inscrição", () => {
    expect(MODALIDADES_ABERTAS.map((m) => m.slug)).toEqual(["campo"]);
    expect(modalidadeComInscricoesAbertas("campo")).toBe(true);
    expect(modalidadeComInscricoesAbertas("fut7")).toBe(false);
    expect(modalidadeComInscricoesAbertas("salao")).toBe(false);
    expect(modalidadeComInscricoesAbertas("xyz")).toBe(false);
  });

  test("nome para a tela", () => {
    expect(nomeDaModalidade("salao")).toBe("Salão");
    expect(nomeDaModalidade("fut7")).toBe("Fut 7");
    expect(nomeDaModalidade(null)).toBe("Campo");
  });
});

describe("setores", () => {
  test("inscrições abertas só no Norte", () => {
    expect(setorComInscricoesAbertas("norte")).toBe(true);
    expect(setorComInscricoesAbertas("sul")).toBe(false);
    expect(setorComInscricoesAbertas("leste")).toBe(false);
    expect(setorComInscricoesAbertas("oeste")).toBe(false);
    expect(setorComInscricoesAbertas("guarulhos")).toBe(false);
    expect(setorComInscricoesAbertas(null)).toBe(false);
  });
});
