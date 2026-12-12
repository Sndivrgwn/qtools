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

/**
 * Composites a transparent PNG blob over a solid background color
 * and returns a full-resolution PNG blob.
 */
export async function compositeBackgroundColor(
  transparentBlob: Blob,
  backgroundColor: string
): Promise<Blob> {
  const objectUrl = URL.createObjectURL(transparentBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("Gagal memuat gambar hasil untuk komposisi."));
      image.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context tidak tersedia.");

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Gagal mengekspor PNG dengan warna latar."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
