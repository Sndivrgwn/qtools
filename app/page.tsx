import Link from "next/link";
import {
  Scissors,
  RefreshCw,
  Minimize2,
  FileText,
  ArrowRight,
  Zap,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ClayCard } from "@/components/clay/ClayCard";
import { PrivacyBadge, ClayBadge } from "@/components/clay/ClayBadge";

const tools = [
  {
    href: "/remove-bg",
    title: "AI Background Remover",
    description:
      "Hapus latar belakang foto otomatis dengan AI lokal di browser. Dilengkapi slider Before/After & ganti warna pas foto.",
    icon: Scissors,
    tag: "AI Lokal (ONNX)",
    tagTone: "coral" as const,
    iconBg: "from-rose-400 to-rose-600",
    shadowColor: "rgba(244, 63, 94, 0.35)",
    ctaColor: "text-rose-600",
  },
  {
    href: "/image-converter",
    title: "Batch Image Converter",
    description:
      "Konversi hingga 20 gambar sekaligus ke PNG, JPG, WebP, atau AVIF secara instan. Unduh satuan atau langsung sebagai ZIP.",
    icon: RefreshCw,
    tag: "Hingga 20 File",
    tagTone: "teal" as const,
    iconBg: "from-emerald-400 to-emerald-600",
    shadowColor: "rgba(16, 185, 129, 0.35)",
    ctaColor: "text-emerald-600",
  },
  {
    href: "/image-compressor",
    title: "Smart Image Compressor",
    description:
      "Kecilkan ukuran file JPG, PNG, dan WebP dengan slider kualitas, opsi resize dimensi, dan perbandingan ukuran real-time.",
    icon: Minimize2,
    tag: "Web Worker",
    tagTone: "indigo" as const,
    iconBg: "from-indigo-400 to-indigo-600",
    shadowColor: "rgba(99, 102, 241, 0.35)",
    ctaColor: "text-indigo-600",
  },
  {
    href: "/pdf-tools",
    title: "Quick PDF Utility",
    description:
      "Ubah kumpulan gambar jadi satu file PDF dengan atur urutan & margin, atau gabungkan beberapa dokumen PDF jadi satu.",
    icon: FileText,
    tag: "Images & Merge",
    tagTone: "amber" as const,
    iconBg: "from-amber-400 to-amber-600",
    shadowColor: "rgba(245, 158, 11, 0.35)",
    ctaColor: "text-amber-600",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-10 sm:space-y-14">
      {/* Hero Section */}
      <section className="text-center max-w-3xl mx-auto space-y-5 pt-2 sm:pt-6">
        <div className="flex justify-center">
          <PrivacyBadge />
        </div>

        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-800 leading-tight">
          Utilitas Media{" "}
          <span className="bg-gradient-to-r from-indigo-600 via-rose-500 to-amber-500 bg-clip-text text-transparent">
            Cepat, Privat, &amp; Empuk
          </span>{" "}
          di Browser Anda
        </h1>

        <p className="text-base sm:text-lg font-medium text-slate-600 leading-relaxed max-w-2xl mx-auto">
          Hapus background gambar dengan AI, ubah format massal, kompres foto,
          dan olah PDF dalam hitungan detik—tanpa login, tanpa kuota harian, dan
          file tidak pernah keluar dari perangkat Anda.
        </p>

        {/* Feature Highlights */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <ClayBadge tone="slate">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.5} />
            <span>Zero Server Upload</span>
          </ClayBadge>
          <ClayBadge tone="slate">
            <Zap className="w-3.5 h-3.5 text-amber-500" strokeWidth={2.5} />
            <span>WebAssembly &amp; WebGPU</span>
          </ClayBadge>
          <ClayBadge tone="slate">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" strokeWidth={2.5} />
            <span>Gratis Tanpa Batas</span>
          </ClayBadge>
        </div>
      </section>

      {/* 4 Tool Cards Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <Link key={tool.href} href={tool.href} className="block group">
              <ClayCard
                hoverable
                className="p-6 sm:p-8 h-full flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-16 h-16 rounded-3xl bg-gradient-to-br ${tool.iconBg} flex items-center justify-center text-white shrink-0`}
                      style={{
                        boxShadow: `6px 6px 14px ${tool.shadowColor}, inset 3px 3px 6px rgba(255,255,255,0.45)`,
                      }}
                    >
                      <Icon className="w-8 h-8" strokeWidth={2.5} />
                    </div>
                    <ClayBadge tone={tool.tagTone}>{tool.tag}</ClayBadge>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 group-hover:text-indigo-700 transition-colors">
                      {tool.title}
                    </h2>
                    <p className="text-sm sm:text-base font-medium text-slate-600 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div
                  className={`inline-flex items-center gap-2 text-sm font-extrabold ${tool.ctaColor}`}
                >
                  <span>Buka Alat</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1.5"
                    strokeWidth={2.5}
                  />
                </div>
              </ClayCard>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
