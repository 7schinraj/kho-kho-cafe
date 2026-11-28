"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { formatRupee, todayIso } from "@/lib/format";
import type { InvoiceRecord } from "@/lib/records";
import { CheckIcon, ClockIcon, DownloadIcon, EyeIcon, MoreIcon, Spinner } from "../ui/Icons";
import { Popover } from "../ui/Popover";
import { useStatusUpdate } from "./MarkPaidControl";

const itemClass =
  "flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-[14.5px] text-ink outline-none transition-colors hover:bg-black/[0.04] focus-visible:bg-black/[0.04] disabled:cursor-wait disabled:opacity-60 sm:h-10 sm:text-[14px]";

function ItemIcon({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "success" | "warning" }) {
  const tones = {
    default: "bg-fill text-navy",
    success: "bg-success/[0.1] text-success",
    warning: "bg-gold/[0.15] text-[#9a6a0c]",
  };
  return <span className={`grid size-7 shrink-0 place-items-center rounded-md ${tones[tone]}`}>{children}</span>;
}

/** The ⋯ menu on each invoice row: view, download, and flip paid/pending. */
export function RowActions({ record }: { record: InvoiceRecord }) {
  const { run, busy, error } = useStatusUpdate(record.slug);
  const paid = record.status === "paid";

  return (
    // Stops clicks (including ones from the portalled panel, which bubble through React) reaching the clickable row.
    <div onClick={(event) => event.stopPropagation()} className="flex justify-end">
      <Popover
        title={record.invoiceNo}
        subtitle={
          <span className="flex items-center justify-between gap-3">
            <span className="min-w-0 truncate">{record.billTo.name}</span>
            <span className="shrink-0 font-semibold text-ink tabular-nums">{formatRupee(record.totals.totalPaise)}</span>
          </span>
        }
        triggerLabel={`Actions for ${record.invoiceNo}`}
        floating
        compact
        width="w-[230px]"
        estimatedHeight={150}
        triggerClassName={(open) =>
          `grid size-11 place-items-center rounded-md text-muted sm:size-9 transition-colors hover:bg-black/[0.05] hover:text-ink ${
            open ? "bg-black/[0.06] text-ink" : ""
          }`
        }
        trigger={<MoreIcon className="size-[18px]" />}
      >
        {(close) => (
          <div className="flex flex-col">
            <Link href={`/invoices/${record.slug}`} onClick={close} className={itemClass}>
              <ItemIcon>
                <EyeIcon />
              </ItemIcon>
              View details
            </Link>
            <a href={`/api/invoices/${record.slug}/pdf`} onClick={close} className={itemClass}>
              <ItemIcon>
                <DownloadIcon />
              </ItemIcon>
              Download PDF
            </a>
            <div aria-hidden className="mx-3 my-1 h-px bg-black/[0.06]" />
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (await run(paid ? "unpaid" : "paid", paid ? undefined : todayIso())) close();
              }}
              className={itemClass}
            >
              <ItemIcon tone={paid ? "warning" : "success"}>
                {busy ? <Spinner className="size-3.5" /> : paid ? <ClockIcon /> : <CheckIcon />}
              </ItemIcon>
              <span className="flex flex-col">
                <span>{paid ? "Mark as pending" : "Mark as paid"}</span>
                {!paid ? <span className="text-[12px] text-muted">Paid today</span> : null}
              </span>
            </button>
            {error ? <p className="px-3 pt-1 pb-2 text-[12.5px] text-danger">{error}</p> : null}
          </div>
        )}
      </Popover>
    </div>
  );
}
