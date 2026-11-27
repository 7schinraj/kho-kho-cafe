import Link from "next/link";
import { filtersToQuery, type Filters, type StatusFilter } from "@/lib/filters";
import { formatRupee } from "@/lib/format";
import type { Summary } from "@/lib/stats";

type StatusKpisProps = {
  filters: Filters;
  summary: Summary;
  oldestPendingDays: number | null;
};

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

// Totals ignore the status filter so both cards stay meaningful; each card toggles that filter.
export function StatusKpis({ filters, summary, oldestPendingDays }: StatusKpisProps) {
  const paidCount = summary.count - summary.unpaidCount;
  const share = (paise: number) => (summary.billedPaise ? Math.round((paise / summary.billedPaise) * 100) : 0);
  const cards: {
    status: StatusFilter;
    label: string;
    amount: number;
    count: number;
    note: string;
    dot: string;
  }[] = [
    {
      status: "paid",
      label: "Paid",
      amount: summary.collectedPaise,
      count: paidCount,
      note: `${share(summary.collectedPaise)}% of billed`,
      dot: "bg-success",
    },
    {
      status: "unpaid",
      label: "Pending",
      amount: summary.outstandingPaise,
      count: summary.unpaidCount,
      note:
        oldestPendingDays === null
          ? "Nothing pending"
          : oldestPendingDays === 0
            ? "Oldest billed today"
            : `Oldest ${plural(oldestPendingDays, "day")} old`,
      dot: "bg-gold",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
      {cards.map((card) => {
        const active = filters.status === card.status;
        const href = `/invoices${filtersToQuery({ ...filters, status: active ? "all" : card.status, page: 1 }, "all")}`;
        return (
          <Link
            key={card.status}
            href={href}
            scroll={false}
            aria-pressed={active}
            aria-label={`${card.label}: ${formatRupee(card.amount)}, ${plural(card.count, "invoice")}. ${
              active ? "Showing only these — select to show all" : "Select to show only these"
            }`}
            className={`group flex flex-col rounded-lg border bg-white px-4 py-3.5 transition-colors ${
              active ? "border-navy/40 ring-2 ring-navy/10" : "border-black/[0.08] hover:border-black/20"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.05em] text-muted uppercase">
                <span aria-hidden className={`size-2 rounded-full ${card.dot}`} />
                {card.label}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[12px] font-medium ${
                  active ? "bg-navy text-white" : "text-faint group-hover:text-navy"
                }`}
              >
                {active ? "Filtered" : "View"}
              </span>
            </div>
            <p className="mt-1.5 text-[22px] leading-tight font-bold tracking-[-0.02em] text-ink tabular-nums">
              {formatRupee(card.amount)}
            </p>
            <p className="mt-0.5 text-[13px] text-muted">
              <span className="font-medium text-ink">{plural(card.count, "invoice")}</span> · {card.note}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
