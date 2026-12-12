import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quick PDF Utility (Images to PDF, Merge & Split) | QTools",
  description:
    "Ubah kumpulan gambar menjadi PDF, gabungkan beberapa file PDF, atau ekstrak halaman PDF tertentu secara gratis dan 100% privat di browser Anda.",
};

export default function PdfToolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
