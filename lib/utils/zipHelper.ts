"use client";

import JSZip from "jszip";
import { saveAs } from "file-saver";

export interface ZipEntry {
  filename: string;
  blob: Blob;
}

export function downloadBlob(blob: Blob, filename: string): void {
  saveAs(blob, filename);
}

export async function downloadAsZip(
  entries: ZipEntry[],
  zipFilename: string
): Promise<void> {
  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const entry of entries) {
    let finalName = entry.filename;
    const count = usedNames.get(finalName) ?? 0;
    if (count > 0) {
      const lastDot = finalName.lastIndexOf(".");
      if (lastDot > 0) {
        finalName = `${finalName.slice(0, lastDot)} (${count})${finalName.slice(lastDot)}`;
      } else {
        finalName = `${finalName} (${count})`;
      }
    }
    usedNames.set(entry.filename, count + 1);
    zip.file(finalName, entry.blob);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  saveAs(zipBlob, zipFilename.endsWith(".zip") ? zipFilename : `${zipFilename}.zip`);
}
