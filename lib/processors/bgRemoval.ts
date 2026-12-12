"use client";

import { generateId } from "@/lib/utils/formatters";

export interface BgRemovalProgress {
  phase: "download" | "compute";
  percent: number;
  label: string;
}

type WorkerResponse =
  | {
      type: "progress";
      id: string;
      phase: "download" | "compute";
      percent: number;
      label: string;
    }
  | {
      type: "done";
      id: string;
      blob: Blob;
    }
  | {
      type: "error";
      id: string;
      message: string;
    };

interface PendingJob {
  resolve: (blob: Blob) => void;
  reject: (err: Error) => void;
  onProgress?: (progress: BgRemovalProgress) => void;
}

let workerInstance: Worker | null = null;
const pendingJobs = new Map<string, PendingJob>();

function getBgRemovalWorker(): Worker | null {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return null;
  }

  if (!workerInstance) {
    try {
      workerInstance = new Worker(
        new URL("../workers/bgRemoval.worker.ts", import.meta.url),
        { type: "module" }
      );

      workerInstance.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        const job = pendingJobs.get(msg.id);
        if (!job) return;

        if (msg.type === "progress") {
          job.onProgress?.({
            phase: msg.phase,
            percent: msg.percent,
            label: msg.label,
          });
        } else if (msg.type === "done") {
          pendingJobs.delete(msg.id);
          job.resolve(msg.blob);
        } else if (msg.type === "error") {
          pendingJobs.delete(msg.id);
          job.reject(new Error(msg.message));
        }
      };

      workerInstance.onerror = (event) => {
        const err = new Error(
          event.message || "Terjadi kesalahan pada Web Worker AI."
        );
        pendingJobs.forEach((job) => job.reject(err));
        pendingJobs.clear();
        workerInstance?.terminate();
        workerInstance = null;
      };
    } catch {
      return null;
    }
  }

  return workerInstance;
}

export async function removeImageBackground(
  file: File,
  onProgress?: (progress: BgRemovalProgress) => void,
  maxDimension?: number
): Promise<Blob> {
  const worker = getBgRemovalWorker();

  if (worker) {
    return await new Promise<Blob>((resolve, reject) => {
      const id = generateId();
      pendingJobs.set(id, { resolve, reject, onProgress });
      worker.postMessage({ id, file, maxDimension });
    });
  }

  // Fallback if Web Workers are unavailable
  const { removeBackground } = await import("@imgly/background-removal");
  return await removeBackground(file, {
    model: "isnet_fp16",
    proxyToWorker: true,
    progress: (key: string, current: number, total: number) => {
      if (!onProgress) return;
      const ratio = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
      const percent = Math.round(ratio * 100);
      const isFetch = key.toLowerCase().includes("fetch");

      onProgress({
        phase: isFetch ? "download" : "compute",
        percent,
        label: isFetch
          ? `Mengunduh model AI lokal (${percent}%)...`
          : `Memisahkan objek dari latar (${percent}%)...`,
      });
    },
  });
}

export type PasFotoPreset = "original" | "2x3" | "3x4" | "4x6";

const PAS_FOTO_RATIOS: Record<Exclude<PasFotoPreset, "original">, number> = {
  "2x3": 2 / 3,
  "3x4": 3 / 4,
  "4x6": 4 / 6,
};

/**
 * Exports the processed transparent PNG with optional solid background color
 * and optional Indonesian Pas Foto aspect-ratio crop (top-biased to preserve head framing).
 */
export async function exportProcessedImage(
  transparentBlob: Blob,
  options: {
    backgroundColor: string | null;
    pasFotoPreset: PasFotoPreset;
  }
): Promise<Blob> {
  const { backgroundColor, pasFotoPreset } = options;

  if (backgroundColor === null && pasFotoPreset === "original") {
    return transparentBlob;
  }

  const objectUrl = URL.createObjectURL(transparentBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("Gagal memuat gambar hasil untuk komposisi."));
      image.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (pasFotoPreset !== "original") {
      const targetRatio = PAS_FOTO_RATIOS[pasFotoPreset];
      const currentRatio = srcW / srcH;

      if (currentRatio > targetRatio) {
        // Image is wider than target -> crop width (centered)
        sw = Math.round(srcH * targetRatio);
        sx = Math.round((srcW - sw) / 2);
      } else if (currentRatio < targetRatio) {
        // Image is taller than target -> crop height (slightly top-biased for portraits)
        sh = Math.round(srcW / targetRatio);
        sy = Math.round((srcH - sh) * 0.2);
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = sw;
    canvas.height = sh;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context tidak tersedia.");

    if (backgroundColor !== null) {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal mengekspor PNG hasil akhir."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
