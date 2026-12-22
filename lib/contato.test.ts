import { describe, expect, it } from "vitest";
import { linkWhatsapp, telefoneLegivel } from "./contato";

describe("WhatsApp", () => {
  it("monta o link com o texto pronto", () => {
    expect(linkWhatsapp("Fala! Jogo às 9h?", "(11) 95436-5533")).toBe(
      "https://wa.me/5511954365533?text=Fala!%20Jogo%20%C3%A0s%209h%3F",
    );
  });

  it("não repete o 55 de quem já tem", () => {
    expect(linkWhatsapp("Oi", "5511954365533")).toBe("https://wa.me/5511954365533?text=Oi");
  });

  it("sem número, deixa a pessoa escolher a conversa", () => {
    expect(linkWhatsapp("Oi")).toBe("https://wa.me/?text=Oi");
  });

  it("mostra o número do jeito que se lê", () => {
    expect(telefoneLegivel("5511954365533")).toBe("(11) 95436-5533");
    expect(telefoneLegivel("551129876543")).toBe("(11) 2987-6543");
    expect(telefoneLegivel(null)).toBe("");
  });
});
