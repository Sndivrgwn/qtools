"use client";

import React from "react";
import {
  Download,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Eye,
} from "lucide-react";
import { ClayCard } from "@/components/clay/ClayCard";
import { ClayButton } from "@/components/clay/ClayButton";
import { formatFileSize, formatSavingsPercent } from "@/lib/utils/formatters";
import type { TargetImageFormat } from "@/lib/processors/imageConvert";

export interface BatchFileItem {
  id: string;
  file: File;
  previewUrl: string;
  status: "idle" | "processing" | "done" | "error";
  outputBlob?: Blob;
  outputPreviewUrl?: string;
  outputFilename?: string;
  outputSize?: number;
  targetFormat?: TargetImageFormat;
  errorMessage?: string;
}

interface BatchFileListProps {
  items: BatchFileItem[];
  onRemove: (id: string) => void;
  onDownload: (item: BatchFileItem) => void;
  onPreview?: (item: BatchFileItem) => void;
  onFormatChange?: (id: string, format: TargetImageFormat) => void;
  showFormatSelector?: boolean;
  accentVariant?: "teal" | "primary";
}

const FORMATS: TargetImageFormat[] = ["png", "jpg", "webp", "avif"];

export function BatchFileList({
  items,
  onRemove,
  onDownload,
  onPreview,
  onFormatChange,
  showFormatSelector = false,
  accentVariant = "primary",
}: BatchFileListProps) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const savings =
          item.outputSize !== undefined
            ? formatSavingsPercent(item.file.size, item.outputSize)
            : null;
        const isSmaller =
          item.outputSize !== undefined && item.outputSize <= item.file.size;

        return (
          <ClayCard
            key={item.id}
            variant="sm"
            className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
          >
            {/* Left: Thumbnail + Info */}
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 border-2 border-white shadow-inner shrink-0 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="text-sm font-extrabold text-slate-800 truncate"
                  title={item.file.name}
                >
                  {item.file.name}
                </p>

                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs font-semibold text-slate-500">
                  <span>{formatFileSize(item.file.size)}</span>
                  {item.outputSize !== undefined && (
                    <>
                      <ArrowRight className="w-3 h-3 text-slate-400" strokeWidth={2.5} />
                      <span className="text-slate-800 font-bold">
                        {formatFileSize(item.outputSize)}
                      </span>
                      {savings && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                            isSmaller
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {savings}
                        </span>
                      )}
                    </>
                  )}
                </div>

                {item.status === "error" && item.errorMessage && (
                  <p className="text-xs font-semibold text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                    <span className="truncate">{item.errorMessage}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Right: Controls */}
            <div className="flex items-center justify-end gap-2 shrink-0">
              {showFormatSelector && onFormatChange && item.targetFormat && (
                <select
                  aria-label={`Format tujuan untuk ${item.file.name}`}
                  value={item.targetFormat}
                  disabled={item.status === "processing"}
                  onChange={(e) =>
                    onFormatChange(item.id, e.target.value as TargetImageFormat)
                  }
                  className="clay-pill px-3 py-2 text-xs font-extrabold uppercase text-emerald-700 outline-none cursor-pointer"
                >
                  {FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {fmt.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}

              {item.status === "processing" && (
                <span className="clay-pill px-3 py-1.5 text-xs font-bold text-indigo-600 inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={2.5} />
                  Memproses
                </span>
              )}

              {item.status === "done" && onPreview && item.outputPreviewUrl && (
                <ClayButton
                  size="sm"
                  variant="neutral"
                  icon={<Eye className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  onClick={() => onPreview(item)}
                >
                  Bandingkan
                </ClayButton>
              )}

              {item.status === "done" && (
                <ClayButton
                  size="sm"
                  variant={accentVariant}
                  icon={<Download className="w-3.5 h-3.5" strokeWidth={2.5} />}
                  onClick={() => onDownload(item)}
                >
                  Unduh
                </ClayButton>
              )}

              {item.status === "done" && (
                <CheckCircle2
                  className="w-5 h-5 text-emerald-500 hidden sm:block shrink-0"
                  strokeWidth={2.5}
                />
              )}

              <button
                type="button"
                aria-label="Hapus file"
                onClick={() => onRemove(item.id)}
                className="clay-button clay-button-neutral p-2 text-slate-500 hover:text-rose-600 rounded-xl"
              >
                <Trash2 className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </div>
          </ClayCard>
        );
      })}
    </div>
  );
}
