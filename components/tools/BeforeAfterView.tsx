"use client";

import React from "react";
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
  ReactCompareSliderHandle,
} from "react-compare-slider";
import { Palette, Crop } from "lucide-react";
import type { PasFotoPreset } from "@/lib/processors/bgRemoval";

export interface BeforeAfterViewProps {
  originalUrl: string;
  processedUrl: string;
  backgroundColor: string | null; // null = transparent checkerboard
  onBackgroundColorChange: (color: string | null) => void;
  pasFotoPreset?: PasFotoPreset;
  onPasFotoPresetChange?: (preset: PasFotoPreset) => void;
}

const PAS_FOTO_OPTIONS: { value: PasFotoPreset; label: string; ratio?: string }[] = [
  { value: "original", label: "Rasio Asli" },
  { value: "2x3", label: "Pas Foto 2×3", ratio: "2 / 3" },
  { value: "3x4", label: "Pas Foto 3×4", ratio: "3 / 4" },
  { value: "4x6", label: "Pas Foto 4×6", ratio: "4 / 6" },
];

const PRESET_COLORS: { label: string; value: string | null; swatchClass?: string }[] = [
  { label: "Transparan", value: null },
  { label: "Putih", value: "#FFFFFF" },
  { label: "Hitam", value: "#0F172A" },
  { label: "Merah (Pas Foto)", value: "#DC2626" },
  { label: "Biru (Pas Foto)", value: "#2563EB" },
];

export function BeforeAfterView({
  originalUrl,
  processedUrl,
  backgroundColor,
  onBackgroundColorChange,
  pasFotoPreset = "original",
  onPasFotoPresetChange,
}: BeforeAfterViewProps) {
  const activePresetMeta = PAS_FOTO_OPTIONS.find(
    (p) => p.value === pasFotoPreset
  );

  return (
    <div className="space-y-5">
      {/* Interactive Before/After Comparison Slider */}
      <div className="clay-inset p-2 sm:p-3 overflow-hidden">
        <div className="relative rounded-2xl overflow-hidden max-h-[520px] flex items-center justify-center bg-slate-100 dark:bg-slate-900">
          <div
            className="w-full flex items-center justify-center overflow-hidden transition-all duration-200"
            style={
              activePresetMeta?.ratio
                ? {
                    aspectRatio: activePresetMeta.ratio,
                    maxHeight: "500px",
                    maxWidth: "380px",
                  }
                : undefined
            }
          >
            <ReactCompareSlider
              className="w-full h-full max-h-[500px]"
              handle={
                <ReactCompareSliderHandle
                  buttonStyle={{
                    background: "linear-gradient(145deg, #ffffff, #eef2ff)",
                    border: "3px solid #F43F5E",
                    color: "#F43F5E",
                    boxShadow: "0 6px 16px rgba(244, 63, 94, 0.35)",
                  }}
                  linesStyle={{
                    width: 3,
                    backgroundColor: "#F43F5E",
                  }}
                />
              }
              itemOne={
                <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-900">
                  <ReactCompareSliderImage
                    src={originalUrl}
                    alt="Gambar Asli"
                    style={{
                      objectFit: activePresetMeta?.ratio ? "cover" : "contain",
                      objectPosition: activePresetMeta?.ratio
                        ? "center 20%"
                        : "center",
                      maxHeight: "500px",
                    }}
                  />
                </div>
              }
              itemTwo={
                <div
                  className={`w-full h-full flex items-center justify-center ${
                    backgroundColor === null ? "checkerboard-bg" : ""
                  }`}
                  style={
                    backgroundColor !== null
                      ? { backgroundColor }
                      : undefined
                  }
                >
                  <ReactCompareSliderImage
                    src={processedUrl}
                    alt="Hasil Hapus Background"
                    style={{
                      objectFit: activePresetMeta?.ratio ? "cover" : "contain",
                      objectPosition: activePresetMeta?.ratio
                        ? "center 20%"
                        : "center",
                      maxHeight: "500px",
                    }}
                  />
                </div>
              }
            />
          </div>

          {/* Corner Labels */}
          <span className="pointer-events-none absolute top-3 left-3 clay-pill px-3 py-1 text-[11px] font-extrabold text-slate-700">
            Sebelum
          </span>
          <span className="pointer-events-none absolute top-3 right-3 clay-pill px-3 py-1 text-[11px] font-extrabold text-rose-600">
            Sesudah
          </span>
        </div>
      </div>

      {/* Background Color Controls */}
      <div className="space-y-2.5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Ganti Warna Latar Belakang
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          {PRESET_COLORS.map((preset) => {
            const isSelected = backgroundColor === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onBackgroundColorChange(preset.value)}
                className={`clay-pill px-3.5 py-2 inline-flex items-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? "ring-2 ring-rose-500 text-rose-700 scale-[1.02]"
                    : "text-slate-700 hover:scale-[1.02]"
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full border border-slate-300 shrink-0 ${
                    preset.value === null ? "checkerboard-bg" : ""
                  }`}
                  style={
                    preset.value !== null
                      ? { backgroundColor: preset.value }
                      : undefined
                  }
                />
                <span>{preset.label}</span>
              </button>
            );
          })}

          {/* Custom Color Picker */}
          <label className="clay-pill px-3.5 py-2 inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer hover:scale-[1.02] transition-all">
            <Palette className="w-4 h-4 text-rose-500" strokeWidth={2.5} />
            <span>Pilih Warna</span>
            <input
              type="color"
              aria-label="Pilih warna latar kustom"
              value={backgroundColor ?? "#ffffff"}
              onChange={(e) => onBackgroundColorChange(e.target.value)}
              className="w-5 h-5 rounded-full border-0 bg-transparent cursor-pointer p-0"
            />
          </label>
        </div>
      </div>

      {/* Pas Foto Crop Presets */}
      {onPasFotoPresetChange && (
        <div className="space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Crop className="w-3.5 h-3.5 text-rose-500" strokeWidth={2.5} />
            <span>Preset Ukuran &amp; Crop Pas Foto</span>
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            {PAS_FOTO_OPTIONS.map((opt) => {
              const isSelected = pasFotoPreset === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onPasFotoPresetChange(opt.value)}
                  className={`clay-pill px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? "ring-2 ring-rose-500 text-rose-600 scale-[1.02]"
                      : "text-slate-700 hover:scale-[1.02]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
