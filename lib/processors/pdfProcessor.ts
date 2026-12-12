"use client";

export type PdfOrientation = "portrait" | "landscape";
export type PdfMargin = "none" | "small" | "medium";

const MARGIN_POINTS: Record<PdfMargin, number> = {
  none: 0,
  small: 24,
  medium: 48,
};

// A4 dimensions in PDF points (72 dpi)
const A4_PORTRAIT: [number, number] = [595.28, 841.89];
const A4_LANDSCAPE: [number, number] = [841.89, 595.28];

async function normalizeImageToPngBytes(file: File): Promise<Uint8Array> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Gagal memuat gambar: ${file.name}`));
      image.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context tidak tersedia.");
    ctx.drawImage(img, 0, 0);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (b) resolve(b);
        else reject(new Error("Gagal mengonversi gambar ke PNG."));
      }, "image/png");
    });
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function imagesToPdf(
  files: File[],
  orientation: PdfOrientation,
  margin: PdfMargin
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const pdfDoc = await PDFDocument.create();

  const [pageWidth, pageHeight] =
    orientation === "portrait" ? A4_PORTRAIT : A4_LANDSCAPE;
  const marginPt = MARGIN_POINTS[margin];
  const maxWidth = pageWidth - marginPt * 2;
  const maxHeight = pageHeight - marginPt * 2;

  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = file.type.toLowerCase();

    let embeddedImage;
    if (mime === "image/jpeg" || mime === "image/jpg") {
      embeddedImage = await pdfDoc.embedJpg(bytes);
    } else if (mime === "image/png") {
      embeddedImage = await pdfDoc.embedPng(bytes);
    } else {
      const pngBytes = await normalizeImageToPngBytes(file);
      embeddedImage = await pdfDoc.embedPng(pngBytes);
    }

    const scale = Math.min(
      maxWidth / embeddedImage.width,
      maxHeight / embeddedImage.height
    );
    const drawWidth = embeddedImage.width * scale;
    const drawHeight = embeddedImage.height * scale;

    const x = (pageWidth - drawWidth) / 2;
    const y = (pageHeight - drawHeight) / 2;

    const page = pdfDoc.addPage([pageWidth, pageHeight]);
    page.drawImage(embeddedImage, {
      x,
      y,
      width: drawWidth,
      height: drawHeight,
    });
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export async function mergePdfs(files: File[]): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const mergedPdf = await PDFDocument.create();

  for (const file of files) {
    const bytes = await file.arrayBuffer();
    const donorPdf = await PDFDocument.load(bytes);
    const copiedPages = await mergedPdf.copyPages(
      donorPdf,
      donorPdf.getPageIndices()
    );
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  const pdfBytes = await mergedPdf.save();
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
}

/**
 * Parses a human-readable 1-based page range string (e.g. "1-3, 5, 7-9")
 * into sorted, unique 0-based page indices.
 */
export function parsePageRanges(rangeStr: string, totalPages: number): number[] {
  const cleaned = rangeStr.trim();
  if (!cleaned) {
    throw new Error("Masukkan rentang halaman (contoh: 1-3, 5).");
  }

  const indices = new Set<number>();
  const parts = cleaned.split(",").map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    if (part.includes("-")) {
      const [startStr, endStr] = part.split("-").map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 1 ||
        end < start ||
        end > totalPages
      ) {
        throw new Error(
          `Rentang "${part}" tidak valid. Dokumen memiliki ${totalPages} halaman.`
        );
      }
      for (let p = start; p <= end; p++) {
        indices.add(p - 1);
      }
    } else {
      const pageNum = Number(part);
      if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
        throw new Error(
          `Halaman "${part}" tidak valid. Dokumen memiliki ${totalPages} halaman.`
        );
      }
      indices.add(pageNum - 1);
    }
  }

  const sorted = Array.from(indices).sort((a, b) => a - b);
  if (sorted.length === 0) {
    throw new Error("Tidak ada halaman valid yang dipilih.");
  }
  return sorted;
}

export async function extractPdfPages(
  file: File,
  pageIndices: number[]
): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  const bytes = await file.arrayBuffer();
  const donorPdf = await PDFDocument.load(bytes);
  const newPdf = await PDFDocument.create();

  const copiedPages = await newPdf.copyPages(donorPdf, pageIndices);
  copiedPages.forEach((page) => newPdf.addPage(page));

  const pdfBytes = await newPdf.save();
  return new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
}
