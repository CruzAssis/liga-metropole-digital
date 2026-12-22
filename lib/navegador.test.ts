import { describe, expect, test } from "vitest";
import { navegadorDeAplicativo } from "./navegador";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A155M";

describe("navegador embutido em aplicativo", () => {
  test.each([
    ["Instagram no Android", `${ANDROID}; wv) AppleWebKit/537.36 Version/4.0 Chrome/130.0 Mobile Safari/537.36 Instagram 350.0`],
    ["Instagram no iPhone", `${IPHONE} Mobile/15E148 Instagram 350.0.0`],
    ["Facebook no iPhone", `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]`],
    ["TikTok", `${ANDROID}; wv) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 musical_ly_2024`],
    ["WebView qualquer do Android", `${ANDROID} Build/UP1A; wv) AppleWebKit/537.36 Version/4.0 Chrome/130.0 Mobile Safari/537.36`],
  ])("%s é embutido", (_, ua) => expect(navegadorDeAplicativo(ua)).toBe(true));

  test.each([
    ["Chrome no Android", `${ANDROID}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36`],
    ["Safari no iPhone", `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`],
    ["Chrome no iPhone", `${IPHONE} CriOS/130.0 Mobile/15E148 Safari/604.1`],
    ["Chrome no computador", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36"],
    ["Samsung Internet", `${ANDROID}) AppleWebKit/537.36 SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36`],
    ["sem identificação", ""],
  ])("%s não é", (_, ua) => expect(navegadorDeAplicativo(ua)).toBe(false));
});
