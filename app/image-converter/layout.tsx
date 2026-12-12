import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Batch Image Converter (PNG, JPG, WebP, AVIF) | QTools",
  description:
    "Konversi hingga 20 gambar sekaligus ke PNG, JPG, WebP, atau AVIF secara instan 100% di browser. Unduh satuan atau langsung sebagai arsip ZIP.",
};

export default function ImageConverterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
