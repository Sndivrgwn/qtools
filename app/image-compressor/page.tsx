"use client";

import React, { useCallback, useState } from "react";
import { Minimize2, Archive, Trash2, Zap, X } from "lucide-react";
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
  ReactCompareSliderHandle,
} from "react-compare-slider";
import { ClayCard } from "@/components/clay/ClayCard";
import { ClayButton } from "@/components/clay/ClayButton";
import { ClaySlider } from "@/components/clay/ClaySlider";
import { ClayDropzone } from "@/components/clay/ClayDropzone";
import { ClayBadge } from "@/components/clay/ClayBadge";
import { useToast } from "@/components/clay/ClayToast";
import {
  BatchFileList,
  type BatchFileItem,
} from "@/components/tools/BatchFileList";
import { compressImageFile } from "@/lib/processors/imageCompress";
import { downloadAsZip, downloadBlob } from "@/lib/utils/zipHelper";
import { useObjectUrlRegistry } from "@/lib/utils/memoryClean";
import {
  formatFileSize,
  formatSavingsPercent,
  generateId,
} from "@/lib/utils/formatters";

const RESIZE_OPTIONS: { label: string; value: number | undefined }[] = [
  { label: "Pertahankan Asli", value: undefined },
  { label: "Maks 1920px", value: 1920 },
  { label: "Maks 1280px", value: 1280 },
  { label: "Maks 800px", value: 800 },
];

const TARGET_KB_PRESETS: { label: string; value: number | undefined }[] = [
  { label: "Bebas (Ikuti Slider)", value: undefined },
  { label: "< 500 KB", value: 500 },
  { label: "< 200 KB", value: 200 },
  { label: "< 100 KB", value: 100 },
];

