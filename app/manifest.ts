import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "QTools — Quick, Private, & Tactile Media Utilities",
    short_name: "QTools",
    description:
      "Hapus background AI, konversi gambar massal, kompres ukuran file, dan olah PDF secara instan 100% di browser Anda.",
    start_url: "/",
    display: "standalone",
    background_color: "#EEF2FF",
    theme_color: "#6366F1",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
