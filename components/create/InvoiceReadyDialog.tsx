"use client";

import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { buttonClass, Button } from "../ui/Button";
import { CheckIcon, CloseIcon, DownloadIcon, ResetIcon, WhatsAppIcon } from "../ui/Icons";
import { useScrollLock } from "../ui/useScrollLock";

type InvoiceReadyDialogProps = {
  invoiceNo: string;
  customer: string;
  totalText: string;
  fileUrl: string;
  fileName: string;
  hint: string | null;
  onShare: () => void;
  onNew: () => void;
  onClose: () => void;
};

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Shown right after "Generate": nothing downloads until the user picks Download or Share.
// Centered dialog on laptops, bottom sheet on phones.
export function InvoiceReadyDialog({
  invoiceNo,
  customer,
  totalText,
  fileUrl,
  fileName,
  hint,
  onShare,
  onNew,
  onClose,
}: InvoiceReadyDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  useScrollLock(true);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => previous?.focus?.();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4" onKeyDown={onKeyDown}>
      <div aria-hidden onClick={onClose} className="dialog-backdrop absolute inset-0 bg-black/35 backdrop-blur-[2px]" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="dialog-panel relative flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-[20px] border border-black/[0.08] bg-white px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)] sm:max-w-[420px] sm:rounded-xl sm:px-6 sm:pt-6 sm:pb-6 sm:shadow-[0_24px_60px_-20px_rgba(19,40,77,0.35)]"
      >
        <div aria-hidden className="mx-auto mb-3 h-1 w-9 shrink-0 rounded-full bg-black/15 sm:hidden" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-md text-faint transition-colors hover:bg-black/[0.05] hover:text-ink sm:top-3 sm:right-3 sm:size-9"
        >
          <CloseIcon className="size-4" />
        </button>

        <div className="flex flex-col items-center pt-2 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-success/[0.12] text-success">
            <CheckIcon className="size-6" />
          </span>
          <h2 id={titleId} className="mt-3 text-[20px] font-semibold tracking-[-0.02em] text-ink">
            Invoice ready
          </h2>
          <p id={descId} className="mt-1 text-[14px] text-muted">
            Send it to your customer or save a copy.
          </p>
        </div>

        <dl className="mt-5 divide-y divide-black/[0.06] rounded-lg border border-black/[0.08] bg-[#fafafc] text-[14px]">
          <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
            <dt className="shrink-0 text-muted">Invoice</dt>
            <dd className="min-w-0 text-right font-medium break-all text-ink tabular-nums">{invoiceNo}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
            <dt className="shrink-0 text-muted">Customer</dt>
            <dd className="min-w-0 truncate text-right font-medium text-ink">{customer}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-muted">Total</dt>
            <dd className="text-[18px] font-bold whitespace-nowrap text-navy tabular-nums">{totalText}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-col gap-2.5">
          <Button size="lg" icon={<WhatsAppIcon className="size-5" />} onClick={onShare} className="w-full" data-autofocus>
            Share on WhatsApp
          </Button>
          <a href={fileUrl} download={fileName} className={buttonClass("secondary", "lg", "w-full")}>
            <DownloadIcon /> Download PDF
          </a>
        </div>

        {hint ? <p className="mt-3 text-center text-[13px] text-muted">{hint}</p> : null}

        <button
          type="button"
          onClick={onNew}
          className="mx-auto mt-4 inline-flex h-10 items-center gap-2 rounded-md px-3 text-[14px] font-medium text-navy hover:bg-navy/[0.06]"
        >
          <ResetIcon /> Create new invoice
        </button>
      </div>
    </div>,
    document.body,
  );
}
