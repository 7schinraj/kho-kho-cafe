"use client";

import { useEffect, useId, useRef, useState } from "react";
import { filtersToQuery, type Filters } from "@/lib/filters";
import { buttonClass } from "../ui/Button";
import { ExportIcon, FileIcon } from "../ui/Icons";

const FORMATS = [
  { format: "xlsx", label: "Excel", hint: "Invoices + items sheets" },
  { format: "csv", label: "CSV", hint: "Plain list for any app" },
  { format: "pdf", label: "PDF report", hint: "Summary with totals" },
] as const;

export function ExportMenu({ filters, disabled }: { filters: Filters; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const query = filtersToQuery({ ...filters, page: 1, sort: filters.sort }, "all");

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        className={buttonClass("secondary", "md")}
      >
        <ExportIcon /> Export
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          className="glass absolute right-0 top-[calc(100%+6px)] z-50 w-60 rounded-2xl p-1.5 shadow-[0_12px_40px_-12px_rgba(19,40,77,0.18)]"
          style={{ backgroundColor: "rgb(255 255 255 / 0.94)" }}
        >
          {FORMATS.map(({ format, label, hint }) => (
            <a
              key={format}
              role="menuitem"
              href={`/api/invoices/export${query ? `${query}&` : "?"}format=${format}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-navy/[0.06]"
            >
              <span className="grid size-8 place-items-center rounded-lg bg-fill text-navy">
                <FileIcon />
              </span>
              <span>
                <span className="block text-[14px] font-medium text-ink">{label}</span>
                <span className="block text-[12px] text-muted">{hint}</span>
              </span>
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
