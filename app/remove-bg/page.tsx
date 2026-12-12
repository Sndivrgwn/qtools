"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Scissors,
  Download,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Archive,
} from "lucide-react";
import { ClayCard } from "@/components/clay/ClayCard";
import { ClayButton } from "@/components/clay/ClayButton";
import { ClayDropzone } from "@/components/clay/ClayDropzone";
import { ClayBadge } from "@/components/clay/ClayBadge";
import { useToast } from "@/components/clay/ClayToast";
import { BeforeAfterView } from "@/components/tools/BeforeAfterView";
import {
  removeImageBackground,
  exportProcessedImage,
  type BgRemovalProgress,
  type PasFotoPreset,
} from "@/lib/processors/bgRemoval";
import { downloadAsZip, downloadBlob } from "@/lib/utils/zipHelper";
import { useObjectUrlRegistry } from "@/lib/utils/memoryClean";
import {
  formatFileSize,
  generateId,
  getFileBaseName,
} from "@/lib/utils/formatters";

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

interface BgQueueItem {
  id: string;
  file: File;
  originalUrl: string;
  processedBlob?: Blob;
  processedUrl?: string;
  status: "queued" | "processing" | "done" | "error";
  progress?: BgRemovalProgress;
  errorMessage?: string;
}

export default function RemoveBgPage() {
  const [items, setItems] = useState<BgQueueItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bgColor, setBgColor] = useState<string | null>(null);
  const [pasFotoPreset, setPasFotoPreset] = useState<PasFotoPreset>("original");
  const [maxDimension, setMaxDimension] = useState<number | undefined>(1600);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const { showToast } = useToast();

  const isRunningQueueRef = useRef(false);
  const itemsRef = useRef<BgQueueItem[]>([]);
  itemsRef.current = items;
  const maxDimensionRef = useRef<number | undefined>(maxDimension);
  maxDimensionRef.current = maxDimension;

  const { createUrl, revokeUrl, revokeAll } = useObjectUrlRegistry();

  // Sequential queue processor: strictly 1 image at a time to prevent browser OOM
  const processNextInQueue = useCallback(async () => {
    if (isRunningQueueRef.current) return;

    const nextItem = itemsRef.current.find((i) => i.status === "queued");
    if (!nextItem) return;

    isRunningQueueRef.current = true;
    const itemId = nextItem.id;

    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status: "processing",
              progress: {
                phase: "download",
                percent: 0,
                label: "Menyiapkan model AI lokal...",
              },
            }
          : item
      )
    );

    try {
      const resultBlob = await removeImageBackground(
        nextItem.file,
        (progress) => {
          setItems((prev) =>
            prev.map((item) =>
              item.id === itemId ? { ...item, progress } : item
            )
          );
        },
        maxDimensionRef.current
      );

      const processedUrl = createUrl(resultBlob);
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: "done",
                processedBlob: resultBlob,
                processedUrl,
                progress: undefined,
              }
            : item
        )
      );
    } catch (err) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId
            ? {
                ...item,
                status: "error",
                errorMessage:
                  err instanceof Error
                    ? err.message
                    : "Gagal menghapus background gambar.",
                progress: undefined,
              }
            : item
        )
      );
    } finally {
      isRunningQueueRef.current = false;
      // Trigger next queued item if any
      setTimeout(() => {
        void processNextInQueue();
      }, 50);
    }
  }, [createUrl]);

  // Watch for newly queued items
  useEffect(() => {
    if (items.some((i) => i.status === "queued") && !isRunningQueueRef.current) {
      void processNextInQueue();
    }
  }, [items, processNextInQueue]);

  const handleFilesAccepted = useCallback(
    (files: File[]) => {
      const validFiles = files.filter((f) => f.size <= MAX_FILE_SIZE_BYTES);
      if (validFiles.length === 0) return;

      const newItems: BgQueueItem[] = validFiles.map((file) => ({
        id: generateId(),
        file,
        originalUrl: createUrl(file),
        status: "queued",
      }));

      setItems((prev) => {
        const updated = [...prev, ...newItems];
        return updated;
      });
      setSelectedId((prev) => prev ?? newItems[0].id);
    },
    [createUrl]
  );

  const handleRemoveItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        revokeUrl(target.originalUrl);
        revokeUrl(target.processedUrl);
      }
      const next = prev.filter((i) => i.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleReset = () => {
    revokeAll();
    setItems([]);
    setSelectedId(null);
    setBgColor(null);
    setPasFotoPreset("original");
  };

  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;
  const doneItems = items.filter((i) => i.status === "done" && i.processedBlob);

  const handleDownloadSelected = async () => {
    if (!selectedItem?.processedBlob) return;
    setIsDownloading(true);
    try {
      const base = getFileBaseName(selectedItem.file.name);
      const suffix = pasFotoPreset === "original" ? "nobg" : `pasfoto-${pasFotoPreset}`;
      const filename = `${base}-${suffix}.png`;
      const finalBlob = await exportProcessedImage(selectedItem.processedBlob, {
        backgroundColor: bgColor,
        pasFotoPreset,
      });
      downloadBlob(finalBlob, filename);
      showToast(`Berhasil mengunduh ${filename}`, "success");
    } catch {
      showToast("Gagal mengekspor PNG.", "error");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadAllZip = async () => {
    if (doneItems.length === 0 || isZipping) return;
    setIsZipping(true);
    try {
      const suffix = pasFotoPreset === "original" ? "nobg" : `pasfoto-${pasFotoPreset}`;
      const entries = await Promise.all(
        doneItems.map(async (item) => {
          const finalBlob = await exportProcessedImage(item.processedBlob!, {
            backgroundColor: bgColor,
            pasFotoPreset,
          });
          return {
            filename: `${getFileBaseName(item.file.name)}-${suffix}.png`,
            blob: finalBlob,
          };
        })
      );
      await downloadAsZip(entries, "qtools-remove-bg.zip");
      showToast(`${entries.length} gambar berhasil diunduh sebagai ZIP.`, "success");
    } catch {
      showToast("Gagal membuat arsip ZIP.", "error");
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <ClayBadge tone="coral">
            <Scissors className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>AI Background Remover</span>
          </ClayBadge>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
            Hapus Background Otomatis
          </h1>
          <p className="text-sm sm:text-base font-medium text-slate-600 max-w-2xl">
            Model AI berjalan langsung di browser Anda (ONNX Runtime Web). Model
            hanya diunduh sekali dan tersimpan otomatis di cache browser.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {doneItems.length > 1 && (
              <ClayButton
                variant="primary"
                size="sm"
                loading={isZipping}
                icon={<Archive className="w-4 h-4" strokeWidth={2.5} />}
                onClick={handleDownloadAllZip}
              >
                Unduh Semua (.ZIP)
              </ClayButton>
            )}
            <ClayButton
              variant="neutral"
              size="sm"
              icon={<Trash2 className="w-4 h-4" strokeWidth={2.5} />}
              onClick={handleReset}
            >
              Reset Semua
            </ClayButton>
          </div>
        )}
      </div>

      {/* Dropzone & Quality/Speed Mode */}
      <ClayCard className="p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Mode Pemrosesan (Model Presisi Tinggi)
            </p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              Mode HD Ringan memangkas beban RAM &amp; CPU untuk foto kamera beresolusi tinggi.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ClayButton
              size="sm"
              variant={maxDimension === 1600 ? "coral" : "neutral"}
              onClick={() => setMaxDimension(1600)}
            >
              HD Ringan (Maks 1600px)
            </ClayButton>
            <ClayButton
              size="sm"
              variant={maxDimension === undefined ? "coral" : "neutral"}
              onClick={() => setMaxDimension(undefined)}
            >
              Resolusi Asli
            </ClayButton>
          </div>
        </div>

        <ClayDropzone
          accent="coral"
          multiple
          maxSizeBytes={MAX_FILE_SIZE_BYTES}
          enablePaste
          onFilesAccepted={handleFilesAccepted}
          accept={{
            "image/jpeg": [".jpg", ".jpeg"],
            "image/png": [".png"],
            "image/webp": [".webp"],
          }}
          title="Tarik & lepas foto di sini, klik pilih file, atau tekan Ctrl+V"
          subtitle="Mendukung JPG, PNG, WebP (maks. 15 MB per file). Antrean otomatis diproses 1 gambar per waktu agar RAM tetap aman."
        />
      </ClayCard>

      {/* Queue Thumbnails (when multiple files uploaded) */}
      {items.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2">
          {items.map((item) => {
            const isSelected = selectedItem?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`clay-card-sm p-2.5 flex items-center gap-2.5 shrink-0 transition-all cursor-pointer ${
                  isSelected ? "ring-2 ring-rose-500" : "opacity-80 hover:opacity-100"
                }`}
              >
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.processedUrl ?? item.originalUrl}
                    alt={item.file.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="text-left max-w-[140px]">
                  <p className="text-xs font-extrabold text-slate-800 truncate">
                    {item.file.name}
                  </p>
                  <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                    {item.status === "queued" && (
                      <>
                        <Clock className="w-3 h-3" /> Antrean
                      </>
                    )}
                    {item.status === "processing" && (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-rose-500" />{" "}
                        {item.progress?.percent ?? 0}%
                      </>
                    )}
                    {item.status === "done" && (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Selesai
                      </>
                    )}
                    {item.status === "error" && (
                      <>
                        <AlertCircle className="w-3 h-3 text-rose-600" /> Gagal
                      </>
                    )}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Result / Processing Workspace */}
      {selectedItem && (
        <ClayCard className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-800 truncate">
                {selectedItem.file.name}
              </h2>
              <p className="text-xs font-semibold text-slate-500">
                Ukuran asli: {formatFileSize(selectedItem.file.size)}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              {selectedItem.status === "done" && (
                <ClayButton
                  variant="coral"
                  size="md"
                  loading={isDownloading}
                  icon={<Download className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={handleDownloadSelected}
                >
                  Unduh PNG Resolusi Penuh
                </ClayButton>
              )}

              <ClayButton
                variant="neutral"
                size="sm"
                icon={<Trash2 className="w-4 h-4" strokeWidth={2.5} />}
                onClick={() => handleRemoveItem(selectedItem.id)}
              >
                Hapus
              </ClayButton>
            </div>
          </div>

          {/* Processing / Queued State */}
          {(selectedItem.status === "processing" ||
            selectedItem.status === "queued") && (
            <div className="clay-inset p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-rose-400 to-rose-600 text-white flex items-center justify-center shadow-lg">
                <Loader2 className="w-8 h-8 animate-spin" strokeWidth={2.5} />
              </div>

              <div className="space-y-1.5 max-w-md w-full">
                <p className="text-base font-extrabold text-slate-800">
                  {selectedItem.status === "queued"
                    ? "Menunggu giliran antrean..."
                    : selectedItem.progress?.label ?? "Memproses gambar dengan AI..."}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Berjalan di background Web Worker dengan batas thread CPU agar
                  browser tetap ringan. Model AI hanya diunduh 1 kali dan
                  tersimpan otomatis di cache browser Anda.
                </p>

                {selectedItem.status === "processing" && (
                  <div className="w-full h-3.5 rounded-full bg-slate-200/80 overflow-hidden mt-3 shadow-inner">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-400 to-rose-600 transition-all duration-200"
                      style={{
                        width: `${Math.max(8, selectedItem.progress?.percent ?? 10)}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error State */}
          {selectedItem.status === "error" && (
            <div className="clay-card-sm p-6 border-rose-200 bg-rose-50/90 text-rose-700 flex items-center gap-3">
              <AlertCircle className="w-6 h-6 shrink-0" strokeWidth={2.5} />
              <div>
                <p className="font-extrabold text-sm">Gagal memproses gambar</p>
                <p className="text-xs font-medium mt-0.5">
                  {selectedItem.errorMessage}
                </p>
              </div>
            </div>
          )}

          {/* Done State: Before/After Interactive Slider */}
          {selectedItem.status === "done" && selectedItem.processedUrl && (
            <BeforeAfterView
              originalUrl={selectedItem.originalUrl}
              processedUrl={selectedItem.processedUrl}
              backgroundColor={bgColor}
              onBackgroundColorChange={setBgColor}
              pasFotoPreset={pasFotoPreset}
              onPasFotoPresetChange={setPasFotoPreset}
            />
          )}
        </ClayCard>
      )}
    </div>
  );
}
