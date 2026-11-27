import { addDaysIso, daysBetween, isoFrom, monthEnd, MONTHS_LONG, MONTHS_SHORT, monthStart, parseIso, shortDate } from "./dates";

export const PERIOD_OPTIONS = [
  { value: "this-month", label: "This month" },
  { value: "last-month", label: "Last month" },
  { value: "last-3-months", label: "3 months" },
  { value: "this-fy", label: "This FY" },
  { value: "last-fy", label: "Last FY" },
  { value: "all", label: "All time" },
  { value: "custom", label: "Custom" },
] as const;

export type PeriodKey = (typeof PERIOD_OPTIONS)[number]["value"];

export type Period = {
  key: PeriodKey;
  label: string;
  from: string | null;
  to: string | null;
};

export function isPeriodKey(value: unknown): value is PeriodKey {
  return PERIOD_OPTIONS.some((o) => o.value === value);
}

function monthLabel(iso: string): string {
  const { y, m } = parseIso(iso);
  return `${MONTHS_LONG[m]} ${y}`;
}

function fyStartYear(iso: string): number {
  const { y, m } = parseIso(iso);
  return m >= 3 ? y : y - 1;
}

function fyLabel(startYear: number): string {
  return `FY ${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

function rangeLabel(from: string, to: string): string {
  const a = parseIso(from);
  const b = parseIso(to);
  if (a.y === b.y && a.m === b.m) return `${a.d} – ${b.d} ${MONTHS_SHORT[b.m]} ${b.y}`;
  return `${shortDate(from, a.y !== b.y)} – ${shortDate(to)}`;
}

export function resolvePeriod(key: PeriodKey, today: string, custom?: { from?: string; to?: string }): Period {
  switch (key) {
    case "this-month": {
      const from = monthStart(today);
      return { key, label: monthLabel(from), from, to: monthEnd(today) };
    }
    case "last-month": {
      const from = monthStart(today, -1);
      return { key, label: monthLabel(from), from, to: monthEnd(today, -1) };
    }
    case "last-3-months": {
      const from = monthStart(today, -2);
      const to = monthEnd(today);
      const a = parseIso(from);
      const b = parseIso(to);
      const start = a.y === b.y ? MONTHS_SHORT[a.m] : `${MONTHS_SHORT[a.m]} ${a.y}`;
      return { key, label: `${start} – ${MONTHS_SHORT[b.m]} ${b.y}`, from, to };
    }
    case "this-fy":
    case "last-fy": {
      const start = fyStartYear(today) - (key === "last-fy" ? 1 : 0);
      return { key, label: fyLabel(start), from: isoFrom(start, 3, 1), to: isoFrom(start + 1, 2, 31) };
    }
    case "custom": {
      const valid = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
      let from = valid(custom?.from) ?? monthStart(today);
      let to = valid(custom?.to) ?? today;
      if (from > to) [from, to] = [to, from];
      return { key, label: rangeLabel(from, to), from, to };
    }
    default:
      return { key: "all", label: "All time", from: null, to: null };
  }
}

// The equally long stretch right before `period`, used for "vs last month" style comparisons.
export function previousPeriod(period: Period): Period | null {
  if (!period.from || !period.to) return null;
  switch (period.key) {
    case "this-month":
    case "last-month":
      return { key: "custom", label: monthLabel(monthStart(period.from, -1)), from: monthStart(period.from, -1), to: monthEnd(period.from, -1) };
    case "last-3-months":
      return { key: "custom", label: "previous 3 months", from: monthStart(period.from, -3), to: monthEnd(period.from, -1) };
    case "this-fy":
    case "last-fy": {
      const start = parseIso(period.from).y - 1;
      return { key: "custom", label: fyLabel(start), from: isoFrom(start, 3, 1), to: isoFrom(start + 1, 2, 31) };
    }
    default: {
      const length = daysBetween(period.from, period.to) + 1;
      const to = addDaysIso(period.from, -1);
      return { key: "custom", label: "previous period", from: addDaysIso(to, -(length - 1)), to };
    }
  }
}

export function comparisonLabel(period: Period): string {
  switch (period.key) {
    case "this-month":
    case "last-month":
      return "vs previous month";
    case "this-fy":
    case "last-fy":
      return "vs previous FY";
    default:
      return "vs previous period";
  }
}

export function inPeriod(date: string, period: Period): boolean {
  if (period.from && date < period.from) return false;
  if (period.to && date > period.to) return false;
  return true;
}
