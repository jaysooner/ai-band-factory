"use client";

import { useCallback, useEffect, useState } from "react";

/** Copies a link to the clipboard. `copied` stays true for two seconds afterwards. */
export function useCopyLink() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = useCallback(async (url: string | null | undefined) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // No clipboard access (plain-http page or a denied permission): let the user copy it by hand.
      window.prompt("Copy this link:", url);
    }
  }, []);

  return { copied, copy };
}
