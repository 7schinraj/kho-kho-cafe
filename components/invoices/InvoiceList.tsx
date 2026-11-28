"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { shortDate } from "@/lib/dates";
import { formatRupee } from "@/lib/format";
import type { InvoiceRecord } from "@/lib/records";
import type { Summary } from "@/lib/stats";
import { RowActions } from "./RowActions";
import { StatusPill } from "./StatusPill";

function itemsSummary(record: InvoiceRecord): string {
  const [first, ...rest] = record.items;
  if (!first) return "—";
  return rest.length ? `${first.name} +${rest.length} more` : first.name;
}

const TH = "px-4 py-3 text-[11.5px] font-semibold tracking-[0.06em] text-muted uppercase whitespace-nowrap";
const TD = "px-4 py-4 align-middle";

function Th({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return (
    <th scope="col" className={`${TH} ${className}`}>
      {children}
    </th>
  );
}

export function InvoiceTable({ records, summary }: { records: InvoiceRecord[]; summary: Summary }) {
  const router = useRouter();
  return (
    <div className="hidden overflow-hidden rounded-lg border border-black/[0.08] bg-white lg:block">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead className="border-b border-black/[0.08] bg-[#f7f7f9]">
            <tr>
              <Th className="pl-5">Invoice</Th>
              <Th>Date</Th>
              <Th>Customer</Th>
              <Th className="hidden xl:table-cell">Items</Th>
              <Th className="text-right">Taxable</Th>
              <Th className="text-right">GST</Th>
              <Th className="text-right">Total</Th>
              <Th>Status</Th>
              <Th className="pr-5">
                <span className="sr-only">Actions</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr
                key={r.invoiceNo}
                onClick={() => router.push(`/invoices/${r.slug}`)}
                className="cursor-pointer border-b border-black/[0.05] transition-colors last:border-0 hover:bg-[#fafafc]"
              >
                <td className={`${TD} pl-5`}>
                  <Link
                    href={`/invoices/${r.slug}`}
                    onClick={(event) => event.stopPropagation()}
                    className="font-semibold whitespace-nowrap text-navy tabular-nums hover:underline"
                  >
                    {r.invoiceNo}
                  </Link>
                </td>
                <td className={`${TD} whitespace-nowrap text-muted tabular-nums`}>{shortDate(r.date)}</td>
                <td className={`${TD} max-w-[260px]`}>
                  <p className="truncate font-medium text-ink">{r.billTo.name}</p>
                  {r.billTo.gstin ? <p className="truncate text-[12px] text-faint tabular-nums">{r.billTo.gstin}</p> : null}
                </td>
                <td className={`${TD} hidden max-w-[220px] truncate text-muted xl:table-cell`}>{itemsSummary(r)}</td>
                <td className={`${TD} text-right whitespace-nowrap text-muted tabular-nums`}>{formatRupee(r.totals.taxablePaise)}</td>
                <td className={`${TD} text-right whitespace-nowrap text-muted tabular-nums`}>
                  {formatRupee(r.totals.cgstPaise + r.totals.sgstPaise)}
                </td>
                <td className={`${TD} text-right font-semibold whitespace-nowrap text-ink tabular-nums`}>
                  {formatRupee(r.totals.totalPaise)}
                </td>
                <td className={TD}>
                  <StatusPill status={r.status} />
                </td>
                <td className={`${TD} w-14 py-2 pr-4`}>
                  <RowActions record={r} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-black/[0.08] bg-[#f7f7f9] text-[13.5px]">
            <tr>
              <td className={`${TD} py-3 pl-5 font-semibold text-ink`} colSpan={3}>
                Total · {summary.count} {summary.count === 1 ? "invoice" : "invoices"}
              </td>
              <td className={`${TD} hidden py-3 xl:table-cell`} />
              <td className={`${TD} py-3 text-right font-semibold whitespace-nowrap tabular-nums`}>
                {formatRupee(summary.taxablePaise)}
              </td>
              <td className={`${TD} py-3 text-right font-semibold whitespace-nowrap tabular-nums`}>{formatRupee(summary.gstPaise)}</td>
              <td className={`${TD} py-3 text-right font-bold whitespace-nowrap text-navy tabular-nums`}>
                {formatRupee(summary.billedPaise)}
              </td>
              <td className={`${TD} py-3`} colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/** Phone/tablet list: one card per invoice. The whole card opens the invoice; ⋯ sits above that link. */
export function InvoiceCards({ records }: { records: InvoiceRecord[] }) {
  return (
    <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:hidden">
      {records.map((r) => (
        <li
          key={r.invoiceNo}
          className="relative rounded-lg border border-black/[0.08] bg-white transition-colors has-[a:active]:border-black/20 has-[a:active]:bg-[#fafafc]"
        >
          <div className="flex items-start gap-3 px-4 pt-3.5 pb-3">
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-md bg-navy/[0.06] text-[14px] font-semibold text-navy"
            >
              {r.billTo.name.charAt(0).toUpperCase() || "?"}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={`/invoices/${r.slug}`}
                className="block truncate text-[15px] font-semibold text-ink outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-gold/60"
              >
                {r.billTo.name}
              </Link>
              <p className="mt-0.5 truncate text-[12.5px] text-muted tabular-nums">{r.invoiceNo}</p>
            </div>
            <div className="relative z-10 -mt-2 -mr-3 sm:-mt-1 sm:-mr-2">
              <RowActions record={r} />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-black/[0.05] px-4 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <StatusPill status={r.status} />
              <span className="truncate text-[12.5px] text-muted tabular-nums">{shortDate(r.date)}</span>
            </div>
            <p className="shrink-0 text-[16px] font-bold tracking-[-0.01em] text-ink tabular-nums">{formatRupee(r.totals.totalPaise)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
