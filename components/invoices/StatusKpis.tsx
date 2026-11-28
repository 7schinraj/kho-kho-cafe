import Link from "next/link";
import { filtersToQuery, type Filters, type StatusFilter } from "@/lib/filters";
import { formatRupee } from "@/lib/format";
import { Money } from "../ui/Money";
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
    <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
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
            className={`group flex min-w-0 flex-col rounded-lg border bg-white px-3 py-3 transition-colors sm:px-4 sm:py-3.5 ${
              active ? "border-navy/40 ring-2 ring-navy/10" : "border-black/[0.08] hover:border-black/20"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[12px] font-semibold tracking-[0.05em] text-muted uppercase">
                <span aria-hidden className={`size-2 rounded-full ${card.dot}`} />
                {card.label}
              </span>
              <span
                className={`hidden rounded-md px-2 py-0.5 text-[12px] font-medium min-[400px]:inline-block ${
                  active ? "bg-navy text-white" : "text-faint group-hover:text-navy"
                }`}
              >
                {active ? "Filtered" : "View"}
              </span>
            </div>
            <p className="mt-1.5 text-[clamp(16px,5vw,22px)] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[22px]">
              <Money paise={card.amount} format={formatRupee} compactOnTiny />
            </p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted sm:text-[13px]">
              <span className="font-medium text-ink">{plural(card.count, "invoice")}</span> · {card.note}
            </p>
          </Link>
        );
      })}
    </div>
  );
}
