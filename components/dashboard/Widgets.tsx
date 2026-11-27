import Link from "next/link";
import type { ReactNode } from "react";
import { shortDate } from "@/lib/dates";
import { formatRupeeWhole } from "@/lib/format";
import type { InvoiceRecord } from "@/lib/records";
import type { PendingInvoice, RankedCustomer, RankedItem } from "@/lib/stats";
import { ArrowUpIcon } from "../ui/Icons";
import { QuickMarkPaid } from "../invoices/MarkPaidControl";
import { StatusPill } from "../invoices/StatusPill";

export function Panel({
  title,
  action,
  className = "",
  children,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`glass flex min-w-0 flex-col rounded-[22px] p-5 sm:p-6 ${className}`}>
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

export function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="shrink-0 text-[14px] font-medium text-navy hover:underline">
      {children}
    </Link>
  );
}

type Delta = { value: number | null; label: string; goodWhenUp?: boolean };

export function KpiCard({
  label,
  value,
  detail,
  delta,
  tone = "default",
}: {
  label: string;
  value: string;
  detail?: ReactNode;
  delta?: Delta;
  tone?: "default" | "accent";
}) {
  return (
    <div className={`glass flex min-w-0 flex-col rounded-[22px] p-4 sm:p-5 ${tone === "accent" ? "ring-1 ring-gold/30" : ""}`}>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-1 truncate text-[22px] leading-tight font-bold tracking-[-0.03em] text-ink tabular-nums sm:text-[26px]">
        {value}
      </p>
      {delta && delta.value !== null ? (
        <p className="mt-1.5 flex flex-wrap items-center gap-x-1 text-[12.5px] text-muted">
          <span
            className={`inline-flex items-center gap-0.5 font-semibold ${
              Math.abs(delta.value) < 0.5
                ? "text-muted"
                : delta.value > 0 === (delta.goodWhenUp ?? true)
                  ? "text-success"
                  : "text-danger"
            }`}
          >
            <ArrowUpIcon className={`size-3 ${delta.value < 0 ? "rotate-180" : ""}`} />
            {Math.abs(delta.value) >= 1000 ? ">999" : Math.abs(delta.value).toFixed(0)}%
          </span>
          <span className="truncate">{delta.label}</span>
        </p>
      ) : detail ? (
        <p className="mt-1.5 truncate text-[12.5px] text-muted">{detail}</p>
      ) : null}
    </div>
  );
}

export function StatStrip({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <div className="glass grid grid-cols-2 rounded-[22px] sm:grid-cols-4">
      {stats.map((s, i) => (
        <div
          key={s.label}
          className={`px-4 py-3.5 sm:px-5 ${i % 2 === 1 ? "border-l border-black/[0.05]" : ""} ${
            i >= 2 ? "border-t border-black/[0.05] sm:border-t-0" : ""
          } ${i === 2 ? "sm:border-l" : ""}`}
        >
          <p className="text-[12.5px] text-muted">{s.label}</p>
          <p className="mt-0.5 truncate text-[16px] font-semibold tabular-nums">{s.value}</p>
        </div>
      ))}
    </div>
  );
}

export function OutstandingList({ invoices }: { invoices: PendingInvoice[] }) {
  if (!invoices.length) {
    return <p className="py-6 text-center text-[14px] text-muted">Nothing pending — every invoice is paid. 🎉</p>;
  }
  return (
    <ul className="-mx-2 flex flex-col">
      {invoices.map((r) => (
        <li key={r.invoiceNo} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-black/[0.02]">
          <Link href={`/invoices/${r.slug}`} className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium">{r.billTo.name}</p>
            <p className="truncate text-[12.5px] text-muted tabular-nums">
              {r.invoiceNo} ·{" "}
              <span className={r.daysPending > 30 ? "font-medium text-danger" : ""}>
                {r.daysPending === 0 ? "today" : `${r.daysPending} ${r.daysPending === 1 ? "day" : "days"}`}
              </span>
            </p>
          </Link>
          <p className="shrink-0 text-[15px] font-semibold tabular-nums">{formatRupeeWhole(r.totals.totalPaise)}</p>
          <QuickMarkPaid slug={r.slug} />
        </li>
      ))}
    </ul>
  );
}

export function RankedList({
  rows,
  empty,
}: {
  rows: { key: string; title: string; subtitle: string; value: string; share: number }[];
  empty: string;
}) {
  if (!rows.length) return <p className="py-6 text-center text-[14px] text-muted">{empty}</p>;
  return (
    <ol className="flex flex-col gap-3.5">
      {rows.map((row, i) => (
        <li key={row.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate text-[15px]">
              <span className="mr-2 text-faint tabular-nums">{i + 1}</span>
              <span className="font-medium">{row.title}</span>
            </p>
            <p className="shrink-0 text-[14px] font-semibold tabular-nums">{row.value}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.05]">
              <div className="h-full rounded-full bg-chart-paid" style={{ width: `${Math.max(2, row.share * 100)}%` }} />
            </div>
            <p className="w-24 shrink-0 truncate text-right text-[12px] text-muted">{row.subtitle}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function customerRows(customers: RankedCustomer[]) {
  return customers.map((c) => ({
    key: c.name,
    title: c.name,
    subtitle: `${c.count} ${c.count === 1 ? "invoice" : "invoices"}`,
    value: formatRupeeWhole(c.totalPaise),
    share: c.share,
  }));
}

export function itemRows(items: RankedItem[]) {
  return items.map((item) => ({
    key: item.name,
    title: item.name,
    subtitle: `${item.qty.toLocaleString("en-IN")} pcs`,
    value: formatRupeeWhole(item.amountPaise),
    share: item.share,
  }));
}

export function RecentList({ invoices }: { invoices: InvoiceRecord[] }) {
  return (
    <ul className="-mx-2 flex flex-col">
      {invoices.map((r) => (
        <li key={r.invoiceNo}>
          <Link href={`/invoices/${r.slug}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-black/[0.02]">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium">{r.billTo.name}</p>
              <p className="truncate text-[12.5px] text-muted tabular-nums">
                {r.invoiceNo} · {shortDate(r.date, false)}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <p className="text-[14px] font-semibold tabular-nums">{formatRupeeWhole(r.totals.totalPaise)}</p>
              <StatusPill status={r.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
