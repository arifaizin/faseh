import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Faseh — Fasih Bahasa Inggris",
    short_name: "Faseh",
    description: "Latihan speaking, shadowing, dan listening 10 menit sehari bareng Kak Beo.",
    lang: "id",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#17132b",
    theme_color: "#17132b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
