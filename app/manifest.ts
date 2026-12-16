import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Liga Metrópole SP",
    short_name: "Liga Metrópole",
    description: "A várzea de São Paulo valendo ponto o ano todo.",
    start_url: "/app",
    display: "standalone",
    background_color: "#06060f",
    theme_color: "#06060f",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
