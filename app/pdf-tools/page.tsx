"use client";

import React, { useCallback, useState } from "react";
import {
  FileText,
  Images,
  Layers,
  Scissors,
  Download,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { ClayCard } from "@/components/clay/ClayCard";
import { ClayButton } from "@/components/clay/ClayButton";
import { ClayDropzone } from "@/components/clay/ClayDropzone";
import { ClayBadge } from "@/components/clay/ClayBadge";
import { useToast } from "@/components/clay/ClayToast";
import {
  SortableFileGrid,
  type SortableFileItem,
} from "@/components/tools/SortableFileGrid";
import {
  imagesToPdf,
  mergePdfs,
  getPdfPageCount,
  parsePageRanges,
  extractPdfPages,
  type PdfOrientation,
  type PdfMargin,
} from "@/lib/processors/pdfProcessor";
import { downloadBlob } from "@/lib/utils/zipHelper";
import { useObjectUrlRegistry } from "@/lib/utils/memoryClean";
import {
  formatFileSize,
  generateId,
  getFileBaseName,
} from "@/lib/utils/formatters";

type PdfTab = "images-to-pdf" | "merge-pdf" | "split-pdf";

function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  const result = [...list];
  const [removed] = result.splice(fromIndex, 1);
  result.splice(toIndex, 0, removed);
  return result;
}

