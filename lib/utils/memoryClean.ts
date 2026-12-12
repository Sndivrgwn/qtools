"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Tracks created Blob Object URLs and guarantees URL.revokeObjectURL()
 * is called on reset or component unmount to prevent browser memory leaks.
 */
export function useObjectUrlRegistry() {
  const urlsRef = useRef<Set<string>>(new Set());

  const createUrl = useCallback((blob: Blob | MediaSource): string => {
    const url = URL.createObjectURL(blob);
    urlsRef.current.add(url);
    return url;
  }, []);

  const revokeUrl = useCallback((url?: string | null) => {
    if (!url) return;
    if (urlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      urlsRef.current.delete(url);
    } else if (url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const revokeAll = useCallback(() => {
    urlsRef.current.forEach((url) => {
      URL.revokeObjectURL(url);
    });
    urlsRef.current.clear();
  }, []);

  useEffect(() => {
    const registry = urlsRef.current;
    return () => {
      registry.forEach((url) => {
        URL.revokeObjectURL(url);
      });
      registry.clear();
    };
  }, []);

  return { createUrl, revokeUrl, revokeAll };
}
