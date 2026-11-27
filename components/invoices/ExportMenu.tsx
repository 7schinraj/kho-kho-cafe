"use client";

import { filtersToQuery, type Filters } from "@/lib/filters";
import { ExportIcon, FileIcon } from "../ui/Icons";
import { Popover } from "../ui/Popover";

const FORMATS = [
  { format: "xlsx", label: "Excel", hint: "Invoices + items sheets, with totals" },
  { format: "csv", label: "CSV", hint: "Plain list for any spreadsheet app" },
  { format: "pdf", label: "PDF report", hint: "Printable summary with totals" },
] as const;

const triggerClass = (open: boolean, disabled: boolean) =>
  `inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border bg-white px-3 text-[14px] font-medium transition-colors sm:px-4 ${
    disabled ? "pointer-events-none border-black/[0.06] text-faint" : "text-ink hover:border-black/20"
  } ${open ? "border-navy/40 ring-2 ring-gold/40" : "border-black/[0.1]"}`;

export function ExportMenu({ filters, disabled = false }: { filters: Filters; disabled?: boolean }) {
  const query = filtersToQuery({ ...filters, page: 1 }, "all");
  return (
    <Popover
      title="Export filtered invoices"
      width="w-[300px]"
      triggerLabel={disabled ? "Export (no invoices to export)" : "Export"}
      triggerClassName={(open) => triggerClass(open, disabled)}
      trigger={
        <>
          <ExportIcon className="size-[18px]" />
          <span className="hidden sm:inline">Export</span>
        </>
      }
    >
      {(close) => (
        <div className="-mx-1 flex flex-col">
          {FORMATS.map(({ format, label, hint }) => (
            <a
              key={format}
              href={`/api/invoices/export${query ? `${query}&` : "?"}format=${format}`}
              onClick={close}
              className="flex items-center gap-3 rounded-md px-3 py-2.5 outline-none hover:bg-black/[0.04] focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md border border-black/[0.06] bg-fill text-navy">
                <FileIcon />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-medium text-ink">{label}</span>
                <span className="block truncate text-[12.5px] text-muted">{hint}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </Popover>
  );
}
