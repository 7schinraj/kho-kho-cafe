"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { shortDate } from "@/lib/dates";
import { formatRupee } from "@/lib/format";
import type { InvoiceRecord } from "@/lib/records";
import { DownloadIcon } from "../ui/Icons";
import { StatusPill } from "./StatusPill";

function itemsSummary(record: InvoiceRecord): string {
  const [first, ...rest] = record.items;
  if (!first) return "—";
  return rest.length ? `${first.name} +${rest.length} more` : first.name;
}

export function InvoiceTable({ records }: { records: InvoiceRecord[] }) {
  const router = useRouter();
  return (
    <div className="glass hidden overflow-hidden rounded-[22px] lg:block">
      <table className="w-full border-collapse text-left text-[14px]">
        <thead>
          <tr className="border-b border-black/[0.06] text-[12px] font-medium text-muted">
            <th scope="col" className="py-3 pr-3 pl-5 font-medium">Invoice</th>
            <th scope="col" className="px-3 py-3 font-medium">Date</th>
            <th scope="col" className="px-3 py-3 font-medium">Customer</th>
            <th scope="col" className="hidden px-3 py-3 font-medium xl:table-cell">Items</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Taxable</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">GST</th>
            <th scope="col" className="px-3 py-3 text-right font-medium">Total</th>
            <th scope="col" className="px-3 py-3 font-medium">Status</th>
            <th scope="col" className="py-3 pr-4 pl-1">
              <span className="sr-only">Download</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => (
            <tr
              key={r.invoiceNo}
              onClick={() => router.push(`/invoices/${r.slug}`)}
              className="cursor-pointer border-b border-black/[0.04] transition-colors last:border-0 hover:bg-navy/[0.03]"
            >
              <td className="py-3.5 pr-3 pl-5">
                <Link
                  href={`/invoices/${r.slug}`}
                  onClick={(event) => event.stopPropagation()}
                  className="font-medium text-navy tabular-nums hover:underline"
                >
                  {r.invoiceNo}
                </Link>
              </td>
              <td className="px-3 py-3.5 whitespace-nowrap text-muted tabular-nums">{shortDate(r.date)}</td>
              <td className="max-w-[260px] truncate px-3 py-3.5 font-medium text-ink">{r.billTo.name}</td>
              <td className="hidden max-w-[200px] truncate px-3 py-3.5 text-muted xl:table-cell">{itemsSummary(r)}</td>
              <td className="px-3 py-3.5 text-right whitespace-nowrap tabular-nums text-muted">
                {formatRupee(r.totals.taxablePaise)}
              </td>
              <td className="px-3 py-3.5 text-right whitespace-nowrap tabular-nums text-muted">
                {formatRupee(r.totals.cgstPaise + r.totals.sgstPaise)}
              </td>
              <td className="px-3 py-3.5 text-right font-semibold whitespace-nowrap tabular-nums">
                {formatRupee(r.totals.totalPaise)}
              </td>
              <td className="px-3 py-3.5">
                <StatusPill status={r.status} />
              </td>
              <td className="py-3.5 pr-4 pl-1 text-right">
                <a
                  href={`/api/invoices/${r.slug}/pdf`}
                  onClick={(event) => event.stopPropagation()}
                  aria-label={`Download ${r.invoiceNo} PDF`}
                  className="inline-grid size-8 place-items-center rounded-full text-muted transition-colors hover:bg-navy/[0.06] hover:text-navy"
                >
                  <DownloadIcon />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function InvoiceCards({ records }: { records: InvoiceRecord[] }) {
  return (
    <ul className="flex flex-col gap-2.5 lg:hidden">
      {records.map((r) => (
        <li key={r.invoiceNo}>
          <Link
            href={`/invoices/${r.slug}`}
            className="glass flex items-center gap-3 rounded-[20px] px-4 py-3.5 transition-colors active:bg-white"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-ink">{r.billTo.name}</p>
              <p className="mt-0.5 truncate text-[13px] text-muted tabular-nums">
                {r.invoiceNo} · {shortDate(r.date)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <p className="text-[15px] font-semibold tabular-nums">{formatRupee(r.totals.totalPaise)}</p>
              <StatusPill status={r.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
