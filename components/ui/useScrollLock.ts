"use client";

import { useEffect } from "react";

let locks = 0;

// Stops the page behind a bottom sheet from scrolling (counted, so nested sheets unlock correctly).
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    if (locks === 0) root.style.overflow = "hidden";
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) root.style.overflow = "";
    };
  }, [active]);
}
