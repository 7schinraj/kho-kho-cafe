"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const viewport = window.visualViewport;
  viewport?.addEventListener("resize", onChange);
  return () => viewport?.removeEventListener("resize", onChange);
}

// True while a phone's on-screen keyboard is up (the visual viewport shrinks well below the window).
export function useKeyboardOpen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      const viewport = window.visualViewport;
      return viewport ? window.innerHeight - viewport.height > 140 : false;
    },
    () => false,
  );
}
