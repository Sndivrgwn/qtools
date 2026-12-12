import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Smart Image Compressor (Target KB & Resize) | QTools",
  description:
    "Kompres gambar JPG, PNG, dan WebP di bawah 500 KB atau 200 KB secara lokal di browser dengan slider kualitas, pratinjau Before/After, dan unduh ZIP.",
};

export default function ImageCompressorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
