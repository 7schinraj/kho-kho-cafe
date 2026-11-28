import { formatRupeeCompact, formatRupeeWhole } from "@/lib/format";

type MoneyProps = {
  paise: number;
  /** Full value formatter; defaults to whole rupees (₹1,13,575). */
  format?: (paise: number) => string;
  /** Below 360px show the short Indian form (₹1.1L); the full value stays available to screen readers and on hover. */
  compactOnTiny?: boolean;
  className?: string;
};

// Amounts never truncate: they shrink with the card instead (sizes come from the caller's clamp() class).
export function Money({ paise, format = formatRupeeWhole, compactOnTiny = false, className = "" }: MoneyProps) {
  const full = format(paise);
  if (!compactOnTiny) {
    return <span className={`tabular-nums whitespace-nowrap ${className}`}>{full}</span>;
  }
  const compact = formatRupeeCompact(paise);
  return (
    <span className={`tabular-nums whitespace-nowrap ${className}`} title={full}>
      <span className="max-[359px]:hidden">{full}</span>
      <span className="hidden max-[359px]:inline">
        <span aria-hidden>{compact}</span>
        <span className="sr-only">{full}</span>
      </span>
    </span>
  );
}
