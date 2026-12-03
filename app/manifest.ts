import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Ma, Ano Ulam?",
    short_name: "Ano Ulam?",
    lang: "fil",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fff9ee",
    theme_color: "#f59e0b",
    icons: [
      { src: "/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
