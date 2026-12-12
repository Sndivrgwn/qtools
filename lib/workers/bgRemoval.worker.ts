/// <reference lib="webworker" />

interface RemoveBgWorkerRequest {
  id: string;
  file: Blob;
  maxDimension?: number;
}

type RemoveBgWorkerResponse =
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

// Prevent ONNX Runtime WASM from saturating 100% of all CPU cores
// and making the user's browser/OS feel sluggish.
try {
  const realCores = self.navigator?.hardwareConcurrency || 4;
  const gentleThreads = Math.max(2, Math.min(4, Math.floor(realCores / 2)));
  Object.defineProperty(self.navigator, "hardwareConcurrency", {
    value: gentleThreads,
    configurable: true,
  });
} catch {
  // Ignore if browser disallows overriding WorkerNavigator.hardwareConcurrency
}

async function detectWebGpu(): Promise<boolean> {
  try {
    const nav = self.navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown> };
    };
    if (!nav?.gpu?.requestAdapter) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

/**
 * Downscales oversized images using OffscreenCanvas before feeding into AI,
 * drastically reducing RAM spikes and pixel-loop CPU load while keeping sharp HD output.
 */
async function downscaleIfNeeded(
  blob: Blob,
  maxDimension?: number
): Promise<Blob> {
  if (
    !maxDimension ||
    typeof createImageBitmap !== "function" ||
    typeof OffscreenCanvas === "undefined"
  ) {
    return blob;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob);
    const { width, height } = bitmap;
    const longest = Math.max(width, height);

    if (longest <= maxDimension) {
      return blob;
    }

    const scale = maxDimension / longest;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = new OffscreenCanvas(targetW, targetH);
    const ctx = canvas.getContext("2d");
    if (!ctx) return blob;

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    return await canvas.convertToBlob({ type: "image/png" });
  } catch {
    return blob;
  } finally {
    bitmap?.close();
  }
}

let cachedDevice: "gpu" | "cpu" | null = null;

self.onmessage = async (event: MessageEvent<RemoveBgWorkerRequest>) => {
  const { id, file, maxDimension } = event.data;

  try {
    const { removeBackground } = await import("@imgly/background-removal");

    if (cachedDevice === null) {
      cachedDevice = (await detectWebGpu()) ? "gpu" : "cpu";
    }

    const preparedBlob = await downscaleIfNeeded(file, maxDimension);

    let lastPercent = -1;
    let lastPhase: "download" | "compute" | null = null;

    const handleProgress = (key: string, current: number, total: number) => {
      const ratio = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
      const percent = Math.round(ratio * 100);
      const isFetch = key.toLowerCase().includes("fetch");
      const phase: "download" | "compute" = isFetch ? "download" : "compute";

      if (phase === lastPhase && percent === lastPercent) return;
      lastPhase = phase;
      lastPercent = percent;

      const msg: RemoveBgWorkerResponse = {
        type: "progress",
        id,
        phase,
        percent,
        label: isFetch
          ? `Mengunduh model AI lokal (${percent}%)...`
          : `Memisahkan objek dari latar (${percent}%)...`,
      };
      self.postMessage(msg);
    };

    let resultBlob: Blob;

    try {
      resultBlob = await removeBackground(preparedBlob, {
        model: "isnet_fp16",
        device: cachedDevice,
        proxyToWorker: false,
        progress: handleProgress,
      });
    } catch (firstErr) {
      // Fallback to CPU if WebGPU fails on this device/driver
      if (cachedDevice === "gpu") {
        cachedDevice = "cpu";
        resultBlob = await removeBackground(preparedBlob, {
          model: "isnet_fp16",
          device: "cpu",
          proxyToWorker: false,
          progress: handleProgress,
        });
      } else {
        throw firstErr;
      }
    }

    const doneMsg: RemoveBgWorkerResponse = {
      type: "done",
      id,
      blob: resultBlob,
    };
    self.postMessage(doneMsg);
  } catch (err) {
    const errorMsg: RemoveBgWorkerResponse = {
      type: "error",
      id,
      message:
        err instanceof Error
          ? err.message
          : "Gagal menghapus background gambar.",
    };
    self.postMessage(errorMsg);
  }
};
