"use client";

import React, { useCallback, useState } from "react";
import { RefreshCw, Archive, Trash2, Sparkles } from "lucide-react";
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
import {
  convertImageFile,
  type TargetImageFormat,
} from "@/lib/processors/imageConvert";
import { downloadAsZip, downloadBlob } from "@/lib/utils/zipHelper";
import { useObjectUrlRegistry } from "@/lib/utils/memoryClean";
import { generateId } from "@/lib/utils/formatters";

const MAX_FILES = 20;
const FORMATS: { value: TargetImageFormat; label: string }[] = [
  { value: "webp", label: "WebP" },
  { value: "png", label: "PNG" },
  { value: "jpg", label: "JPG" },
  { value: "avif", label: "AVIF" },
];

export default function ImageConverterPage() {
  const [items, setItems] = useState<BatchFileItem[]>([]);
  const [globalFormat, setGlobalFormat] = useState<TargetImageFormat>("webp");
  const [quality, setQuality] = useState<number>(90);
  const [isConverting, setIsConverting] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const { createUrl, revokeUrl, revokeAll } = useObjectUrlRegistry();
  const { showToast } = useToast();

  const handleFilesAccepted = useCallback(
    (files: File[]) => {
      setItems((prev) => {
        const remainingSlots = Math.max(0, MAX_FILES - prev.length);
        const accepted = files.slice(0, remainingSlots);
        const nextItems: BatchFileItem[] = accepted.map((file) => ({
          id: generateId(),
          file,
          previewUrl: createUrl(file),
          status: "idle",
          targetFormat: globalFormat,
        }));
        return [...prev, ...nextItems];
      });
    },
    [createUrl, globalFormat]
  );

  const handleApplyGlobalFormat = (format: TargetImageFormat) => {
    setGlobalFormat(format);
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        targetFormat: format,
        status: item.status === "done" ? "idle" : item.status,
        outputBlob: undefined,
        outputSize: undefined,
        outputFilename: undefined,
      }))
    );
  };

  const handleItemFormatChange = (id: string, format: TargetImageFormat) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              targetFormat: format,
              status: "idle",
              outputBlob: undefined,
              outputSize: undefined,
              outputFilename: undefined,
            }
          : item
      )
    );
  };

  const handleRemove = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeUrl(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleReset = () => {
    revokeAll();
    setItems([]);
  };

  const handleConvertAll = async () => {
    if (items.length === 0 || isConverting) return;
    setIsConverting(true);

    for (const current of items) {
      const targetFormat = current.targetFormat ?? globalFormat;
      setItems((prev) =>
        prev.map((item) =>
          item.id === current.id
            ? { ...item, status: "processing", errorMessage: undefined }
            : item
        )
      );

      try {
        const result = await convertImageFile(
          current.file,
          targetFormat,
          quality / 100
        );
        setItems((prev) =>
          prev.map((item) =>
            item.id === current.id
              ? {
                  ...item,
                  status: "done",
                  outputBlob: result.blob,
                  outputFilename: result.filename,
                  outputSize: result.blob.size,
                }
              : item
          )
        );
      } catch (err) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === current.id
              ? {
                  ...item,
                  status: "error",
                  errorMessage:
                    err instanceof Error ? err.message : "Gagal mengonversi file",
                }
              : item
          )
        );
      }
    }

    setIsConverting(false);
    showToast(`Konversi ${items.length} gambar selesai.`, "success");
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
        "qtools-converted-images.zip"
      );
      showToast(`${doneItems.length} file berhasil diunduh sebagai ZIP.`, "success");
    } finally {
      setIsZipping(false);
    }
  };

  const doneCount = items.filter((i) => i.status === "done").length;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <ClayBadge tone="teal">
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Batch Image Converter</span>
          </ClayBadge>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
            Konversi Gambar Massal
          </h1>
          <p className="text-sm sm:text-base font-medium text-slate-600 max-w-2xl">
            Ubah hingga {MAX_FILES} gambar (JPG, PNG, WebP, AVIF, BMP, ICO) ke
            format web modern sekaligus di browser Anda.
          </p>
        </div>

        {items.length > 0 && (
          <ClayButton
            variant="neutral"
            size="sm"
            icon={<Trash2 className="w-4 h-4" strokeWidth={2.5} />}
            onClick={handleReset}
            disabled={isConverting}
          >
            Reset Semua
          </ClayButton>
        )}
      </div>

      {/* Dropzone */}
      <ClayCard className="p-5 sm:p-7">
        <ClayDropzone
          accent="teal"
          multiple
          maxFiles={MAX_FILES}
          enablePaste
          disabled={isConverting || items.length >= MAX_FILES}
          onFilesAccepted={handleFilesAccepted}
          accept={{
            "image/jpeg": [".jpg", ".jpeg"],
            "image/png": [".png"],
            "image/webp": [".webp"],
            "image/avif": [".avif"],
            "image/bmp": [".bmp"],
            "image/x-icon": [".ico"],
            "image/vnd.microsoft.icon": [".ico"],
          }}
          title={
            items.length >= MAX_FILES
              ? `Batas maksimal ${MAX_FILES} file tercapai`
              : "Tarik & lepas gambar di sini, atau klik untuk memilih"
          }
          subtitle={`Mendukung JPG, PNG, WebP, AVIF, BMP, ICO (maks. ${MAX_FILES} file per batch)`}
        />
      </ClayCard>

      {/* Controls & File List */}
      {items.length > 0 && (
        <div className="space-y-5">
          <ClayCard className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Format Tujuan Global ({items.length}/{MAX_FILES} File)
                </p>
                <div className="flex flex-wrap gap-2">
                  {FORMATS.map((fmt) => {
                    const active = globalFormat === fmt.value;
                    return (
                      <ClayButton
                        key={fmt.value}
                        size="sm"
                        variant={active ? "teal" : "neutral"}
                        disabled={isConverting}
                        onClick={() => handleApplyGlobalFormat(fmt.value)}
                      >
                        {fmt.label}
                      </ClayButton>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <ClayButton
                  variant="teal"
                  size="md"
                  loading={isConverting}
                  icon={<Sparkles className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={handleConvertAll}
                >
                  {isConverting ? "Mengonversi..." : `Konversi ${items.length} Gambar`}
                </ClayButton>

                {doneCount > 0 && (
                  <ClayButton
                    variant="primary"
                    size="md"
                    loading={isZipping}
                    icon={<Archive className="w-4 h-4" strokeWidth={2.5} />}
                    onClick={handleDownloadZip}
                  >
                    Unduh Semua (.ZIP)
                  </ClayButton>
                )}
              </div>
            </div>

            <div className="max-w-md pt-1">
              <ClaySlider
                label="Kualitas Output (JPG / WebP / AVIF)"
                min={50}
                max={100}
                step={5}
                value={quality}
                valueSuffix="%"
                accentColor="#10B981"
                onChange={setQuality}
                disabled={isConverting}
              />
            </div>
          </ClayCard>

          <BatchFileList
            items={items}
            onRemove={handleRemove}
            onDownload={handleDownloadOne}
            onFormatChange={handleItemFormatChange}
            showFormatSelector
            accentVariant="teal"
          />
        </div>
      )}
    </div>
  );
}
