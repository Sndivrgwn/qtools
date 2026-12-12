import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Background Remover Gratis & Privat | QTools",
  description:
    "Hapus latar belakang foto otomatis dengan AI lokal di browser, ganti warna pas foto merah/biru, crop 2x3/3x4/4x6, dan unduh PNG tanpa kirim file ke server.",
};

export default function RemoveBgLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
