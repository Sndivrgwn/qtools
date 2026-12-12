"use client";

import { replaceFileExtension } from "@/lib/utils/formatters";

export type TargetImageFormat = "png" | "jpg" | "webp" | "avif";

export interface ConvertResult {
  blob: Blob;
  filename: string;
  width: number;
  height: number;
}

async function loadImageToCanvas(
  file: File,
  fillWhiteBackground: boolean
): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Gagal membaca gambar: ${file.name}`));
      image.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context tidak tersedia di browser ini.");
    }

    if (fillWhiteBackground) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, 0, 0);
    return { canvas, ctx };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Gagal mengekspor ke ${mimeType}`));
      },
      mimeType,
      quality
    );
  });
}

export async function convertImageFile(
  file: File,
  targetFormat: TargetImageFormat,
  quality = 0.9
): Promise<ConvertResult> {
  const { canvas, ctx } = await loadImageToCanvas(file, targetFormat === "jpg");
  const filename = replaceFileExtension(file.name, targetFormat);

  let blob: Blob;

  if (targetFormat === "png") {
    blob = await canvasToBlob(canvas, "image/png");
  } else if (targetFormat === "jpg") {
    blob = await canvasToBlob(canvas, "image/jpeg", quality);
  } else if (targetFormat === "webp") {
    try {
      const { encode } = await import("@jsquash/webp");
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const buffer = await encode(imageData, {
        quality: Math.round(quality * 100),
      });
      blob = new Blob([buffer], { type: "image/webp" });
    } catch {
      blob = await canvasToBlob(canvas, "image/webp", quality);
    }
  } else {
    // AVIF via @jsquash/avif single-threaded Wasm encoder
    // (avoids Emscripten pthread worker circular-bundling hang in Turbopack)
    const [{ default: avifEncFactory }, { defaultOptions }] = await Promise.all([
      import("@jsquash/avif/codec/enc/avif_enc.js"),
      import("@jsquash/avif/meta.js"),
    ]);
    const avifModule = await avifEncFactory({
      noInitialRun: true,
      locateFile: () => "/wasm/avif_enc.wasm",
    });
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const encoded = avifModule.encode(
      imageData.data,
      canvas.width,
      canvas.height,
      {
        ...defaultOptions,
        quality: Math.round(quality * 100),
      }
    );
    if (!encoded) {
      throw new Error("Gagal mengonversi gambar ke format AVIF.");
    }
    blob = new Blob([encoded.buffer as ArrayBuffer], { type: "image/avif" });
  }

  return {
    blob,
    filename,
    width: canvas.width,
    height: canvas.height,
  };
}
