"use client";

export interface CompressOptions {
  /** Quality percentage from 10 to 100 */
  quality: number;
  /** Optional max width or height in pixels; undefined keeps original dimensions */
  maxDimension?: number;
}

export interface CompressResult {
  blob: Blob;
  filename: string;
  originalSize: number;
  compressedSize: number;
}

export async function compressImageFile(
  file: File,
  options: CompressOptions
): Promise<CompressResult> {
  const imageCompression = (await import("browser-image-compression")).default;

  const initialQuality = Math.max(0.1, Math.min(1, options.quality / 100));

  const compressedFile = await imageCompression(file, {
    useWebWorker: true,
    initialQuality,
    maxWidthOrHeight: options.maxDimension,
    alwaysKeepResolution: !options.maxDimension,
    fileType: file.type || "image/jpeg",
    maxIteration: 10,
  });

  return {
    blob: compressedFile,
    filename: file.name,
    originalSize: file.size,
    compressedSize: compressedFile.size,
  };
}