export default function ImageCompressorPage() {
  const [items, setItems] = useState<BatchFileItem[]>([]);
  const [quality, setQuality] = useState<number>(80);
  const [maxDimension, setMaxDimension] = useState<number | undefined>(undefined);
  const [targetSizeKB, setTargetSizeKB] = useState<number | undefined>(undefined);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const { createUrl, revokeUrl, revokeAll } = useObjectUrlRegistry();
  const { showToast } = useToast();

  const runCompression = useCallback(
    async (
      targetItems: BatchFileItem[],
      targetQuality: number,
      targetMaxDimension?: number,
      maxSizeKB?: number
    ) => {
      if (targetItems.length === 0) return;
      setIsCompressing(true);

      for (const current of targetItems) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === current.id
              ? { ...item, status: "processing", errorMessage: undefined }
              : item
          )
        );

        try {
          const result = await compressImageFile(current.file, {
            quality: targetQuality,
            maxDimension: targetMaxDimension,
            maxSizeKB,
          });
          const outputPreviewUrl = createUrl(result.blob);
          setItems((prev) =>
            prev.map((item) => {
              if (item.id !== current.id) return item;
              if (item.outputPreviewUrl) revokeUrl(item.outputPreviewUrl);
              return {
                ...item,
                status: "done",
                outputBlob: result.blob,
                outputPreviewUrl,
                outputFilename: result.filename,
                outputSize: result.compressedSize,
              };
            })
          );
        } catch (err) {
          setItems((prev) =>
            prev.map((item) =>
              item.id === current.id
                ? {
                    ...item,
                    status: "error",
                    errorMessage:
                      err instanceof Error ? err.message : "Gagal mengompres file",
                  }
                : item
            )
          );
        }
      }

      setIsCompressing(false);
    },
    [createUrl, revokeUrl]
  );

  const handleFilesAccepted = useCallback(
    (files: File[]) => {
      const nextItems: BatchFileItem[] = files.map((file) => ({
        id: generateId(),
        file,
        previewUrl: createUrl(file),
        status: "idle",
      }));
      setItems((prev) => [...prev, ...nextItems]);
      void runCompression(nextItems, quality, maxDimension, targetSizeKB);
    },
    [createUrl, maxDimension, quality, runCompression, targetSizeKB]
  );

  const handleRecompressAll = () => {
    void runCompression(items, quality, maxDimension, targetSizeKB);
  };

  const handleRemove = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) {
        revokeUrl(target.previewUrl);
        revokeUrl(target.outputPreviewUrl);
      }
      if (previewItemId === id) setPreviewItemId(null);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleReset = () => {
    revokeAll();
    setItems([]);
    setPreviewItemId(null);
  };

  const handleDownloadOne = (item: BatchFileItem) => {
    if (!item.outputBlob || !item.outputFilename) return;
    downloadBlob(item.outputBlob, item.outputFilename);
    showToast(`Berhasil mengunduh ${item.outputFilename}`, "success");
  };

  const handleDownloadZip = async () => {
    const doneItems = items.filter(
      (i) => i.status === "done" && i.outputBlob && i.outputFilename
    );
    if (doneItems.length === 0) return;

    setIsZipping(true);
    try {
      await downloadAsZip(
        doneItems.map((i) => ({
          filename: i.outputFilename!,
          blob: i.outputBlob!,
        })),
        "qtools-compressed-images.zip"
      );
      showToast(`${doneItems.length} file berhasil diunduh sebagai ZIP.`, "success");
    } finally {
      setIsZipping(false);
    }
  };

  const previewItem =
    items.find((i) => i.id === previewItemId && i.outputPreviewUrl) ?? null;

  const doneItems = items.filter((i) => i.status === "done" && i.outputSize !== undefined);
  const totalOriginal = doneItems.reduce((acc, item) => acc + item.file.size, 0);
  const totalCompressed = doneItems.reduce(
    (acc, item) => acc + (item.outputSize ?? 0),
    0
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <ClayBadge tone="indigo">
            <Minimize2 className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Smart Image Compressor</span>
          </ClayBadge>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
            Kompres Gambar Cerdas
          </h1>
          <p className="text-sm sm:text-base font-medium text-slate-600 max-w-2xl">
            Kecilkan ukuran file JPG, PNG, dan WebP secara lokal di Web Worker
            dengan kontrol kualitas dan resize dimensi.
          </p>
        </div>

        {items.length > 0 && (
          <ClayButton
            variant="neutral"
            size="sm"
            icon={<Trash2 className="w-4 h-4" strokeWidth={2.5} />}
            onClick={handleReset}
            disabled={isCompressing}
          >
            Reset Semua
          </ClayButton>
        )}
      </div>

      {/* Settings Card */}
      <ClayCard className="p-5 sm:p-7 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <ClaySlider
            label="Tingkat Kualitas Kompresi"
            min={10}
            max={100}
            step={5}
            value={quality}
            valueSuffix="%"
            accentColor="#6366F1"
            onChange={setQuality}
            disabled={isCompressing}
          />

          <div className="space-y-2.5">
            <span className="text-sm font-bold text-slate-700 block">
              Resize Dimensi Maksimal
            </span>
            <div className="flex flex-wrap gap-2">
              {RESIZE_OPTIONS.map((opt) => {
                const active = maxDimension === opt.value;
                return (
                  <ClayButton
                    key={opt.label}
                    size="sm"
                    variant={active ? "primary" : "neutral"}
                    disabled={isCompressing}
                    onClick={() => setMaxDimension(opt.value)}
                  >
                    {opt.label}
                  </ClayButton>
                );
              })}
            </div>
          </div>
        </div>

        {/* Target File Size (KB) */}
        <div className="space-y-2.5">
          <span className="text-sm font-bold text-slate-700 block">
            Target Ukuran File Maksimal (Opsional — cocok untuk syarat unggah dokumen)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {TARGET_KB_PRESETS.map((opt) => {
              const active = targetSizeKB === opt.value;
              return (
                <ClayButton
                  key={opt.label}
                  size="sm"
                  variant={active ? "primary" : "neutral"}
                  disabled={isCompressing}
                  onClick={() => setTargetSizeKB(opt.value)}
                >
                  {opt.label}
                </ClayButton>
              );
            })}
            <label className="clay-pill px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <span>Kustom:</span>
              <input
                type="number"
                min={20}
                max={10000}
                step={50}
                placeholder="mis. 300"
                value={targetSizeKB ?? ""}
                disabled={isCompressing}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setTargetSizeKB(val > 0 ? val : undefined);
                }}
                className="w-20 bg-transparent outline-none font-extrabold text-indigo-600"
              />
              <span>KB</span>
            </label>
          </div>
        </div>

        <ClayDropzone
          accent="indigo"
          multiple
          enablePaste
          disabled={isCompressing}
          onFilesAccepted={handleFilesAccepted}
          accept={{
            "image/jpeg": [".jpg", ".jpeg"],
            "image/png": [".png"],
            "image/webp": [".webp"],
          }}
          title="Tarik & lepas gambar JPG, PNG, atau WebP"
          subtitle="Kompresi dimulai otomatis setelah file diunggah. Anda juga bisa menyesuaikan slider lalu tekan Terapkan Ulang."
        />
      </ClayCard>

      {/* Summary & Action Bar */}
      {items.length > 0 && (
        <div className="space-y-5">
          <ClayCard className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Ringkasan Penghematan
              </p>
              {doneItems.length > 0 ? (
                <p className="text-base sm:text-lg font-extrabold text-slate-800 mt-1">
                  {formatFileSize(totalOriginal)} &rarr;{" "}
                  <span className="text-indigo-600">
                    {formatFileSize(totalCompressed)}
                  </span>{" "}
                  <span className="ml-1.5 inline-flex px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-700">
                    {formatSavingsPercent(totalOriginal, totalCompressed)}
                  </span>
                </p>
              ) : (
                <p className="text-sm font-semibold text-slate-500 mt-1">
                  Menyiapkan kompresi untuk {items.length} file...
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <ClayButton
                variant="primary"
                size="md"
                loading={isCompressing}
                icon={<Zap className="w-4 h-4" strokeWidth={2.5} />}
                onClick={handleRecompressAll}
              >
                Terapkan Pengaturan
              </ClayButton>

              {doneItems.length > 1 && (
                <ClayButton
                  variant="teal"
                  size="md"
                  loading={isZipping}
                  icon={<Archive className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={handleDownloadZip}
                >
                  Unduh Semua (.ZIP)
                </ClayButton>
              )}
            </div>
          </ClayCard>

          {/* Interactive Before/After Quality Preview */}
          {previewItem && previewItem.outputPreviewUrl && (
            <ClayCard className="p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                    Pratinjau Ketajaman Before / After
                  </p>
                  <p className="text-sm font-extrabold text-slate-800 truncate">
                    {previewItem.file.name} ({formatFileSize(previewItem.file.size)} &rarr;{" "}
                    {formatFileSize(previewItem.outputSize ?? 0)})
                  </p>
                </div>
                <ClayButton
                  size="sm"
                  variant="neutral"
                  icon={<X className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={() => setPreviewItemId(null)}
                >
                  Tutup
                </ClayButton>
              </div>

              <div className="clay-inset p-2 overflow-hidden">
                <div className="relative rounded-2xl overflow-hidden max-h-[460px] flex items-center justify-center bg-slate-100 dark:bg-slate-900">
                  <ReactCompareSlider
                    className="w-full max-h-[440px]"
                    handle={
                      <ReactCompareSliderHandle
                        buttonStyle={{
                          background: "linear-gradient(145deg, #ffffff, #eef2ff)",
                          border: "3px solid #6366F1",
                          color: "#6366F1",
                          boxShadow: "0 6px 16px rgba(99, 102, 241, 0.35)",
                        }}
                        linesStyle={{ width: 3, backgroundColor: "#6366F1" }}
                      />
                    }
                    itemOne={
                      <ReactCompareSliderImage
                        src={previewItem.previewUrl}
                        alt="Asli"
                        style={{ objectFit: "contain", maxHeight: "440px" }}
                      />
                    }
                    itemTwo={
                      <ReactCompareSliderImage
                        src={previewItem.outputPreviewUrl}
                        alt="Hasil Kompresi"
                        style={{ objectFit: "contain", maxHeight: "440px" }}
                      />
                    }
                  />
                  <span className="pointer-events-none absolute top-3 left-3 clay-pill px-3 py-1 text-[11px] font-extrabold text-slate-700">
                    Asli ({formatFileSize(previewItem.file.size)})
                  </span>
                  <span className="pointer-events-none absolute top-3 right-3 clay-pill px-3 py-1 text-[11px] font-extrabold text-indigo-600">
                    Kompresi ({formatFileSize(previewItem.outputSize ?? 0)})
                  </span>
                </div>
              </div>
            </ClayCard>
          )}

          <BatchFileList
            items={items}
            onRemove={handleRemove}
            onDownload={handleDownloadOne}
            onPreview={(item) => setPreviewItemId(item.id)}
            accentVariant="primary"
          />
        </div>
      )}
    </div>
  );
}
