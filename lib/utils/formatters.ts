export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value >= 100 || i === 0 ? Math.round(value) : value.toFixed(1)} ${sizes[i]}`;
}

export function formatSavingsPercent(originalBytes: number, newBytes: number): string {
  if (originalBytes <= 0) return "0%";
  const diff = ((originalBytes - newBytes) / originalBytes) * 100;
  if (diff >= 0) {
    return `-${Math.round(diff)}%`;
  }
  return `+${Math.round(Math.abs(diff))}%`;
}

export function replaceFileExtension(filename: string, newExt: string): string {
  const cleanExt = newExt.replace(/^\./, "").toLowerCase();
  const lastDot = filename.lastIndexOf(".");
  const baseName = lastDot > 0 ? filename.slice(0, lastDot) : filename;
  return `${baseName}.${cleanExt}`;
}

export function getFileBaseName(filename: string): string {
  const lastDot = filename.lastIndexOf(".");
  return lastDot > 0 ? filename.slice(0, lastDot) : filename;
}

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