export default function PdfToolsPage() {
  const [activeTab, setActiveTab] = useState<PdfTab>("images-to-pdf");

  // Images-to-PDF state
  const [imageItems, setImageItems] = useState<SortableFileItem[]>([]);
  const [orientation, setOrientation] = useState<PdfOrientation>("portrait");
  const [margin, setMargin] = useState<PdfMargin>("small");

  // Merge PDF state
  const [pdfItems, setPdfItems] = useState<SortableFileItem[]>([]);

  // Split / Extract PDF state
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [splitPageCount, setSplitPageCount] = useState<number>(0);
  const [pageRangeInput, setPageRangeInput] = useState<string>("1");

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { createUrl, revokeUrl, revokeAll } = useObjectUrlRegistry();
  const { showToast } = useToast();

  const handleImagesAccepted = useCallback(
    (files: File[]) => {
      setErrorMessage(null);
      const next: SortableFileItem[] = files.map((file) => ({
        id: generateId(),
        file,
        previewUrl: createUrl(file),
      }));
      setImageItems((prev) => [...prev, ...next]);
    },
    [createUrl]
  );

  const handlePdfsAccepted = useCallback(async (files: File[]) => {
    setErrorMessage(null);
    const next: SortableFileItem[] = await Promise.all(
      files.map(async (file) => {
        let metaLabel = "PDF";
        try {
          const count = await getPdfPageCount(file);
          metaLabel = `${count} halaman`;
        } catch {
          metaLabel = "Dokumen PDF";
        }
        return {
          id: generateId(),
          file,
          metaLabel,
        };
      })
    );
    setPdfItems((prev) => [...prev, ...next]);
  }, []);

  const handleSplitPdfAccepted = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const count = await getPdfPageCount(file);
      setSplitFile(file);
      setSplitPageCount(count);
      setPageRangeInput(count > 1 ? `1-${Math.min(3, count)}` : "1");
    } catch {
      setErrorMessage(
        "Gagal membaca PDF. Pastikan file valid dan tidak terkunci password."
      );
    }
  }, []);

  const handleRemoveImage = (id: string) => {
    setItemsCleanupImage(id);
  };

  const setItemsCleanupImage = (id: string) => {
    setImageItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) revokeUrl(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleRemovePdf = (id: string) => {
    setPdfItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleResetCurrent = () => {
    setErrorMessage(null);
    if (activeTab === "images-to-pdf") {
      revokeAll();
      setImageItems([]);
    } else if (activeTab === "merge-pdf") {
      setPdfItems([]);
    } else {
      setSplitFile(null);
      setSplitPageCount(0);
      setPageRangeInput("1");
    }
  };

  const handleBuildImagesPdf = async () => {
    if (imageItems.length === 0 || isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const blob = await imagesToPdf(
        imageItems.map((i) => i.file),
        orientation,
        margin
      );
      downloadBlob(blob, "qtools-images-to-pdf.pdf");
      showToast("PDF berhasil dibuat dan diunduh.", "success");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal membuat PDF dari gambar."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMergePdfs = async () => {
    if (pdfItems.length < 2 || isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const blob = await mergePdfs(pdfItems.map((i) => i.file));
      downloadBlob(blob, "qtools-merged.pdf");
      showToast(`${pdfItems.length} file PDF berhasil digabungkan.`, "success");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gagal menggabungkan PDF. Pastikan file tidak terenkripsi password."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExtractPdf = async () => {
    if (!splitFile || isProcessing) return;
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const indices = parsePageRanges(pageRangeInput, splitPageCount);
      const blob = await extractPdfPages(splitFile, indices);
      const outName = `${getFileBaseName(splitFile.name)}-extracted.pdf`;
      downloadBlob(blob, outName);
      showToast(`${indices.length} halaman berhasil diekstrak ke ${outName}.`, "success");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Gagal mengekstrak halaman PDF."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const hasCurrentItems =
    activeTab === "images-to-pdf"
      ? imageItems.length > 0
      : activeTab === "merge-pdf"
      ? pdfItems.length > 0
      : splitFile !== null;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <ClayBadge tone="amber">
            <FileText className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span>Quick PDF Utility</span>
          </ClayBadge>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-800 tracking-tight">
            Olah Dokumen PDF Instan
          </h1>
          <p className="text-sm sm:text-base font-medium text-slate-600 max-w-2xl">
            Gabungkan foto menjadi satu dokumen PDF atau satukan beberapa file
            PDF secara aman 100% di browser Anda.
          </p>
        </div>

        {hasCurrentItems && (
          <ClayButton
            variant="neutral"
            size="sm"
            icon={<Trash2 className="w-4 h-4" strokeWidth={2.5} />}
            onClick={handleResetCurrent}
            disabled={isProcessing}
          >
            Reset Daftar
          </ClayButton>
        )}
      </div>

      {/* Mode Switcher Tabs */}
      <div className="inline-flex flex-wrap clay-card-sm p-1.5 gap-2">
        <ClayButton
          size="sm"
          variant={activeTab === "images-to-pdf" ? "amber" : "neutral"}
          icon={<Images className="w-4 h-4" strokeWidth={2.5} />}
          onClick={() => {
            setActiveTab("images-to-pdf");
            setErrorMessage(null);
          }}
        >
          Images to PDF
        </ClayButton>
        <ClayButton
          size="sm"
          variant={activeTab === "merge-pdf" ? "amber" : "neutral"}
          icon={<Layers className="w-4 h-4" strokeWidth={2.5} />}
          onClick={() => {
            setActiveTab("merge-pdf");
            setErrorMessage(null);
          }}
        >
          Merge PDF
        </ClayButton>
        <ClayButton
          size="sm"
          variant={activeTab === "split-pdf" ? "amber" : "neutral"}
          icon={<Scissors className="w-4 h-4" strokeWidth={2.5} />}
          onClick={() => {
            setActiveTab("split-pdf");
            setErrorMessage(null);
          }}
        >
          Split / Ekstrak PDF
        </ClayButton>
      </div>

      {errorMessage && (
        <div className="clay-card-sm p-4 border-rose-200 bg-rose-50/90 text-rose-700 flex items-center gap-3 text-sm font-bold">
          <AlertCircle className="w-5 h-5 shrink-0" strokeWidth={2.5} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB A: Images to PDF */}
      {activeTab === "images-to-pdf" && (
        <div className="space-y-6">
          <ClayCard className="p-5 sm:p-7">
            <ClayDropzone
              accent="amber"
              multiple
              enablePaste
              disabled={isProcessing}
              onFilesAccepted={handleImagesAccepted}
              accept={{
                "image/jpeg": [".jpg", ".jpeg"],
                "image/png": [".png"],
                "image/webp": [".webp"],
              }}
              title="Tarik & lepas gambar JPG atau PNG untuk dijadikan PDF"
              subtitle="Anda bisa mengunggah banyak gambar sekaligus lalu mengatur urutannya sebelum diekspor."
            />
          </ClayCard>

          {imageItems.length > 0 && (
            <div className="space-y-5">
              <ClayCard className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="flex flex-wrap items-center gap-6">
                  {/* Orientation */}
                  <div className="space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Orientasi Halaman
                    </p>
                    <div className="flex gap-2">
                      {(["portrait", "landscape"] as PdfOrientation[]).map(
                        (opt) => (
                          <ClayButton
                            key={opt}
                            size="sm"
                            variant={orientation === opt ? "amber" : "neutral"}
                            onClick={() => setOrientation(opt)}
                          >
                            {opt === "portrait" ? "Portrait" : "Landscape"}
                          </ClayButton>
                        )
                      )}
                    </div>
                  </div>

                  {/* Margin */}
                  <div className="space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Margin Halaman
                    </p>
                    <div className="flex gap-2">
                      {(
                        [
                          { value: "none", label: "Tanpa Margin" },
                          { value: "small", label: "Kecil" },
                          { value: "medium", label: "Sedang" },
                        ] as { value: PdfMargin; label: string }[]
                      ).map((opt) => (
                        <ClayButton
                          key={opt.value}
                          size="sm"
                          variant={margin === opt.value ? "amber" : "neutral"}
                          onClick={() => setMargin(opt.value)}
                        >
                          {opt.label}
                        </ClayButton>
                      ))}
                    </div>
                  </div>
                </div>

                <ClayButton
                  variant="amber"
                  size="md"
                  loading={isProcessing}
                  icon={<Download className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={handleBuildImagesPdf}
                >
                  Buat &amp; Unduh PDF ({imageItems.length} Gambar)
                </ClayButton>
              </ClayCard>

              <SortableFileGrid
                mode="image"
                items={imageItems}
                onReorder={(from, to) =>
                  setImageItems((prev) => reorderList(prev, from, to))
                }
                onRemove={handleRemoveImage}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB B: Merge PDF */}
      {activeTab === "merge-pdf" && (
        <div className="space-y-6">
          <ClayCard className="p-5 sm:p-7">
            <ClayDropzone
              accent="amber"
              multiple
              disabled={isProcessing}
              onFilesAccepted={handlePdfsAccepted}
              accept={{
                "application/pdf": [".pdf"],
              }}
              title="Tarik & lepas 2 atau lebih file PDF untuk digabungkan"
              subtitle="Urutan dokumen dapat diatur ulang dengan drag-and-drop sebelum digabung menjadi satu PDF utuh."
            />
          </ClayCard>

          {pdfItems.length > 0 && (
            <div className="space-y-5">
              <ClayCard className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Dokumen Siap Digabung
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-slate-800 mt-1">
                    {pdfItems.length} file PDF dipilih
                    {pdfItems.length < 2 && (
                      <span className="text-amber-600 font-semibold ml-2">
                        (Tambahkan minimal 1 file PDF lagi)
                      </span>
                    )}
                  </p>
                </div>

                <ClayButton
                  variant="amber"
                  size="md"
                  disabled={pdfItems.length < 2}
                  loading={isProcessing}
                  icon={<Download className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={handleMergePdfs}
                >
                  Gabungkan &amp; Unduh PDF
                </ClayButton>
              </ClayCard>

              <SortableFileGrid
                mode="pdf"
                items={pdfItems}
                onReorder={(from, to) =>
                  setPdfItems((prev) => reorderList(prev, from, to))
                }
                onRemove={handleRemovePdf}
              />
            </div>
          )}
        </div>
      )}

      {/* TAB C: Split / Extract PDF */}
      {activeTab === "split-pdf" && (
        <div className="space-y-6">
          <ClayCard className="p-5 sm:p-7">
            <ClayDropzone
              accent="amber"
              multiple={false}
              disabled={isProcessing}
              onFilesAccepted={handleSplitPdfAccepted}
              accept={{
                "application/pdf": [".pdf"],
              }}
              title="Tarik & lepas 1 file PDF untuk diekstrak halamannya"
              subtitle="Pilih halaman tertentu (misal 1-3, 5) dan simpan sebagai file PDF baru secara instan."
            />
          </ClayCard>

          {splitFile && (
            <ClayCard className="p-5 sm:p-7 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border-2 border-white shadow-inner flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" strokeWidth={2.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-extrabold text-slate-800 truncate">
                      {splitFile.name}
                    </p>
                    <p className="text-xs font-semibold text-slate-500">
                      {formatFileSize(splitFile.size)} &bull; {splitPageCount}{" "}
                      halaman
                    </p>
                  </div>
                </div>

                <ClayButton
                  variant="amber"
                  size="md"
                  loading={isProcessing}
                  icon={<Download className="w-4 h-4" strokeWidth={2.5} />}
                  onClick={handleExtractPdf}
                >
                  Ekstrak &amp; Unduh PDF
                </ClayButton>
              </div>

              <div className="space-y-3">
                <label className="block space-y-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Rentang Halaman yang Diambil (1 – {splitPageCount})
                  </span>
                  <input
                    type="text"
                    value={pageRangeInput}
                    onChange={(e) => setPageRangeInput(e.target.value)}
                    placeholder="Contoh: 1-3, 5, 7-9"
                    className="clay-inset w-full px-4 py-3 text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <ClayButton
                    size="sm"
                    variant="neutral"
                    onClick={() => setPageRangeInput("1")}
                  >
                    Halaman 1 Saja
                  </ClayButton>
                  {splitPageCount >= 2 && (
                    <ClayButton
                      size="sm"
                      variant="neutral"
                      onClick={() =>
                        setPageRangeInput(`1-${Math.ceil(splitPageCount / 2)}`)
                      }
                    >
                      Separuh Pertama (1–{Math.ceil(splitPageCount / 2)})
                    </ClayButton>
                  )}
                  {splitPageCount >= 2 && (
                    <ClayButton
                      size="sm"
                      variant="neutral"
                      onClick={() =>
                        setPageRangeInput(
                          `${Math.ceil(splitPageCount / 2) + 1}-${splitPageCount}`
                        )
                      }
                    >
                      Separuh Akhir ({Math.ceil(splitPageCount / 2) + 1}–
                      {splitPageCount})
                    </ClayButton>
                  )}
                </div>
              </div>
            </ClayCard>
          )}
        </div>
      )}
    </div>
  );
}
