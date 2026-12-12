"use client";

import React from "react";
import { Lock } from "lucide-react";

export interface ClayBadgeProps {
  children: React.ReactNode;
  tone?: "indigo" | "coral" | "teal" | "amber" | "slate";
  className?: string;
}

const toneClasses = {
  indigo: "text-indigo-700 bg-indigo-50/90 border-indigo-100",
  coral: "text-rose-700 bg-rose-50/90 border-rose-100",
  teal: "text-emerald-700 bg-emerald-50/90 border-emerald-100",
  amber: "text-amber-700 bg-amber-50/90 border-amber-100",
  slate: "text-slate-700 bg-white/90 border-white",
};

export function ClayBadge({
  children,
  tone = "slate",
  className = "",
}: ClayBadgeProps) {
  return (
    <span
      className={`clay-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PrivacyBadge({ className = "" }: { className?: string }) {
  return (
    <ClayBadge tone="indigo" className={`py-2 px-4 ${className}`}>
      <Lock className="w-3.5 h-3.5 text-indigo-600 shrink-0" strokeWidth={2.5} />
      <span>
        100% Diproses di Browser Anda. File tidak pernah dikirim ke server.
      </span>
    </ClayBadge>
  );
}
