import Link from "next/link";
import type { ReactNode } from "react";
import { shortDate } from "@/lib/dates";
import type { InvoiceRecord } from "@/lib/records";
import type { PendingInvoice } from "@/lib/stats";
import { ArrowUpIcon, ChevronIcon } from "../ui/Icons";
import { Money } from "../ui/Money";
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
  paise,
  detail,
  delta,
  tone = "default",
}: {
  label: string;
  paise: number;
  detail?: ReactNode;
  delta?: Delta;
  tone?: "default" | "accent";
}) {
  return (
    <div className={`glass flex min-w-0 flex-col rounded-[22px] p-4 sm:p-5 ${tone === "accent" ? "ring-1 ring-gold/30" : ""}`}>
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className="mt-1 text-[clamp(19px,5.6vw,22px)] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[26px]">
        <Money paise={paise} compactOnTiny />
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
          <span>{delta.label}</span>
        </p>
      ) : detail ? (
        <p className="mt-1.5 text-[12.5px] leading-snug text-muted">{detail}</p>
      ) : null}
    </div>
  );
}

export function StatStrip({ stats }: { stats: { label: string; value?: string; paise?: number }[] }) {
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
          <p className="mt-0.5 text-[clamp(14px,4.2vw,16px)] font-semibold tabular-nums sm:text-[16px]">
            {s.paise !== undefined ? <Money paise={s.paise} compactOnTiny /> : s.value}
          </p>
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
    <ul className="-mx-2 flex flex-col divide-y divide-black/[0.05]">
      {invoices.map((r) => (
        <li key={r.invoiceNo} className="px-2 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <Link href={`/invoices/${r.slug}`} className="min-w-0 flex-1 truncate text-[15px] font-medium hover:underline">
              {r.billTo.name}
            </Link>
            <Money paise={r.totals.totalPaise} className="shrink-0 text-[15px] font-semibold" />
          </div>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-[12.5px] text-muted tabular-nums">
              {r.invoiceNo} ·{" "}
              <span className={r.daysPending > 30 ? "font-medium text-danger" : ""}>
                {r.daysPending === 0 ? "today" : `${r.daysPending} ${r.daysPending === 1 ? "day" : "days"}`}
              </span>
            </p>
            <QuickMarkPaid slug={r.slug} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function itemsSummary(record: InvoiceRecord): string {
  const [first, ...rest] = record.items;
  if (!first) return "—";
  const qty = record.items.reduce((n, i) => n + i.qty, 0);
  return `${rest.length ? `${first.name} +${rest.length} more` : first.name} · ${qty.toLocaleString("en-IN")} pcs`;
}

const RECENT_COLUMNS = "md:grid-cols-[minmax(0,2.2fr)_110px_minmax(0,1.6fr)_130px_92px_16px]";

export function RecentInvoices({ invoices }: { invoices: InvoiceRecord[] }) {
  return (
    <div className="-mx-2">
      <div
        aria-hidden
        className={`hidden px-3 pb-2 text-[12px] font-medium text-muted md:grid md:items-center md:gap-4 ${RECENT_COLUMNS}`}
      >
        <span>Customer</span>
        <span>Date</span>
        <span>Items</span>
        <span className="text-right">Amount</span>
        <span>Status</span>
        <span />
      </div>
      <ul className="flex flex-col md:border-t md:border-black/[0.05]">
        {invoices.map((r) => (
          <li key={r.invoiceNo} className="md:border-b md:border-black/[0.04] md:last:border-0">
            <Link
              href={`/invoices/${r.slug}`}
              className={`group flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-navy/[0.03] md:grid md:gap-4 md:rounded-none md:px-3 ${RECENT_COLUMNS}`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-navy/[0.07] text-[14px] font-semibold text-navy sm:size-10 sm:text-[15px]"
                >
                  {r.billTo.name.charAt(0).toUpperCase() || "?"}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-semibold text-ink">{r.billTo.name}</span>
                  <span className="block truncate text-[12.5px] text-muted tabular-nums">
                    {r.invoiceNo}
                    <span className="md:hidden"> · {shortDate(r.date, false)}</span>
                  </span>
                </span>
              </div>
              <span className="hidden text-[14px] text-muted tabular-nums md:block">{shortDate(r.date)}</span>
              <span className="hidden truncate text-[14px] text-muted md:block">{itemsSummary(r)}</span>
              <span className="flex shrink-0 flex-col items-end gap-1 md:contents">
                <Money paise={r.totals.totalPaise} className="text-[15px] font-semibold md:text-right" />
                <span>
                  <StatusPill status={r.status} />
                </span>
              </span>
              <ChevronIcon
                direction="right"
                className="hidden size-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-navy md:block"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PeriodEmptyNotice({ label, latestDate }: { label: string; latestDate: string }) {
  return (
    <div className="glass flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div>
        <p className="text-[15px] font-semibold">No invoices in {label}</p>
        <p className="mt-0.5 text-[13.5px] text-muted">
          The figures below are zero for this period. Your latest invoice is dated {shortDate(latestDate)}.
        </p>
      </div>
      <Link href="/?period=all" className="shrink-0 text-[14px] font-medium text-navy hover:underline">
        Show all time →
      </Link>
    </div>
  );
}
