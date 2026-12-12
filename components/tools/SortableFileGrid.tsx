"use client";

import React, { useState } from "react";
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  FileText,
} from "lucide-react";
import { ClayCard } from "@/components/clay/ClayCard";
import { formatFileSize } from "@/lib/utils/formatters";

export interface SortableFileItem {
  id: string;
  file: File;
  previewUrl?: string;
  metaLabel?: string;
}

interface SortableFileGridProps {
  items: SortableFileItem[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  mode: "image" | "pdf";
}

export function SortableFileGrid({
  items,
  onReorder,
  onRemove,
  mode,
}: SortableFileGridProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  if (items.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <p className="text-xs font-bold text-slate-500">
        Geser kartu (drag-and-drop) atau gunakan tombol panah untuk mengatur urutan halaman.
      </p>

      <div className="space-y-3">
        {items.map((item, index) => {
          const isDragOver = overIndex === index && dragIndex !== index;

          return (
            <div
              key={item.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => {
                e.preventDefault();
                if (overIndex !== index) setOverIndex(index);
              }}
              onDragLeave={() => {
                if (overIndex === index) setOverIndex(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== index) {
                  onReorder(dragIndex, index);
                }
                setDragIndex(null);
                setOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`transition-transform duration-150 ${
                isDragOver ? "scale-[1.01] ring-2 ring-amber-400 rounded-[24px]" : ""
              } ${dragIndex === index ? "opacity-60" : ""}`}
            >
              <ClayCard
                variant="sm"
                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <GripVertical
                    className="w-5 h-5 text-slate-400 shrink-0"
                    strokeWidth={2.5}
                  />

                  <span className="w-7 h-7 rounded-full bg-amber-100 text-amber-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                    {index + 1}
                  </span>

                  {mode === "image" && item.previewUrl ? (
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border-2 border-white shadow-inner shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 border-2 border-white shadow-inner flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6" strokeWidth={2.5} />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p
                      className="text-sm font-extrabold text-slate-800 truncate"
                      title={item.file.name}
                    >
                      {item.file.name}
                    </p>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                      {formatFileSize(item.file.size)}
                      {item.metaLabel ? ` • ${item.metaLabel}` : ""}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Pindah ke atas"
                    disabled={index === 0}
                    onClick={() => onReorder(index, index - 1)}
                    className="clay-button clay-button-neutral p-2 rounded-xl text-slate-600 disabled:opacity-35"
                  >
                    <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    aria-label="Pindah ke bawah"
                    disabled={index === items.length - 1}
                    onClick={() => onReorder(index, index + 1)}
                    className="clay-button clay-button-neutral p-2 rounded-xl text-slate-600 disabled:opacity-35"
                  >
                    <ArrowDown className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    aria-label="Hapus item"
                    onClick={() => onRemove(item.id)}
                    className="clay-button clay-button-neutral p-2 rounded-xl text-slate-500 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                </div>
              </ClayCard>
            </div>
          );
        })}
      </div>
    </div>
  );
}
