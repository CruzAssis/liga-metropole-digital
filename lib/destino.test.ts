import { describe, expect, it } from "vitest";
import { destinoSeguro } from "./destino";

describe("para onde ir depois de entrar", () => {
  it("mantém caminho interno, com o código do convite", () => {
    expect(destinoSeguro("/app/jogador?codigo=VF72A6TG")).toBe("/app/jogador?codigo=VF72A6TG");
    expect(destinoSeguro("/jogos/abc#craque")).toBe("/jogos/abc#craque");
  });

  it("não sai do site", () => {
    const fora = [
      "https://golpe.com",
      "//golpe.com",
      "/\\golpe.com",
      "/\t/golpe.com",
      "/.//golpe.com",
      "javascript:alert(1)",
      "",
      null,
      undefined,
    ];
    for (const valor of fora) expect(destinoSeguro(valor)).toBe("/app");
  });
});
