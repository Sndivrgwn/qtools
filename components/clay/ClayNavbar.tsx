"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  Scissors,
  RefreshCw,
  Minimize2,
  FileText,
  Menu,
  X,
  Sun,
  Moon,
} from "lucide-react";

const navItems = [
  {
    href: "/remove-bg",
    label: "Remove BG",
    icon: Scissors,
    activeClass: "text-rose-600 bg-rose-50/90",
  },
  {
    href: "/image-converter",
    label: "Converter",
    icon: RefreshCw,
    activeClass: "text-emerald-600 bg-emerald-50/90",
  },
  {
    href: "/image-compressor",
    label: "Compressor",
    icon: Minimize2,
    activeClass: "text-indigo-600 bg-indigo-50/90",
  },
  {
    href: "/pdf-tools",
    label: "PDF Tools",
    icon: FileText,
    activeClass: "text-amber-600 bg-amber-50/90",
  },
];

function getStoredDarkTheme(): boolean {
  try {
    const saved = localStorage.getItem("qtools-theme");
    if (saved === "dark") return true;
    if (saved === "light") return false;
    return (
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches)
    );
  } catch {
    return false;
  }
}

const themeListeners = new Set<() => void>();

function subscribeTheme(listener: () => void) {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

export function ClayNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDark = useSyncExternalStore(
    subscribeTheme,
    getStoredDarkTheme,
    () => false
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const next = !isDark;
    try {
      localStorage.setItem("qtools-theme", next ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
    document.documentElement.classList.toggle("dark", next);
    themeListeners.forEach((listener) => listener());
  };

  return (
    <header className="sticky top-0 z-40 px-4 pt-4 pb-2">
      <nav className="max-w-6xl mx-auto clay-card-sm px-4 sm:px-6 py-3 flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white transition-transform duration-150 group-active:scale-95"
            style={{
              boxShadow:
                "4px 4px 10px rgba(99, 102, 241, 0.35), inset 2px 2px 4px rgba(255,255,255,0.45)",
            }}
          >
            <Sparkles className="w-5 h-5" strokeWidth={2.5} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight text-slate-800">
              QTools
            </span>
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider">
              100% Local
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-bold transition-all duration-150 ${
                  isActive
                    ? `${item.activeClass} shadow-inner`
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={2.5} />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Right Actions: Theme Toggle + Mobile Menu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
            title={isDark ? "Mode Terang" : "Mode Gelap"}
            onClick={toggleTheme}
            className="clay-button clay-button-neutral p-2.5 rounded-2xl text-slate-600 dark:text-amber-300"
          >
            {isDark ? (
              <Sun className="w-5 h-5" strokeWidth={2.5} />
            ) : (
              <Moon className="w-5 h-5" strokeWidth={2.5} />
            )}
          </button>

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden clay-button clay-button-neutral p-2.5 rounded-2xl"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" strokeWidth={2.5} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={2.5} />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden max-w-6xl mx-auto mt-2 clay-card-sm p-3 flex flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                  isActive
                    ? item.activeClass
                    : "text-slate-700 hover:bg-white/75"
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={2.5} />
                {item.label}
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
