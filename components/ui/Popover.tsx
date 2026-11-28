"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useMediaQuery } from "./useMediaQuery";
import { useScrollLock } from "./useScrollLock";

type PopoverProps = {
  /** Visible heading inside the panel; also names the dialog. */
  title: string;
  /** Extra context under the title, shown in the phone sheet (e.g. customer · amount). */
  subtitle?: ReactNode;
  /** Content of the trigger button. */
  trigger: ReactNode;
  triggerLabel: string;
  triggerClassName: (open: boolean) => string;
  /** Desktop panel width, e.g. "w-[340px]". */
  width?: string;
  align?: "left" | "right";
  /**
   * Position the desktop panel against the viewport (portalled) instead of inside the trigger's box,
   * so containers with `overflow: hidden` (e.g. tables) can't clip it. Flips upward near the bottom.
   */
  floating?: boolean;
  /** Rough panel height used to decide whether a floating panel opens upward. */
  estimatedHeight?: number;
  /** Compact panels hide the visible title on desktop (it still names the dialog). */
  compact?: boolean;
  onOpen?: () => void;
  children: (close: () => void) => ReactNode;
};

const GAP = 6;

// Desktop: anchored popover. Phones: bottom sheet, portalled so a blurred ancestor can't trap `position: fixed`.
export function Popover({
  title,
  subtitle,
  trigger,
  triggerLabel,
  triggerClassName,
  width = "w-[340px]",
  align = "right",
  floating = false,
  estimatedHeight = 240,
  compact = false,
  onOpen,
  children,
}: PopoverProps) {
  const asSheet = useMediaQuery("(max-width: 639px)");
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerId = useId();
  const titleId = useId();
  const panelId = useId();
  const isFloating = floating && !asSheet;
  useScrollLock(open && asSheet);

  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) document.getElementById(triggerId)?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const target =
      panel?.querySelector<HTMLElement>('[aria-checked="true"]') ??
      panel?.querySelector<HTMLElement>("button:not([disabled]), a[href], input");
    target?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target) || target.closest?.("[data-layer]")) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // A viewport-positioned panel would drift away from its trigger on scroll/resize, so just close it.
  useEffect(() => {
    if (!open || !isFloating) return;
    const dismiss = () => setOpen(false);
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [open, isFloating]);

  let floatingStyle: CSSProperties | undefined;
  if (isFloating && anchor) {
    const openUp = window.innerHeight - anchor.bottom < estimatedHeight + GAP && anchor.top > estimatedHeight + GAP;
    floatingStyle = {
      position: "fixed",
      ...(openUp ? { bottom: window.innerHeight - anchor.top + GAP } : { top: anchor.bottom + GAP }),
      ...(align === "right" ? { right: window.innerWidth - anchor.right } : { left: anchor.left }),
    };
  }

  const desktopClass = `${isFloating ? "" : `absolute top-[calc(100%+8px)] ${align === "right" ? "right-0" : "left-0"}`} z-50 ${width} max-h-[calc(100dvh-140px)] overflow-y-auto rounded-xl border border-black/[0.08] bg-white ${
    compact ? "p-1.5" : "p-4"
  } shadow-[0_16px_40px_-16px_rgba(19,40,77,0.25)]`;

  const panel = (
    <>
      {asSheet ? (
        <div aria-hidden onClick={() => close(false)} className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]" />
      ) : null}
      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
          }
        }}
        style={floatingStyle}
        className={
          asSheet
            ? "fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[20px] bg-white px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]"
            : desktopClass
        }
      >
        {asSheet ? <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-black/15" /> : null}
        <p id={titleId} className={compact && !asSheet ? "sr-only" : `${subtitle && asSheet ? "" : "mb-3"} text-[15px] font-semibold text-ink`}>
          {title}
        </p>
        {subtitle && asSheet ? <div className="mb-3 text-[13.5px] text-muted">{subtitle}</div> : null}
        {children(() => close())}
      </div>
    </>
  );

  return (
    <div ref={rootRef} className="relative">
      <button
        id={triggerId}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={triggerLabel}
        onClick={(event) => {
          if (open) close();
          else {
            onOpen?.();
            setAnchor(event.currentTarget.getBoundingClientRect());
            setOpen(true);
          }
        }}
        className={triggerClassName(open)}
      >
        {trigger}
      </button>
      {open ? (asSheet || isFloating ? createPortal(panel, document.body) : panel) : null}
    </div>
  );
}
