import { describe, expect, it } from "vitest";
import { AVISO, espera, primeiroNome, resultadoDoJogo, separarJogos } from "./organizacao";
import type { JogoDaLiga, TimeDaLiga } from "./tipos";

const AGORA = new Date("2027-04-11T15:00:00-03:00"); // domingo

function jogo(parcial: Partial<JogoDaLiga>): JogoDaLiga {
  return {
    match_id: "j1",
    status: "scheduled",
    quando: "2027-04-11T09:00:00-03:00",
    local: null,
    modalidade: "campo",
    vale_ponto: true,
    casa_nome: "Casa FC",
    casa_whatsapp: null,
    fora_nome: "Fora EC",
    fora_whatsapp: null,
    gols_casa: null,
    gols_fora: null,
    checkin_em: null,
    foto: null,
    lat: null,
    lng: null,
    placar_em: null,
    contestado_em: null,
    motivo: null,
    ...parcial,
  };
}

function grupo(parcial: Partial<JogoDaLiga>) {
  const grupos = separarJogos([jogo(parcial)], AGORA);
  return Object.entries(grupos)
    .filter(([, lista]) => lista.length)
    .map(([nome]) => nome);
}

describe("jogos no painel da organização", () => {
  it("cada jogo aparece em um grupo só", () => {
    expect(grupo({ status: "disputed" })).toEqual(["disputas"]);
    expect(grupo({ status: "awaiting_confirmation" })).toEqual(["andamento"]);
    expect(grupo({ status: "confirmed" })).toEqual(["encerrados"]);
    expect(grupo({ status: "wo_visitor" })).toEqual(["encerrados"]);
  });

  it("marcado sem check-in só vira pendência 6 horas depois do horário", () => {
    expect(grupo({ quando: "2027-04-11T09:30:00-03:00" })).toEqual(["andamento"]);
    expect(grupo({ quando: "2027-04-11T08:30:00-03:00" })).toEqual(["semDesfecho"]);
    expect(grupo({ quando: "2027-04-18T09:00:00-03:00" })).toEqual(["andamento"]);
  });

  it("com check-in, o mandante tem até o dia seguinte para lançar o placar", () => {
    expect(grupo({ status: "live", quando: "2027-04-10T16:00:00-03:00" })).toEqual(["andamento"]);
    expect(grupo({ status: "live", quando: "2027-04-10T14:00:00-03:00" })).toEqual(["semDesfecho"]);
  });

  it("convite vencido some da lista", () => {
    expect(grupo({ status: "proposed", quando: "2027-04-18T09:00:00-03:00" })).toEqual(["convites"]);
    expect(grupo({ status: "proposed" })).toEqual([]);
  });

  it("escreve o resultado do jeito que os times leem", () => {
    expect(resultadoDoJogo(jogo({ status: "confirmed", gols_casa: 2, gols_fora: 2 }))).toBe("Casa FC 2 x 2 Fora EC");
    expect(resultadoDoJogo(jogo({ status: "wo_host" }))).toBe("W.O. do Casa FC: vitória do Fora EC por 3 a 0");
    expect(resultadoDoJogo(jogo({ status: "wo_visitor" }))).toBe("W.O. do Fora EC: vitória do Casa FC por 3 a 0");
  });
});

describe("avisos da organização", () => {
  const time = {
    nome: "Unidos da Vila",
    modalidade: "campo",
    registration_type: "mixed",
    diretor: "Carlos Silva",
    motivo: "faltou o bairro",
  } as TimeDaLiga;

  it("chama o diretor pelo primeiro nome", () => {
    expect(primeiroNome("  Carlos  Silva ")).toBe("Carlos");
    expect(AVISO.recebida(time)).toContain("Oi, Carlos! Aqui é da Liga Metrópole SP");
    expect(AVISO.recebida(time)).toContain("Unidos da Vila (Campo, misto)");
    expect(AVISO.recusado(time)).toContain("faltou o bairro");
    expect(AVISO.aprovado({ ...time, diretor: null })).toMatch(/^Oi! O Unidos da Vila está aprovado/);
  });

  it("conta os dias de espera", () => {
    expect(espera("2027-04-11T08:00:00-03:00", AGORA)).toBe("chegou hoje");
    expect(espera("2027-04-10T08:00:00-03:00", AGORA)).toBe("esperando há 1 dia");
    expect(espera("2026-08-13T12:00:00-03:00", AGORA)).toBe("esperando há 241 dias");
  });
});
