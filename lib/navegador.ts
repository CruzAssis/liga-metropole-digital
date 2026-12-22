/**
 * O Google recusa login dentro do navegador embutido de outro aplicativo (Instagram, Facebook, TikTok): a pessoa cai
 * num erro 403. É por ali que chega quem toca no link da bio, então nesses casos a tela oferece só e-mail e senha.
 */
export function navegadorDeAplicativo(agente: string | null | undefined): boolean {
  const ua = agente ?? "";
  if (/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Snapchat|Pinterest\//i.test(ua)) return true;
  if (/Android/.test(ua) && /; wv\)/.test(ua)) return true;
  // No iPhone, todo navegador de verdade traz "Safari/"; o embutido, não.
  return /iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua);
}
