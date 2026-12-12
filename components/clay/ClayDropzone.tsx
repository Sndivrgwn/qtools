"use client";

import React, { useEffect } from "react";
import { useDropzone, type Accept } from "react-dropzone";
import { UploadCloud, ClipboardPaste } from "lucide-react";
import { PrivacyBadge } from "./ClayBadge";
import { useToast } from "./ClayToast";

export interface ClayDropzoneProps {
  onFilesAccepted: (files: File[]) => void;
  accept: Accept;
  multiple?: boolean;
  maxFiles?: number;
  maxSizeBytes?: number;
  accent?: "indigo" | "coral" | "teal" | "amber";
  title?: string;
  subtitle?: string;
  enablePaste?: boolean;
  disabled?: boolean;
  className?: string;
}

const accentStyles = {
  indigo: {
    ring: "border-indigo-300/90 hover:border-indigo-400",
    active: "border-indigo-500 bg-indigo-50/80 scale-[0.99]",
    iconBg: "from-indigo-500 to-indigo-600 shadow-indigo-300/50",
  },
  coral: {
    ring: "border-rose-300/90 hover:border-rose-400",
    active: "border-rose-500 bg-rose-50/80 scale-[0.99]",
    iconBg: "from-rose-500 to-rose-600 shadow-rose-300/50",
  },
  teal: {
    ring: "border-emerald-300/90 hover:border-emerald-400",
    active: "border-emerald-500 bg-emerald-50/80 scale-[0.99]",
    iconBg: "from-emerald-500 to-emerald-600 shadow-emerald-300/50",
  },
  amber: {
    ring: "border-amber-300/90 hover:border-amber-400",
    active: "border-amber-500 bg-amber-50/80 scale-[0.99]",
    iconBg: "from-amber-500 to-amber-600 shadow-amber-300/50",
  },
};

export function ClayDropzone({
  onFilesAccepted,
  accept,
  multiple = true,
  maxFiles,
  maxSizeBytes,
  accent = "indigo",
  title = "Tarik & lepas file di sini, atau klik untuk memilih",
  subtitle,
  enablePaste = false,
  disabled = false,
  className = "",
}: ClayDropzoneProps) {
  const { showToast } = useToast();
  const { getRootProps, getInputProps, isDragActive, fileRejections } =
    useDropzone({
      onDrop: (accepted, rejected) => {
        if (accepted.length > 0) {
          onFilesAccepted(accepted);
        }
        if (rejected.length > 0) {
          showToast(
            `${rejected.length} file ditolak (format tidak didukung atau melebihi batas).`,
            "error"
          );
        }
      },
      accept,
      multiple,
      maxFiles,
      maxSize: maxSizeBytes,
      disabled,
    });

  // Optional clipboard paste support (Ctrl+V / Cmd+V)
  useEffect(() => {
    if (!enablePaste || disabled) return;

    const acceptedMimes = Object.keys(accept);

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      const rawFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (!file) continue;
          if (maxSizeBytes && file.size > maxSizeBytes) continue;
          if (
            acceptedMimes.length > 0 &&
            file.type &&
            !acceptedMimes.includes(file.type)
          ) {
            continue;
          }
          rawFiles.push(file);
        }
      }

      if (rawFiles.length === 0) return;

      // Deduplicate identical files (same name, size, lastModified)
      const seen = new Set<string>();
      let pastedFiles = rawFiles.filter((file) => {
        const key = `${file.name}:${file.size}:${file.lastModified}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      // Browsers/OS often place multiple bitmap formats of the SAME copied image
      // (e.g. image.png + image.jpeg) in one paste event. Keep only one (prefer PNG).
      if (
        pastedFiles.length > 1 &&
        pastedFiles.every((f) => /^image\.[a-z0-9]+$/i.test(f.name))
      ) {
        const preferred =
          pastedFiles.find((f) => f.type === "image/png") ?? pastedFiles[0];
        pastedFiles = [preferred];
      }

      if (pastedFiles.length > 0) {
        e.preventDefault();
        const finalFiles = multiple ? pastedFiles : [pastedFiles[0]];
        showToast(
          `${finalFiles.length} gambar berhasil ditempel dari clipboard.`,
          "info"
        );
        onFilesAccepted(finalFiles);
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [
    accept,
    enablePaste,
    disabled,
    multiple,
    maxSizeBytes,
    onFilesAccepted,
    showToast,
  ]);

  const theme = accentStyles[accent];

  return (
    <div className={`space-y-3 ${className}`}>
      <div
        {...getRootProps()}
        className={`clay-inset relative flex flex-col items-center justify-center text-center p-8 sm:p-12 border-2 border-dashed transition-all duration-200 cursor-pointer select-none ${
          isDragActive ? theme.active : theme.ring
        } ${disabled ? "opacity-55 cursor-not-allowed" : ""}`}
      >
        <input {...getInputProps()} />
        <div
          className={`w-16 h-16 rounded-3xl bg-gradient-to-br ${theme.iconBg} shadow-lg flex items-center justify-center text-white mb-4`}
          style={{
            boxShadow:
              "6px 6px 14px rgba(100, 116, 139, 0.25), inset 3px 3px 6px rgba(255,255,255,0.45)",
          }}
        >
          <UploadCloud className="w-8 h-8" strokeWidth={2.5} />
        </div>

        <p className="text-base sm:text-lg font-extrabold text-slate-800 mb-1">
          {isDragActive ? "Lepaskan file sekarang..." : title}
        </p>

        {subtitle && (
          <p className="text-xs sm:text-sm font-medium text-slate-500 max-w-md">
            {subtitle}
          </p>
        )}

        {enablePaste && (
          <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 bg-white/75 px-3 py-1.5 rounded-full border border-white">
            <ClipboardPaste className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Bisa langsung tempel gambar (Ctrl+V / Cmd+V)</span>
          </div>
        )}
      </div>

      {fileRejections.length > 0 && (
        <div className="clay-card-sm px-4 py-3 border-rose-200 bg-rose-50/90 text-rose-700 text-xs sm:text-sm font-semibold">
          Beberapa file ditolak (format tidak didukung atau melebihi batas ukuran/jumlah).
        </div>
      )}

      <div className="flex justify-center">
        <PrivacyBadge />
      </div>
    </div>
  );
}
