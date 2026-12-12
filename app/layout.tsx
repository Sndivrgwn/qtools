import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus_Jakarta_Sans, Nunito } from "next/font/google";
import { ClayNavbar } from "@/components/clay/ClayNavbar";
import { ClayToastProvider } from "@/components/clay/ClayToast";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "QTools — Quick, Private, & Tactile Media Utilities",
  description:
    "Hapus background AI, konversi gambar massal, kompres ukuran file, dan gabungkan PDF secara instan 100% di browser Anda.",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col text-slate-800 dark:text-slate-100 selection:bg-indigo-200 selection:text-indigo-900">
        <ClayToastProvider>
          <Suspense
            fallback={
              <header className="sticky top-0 z-40 px-4 pt-4 pb-2">
                <div className="max-w-6xl mx-auto clay-card-sm h-16" />
              </header>
            }
          >
            <ClayNavbar />
          </Suspense>

          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
            {children}
          </main>

          <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 pb-8 pt-4 text-center">
            <p className="text-xs sm:text-sm font-semibold text-slate-500">
              QTools v1.1 &middot; 100% Client-Side &amp; Privacy-First &middot;
              Tanpa Server, Tanpa Registrasi
            </p>
          </footer>
        </ClayToastProvider>
      </body>
    </html>
  );
}
