import { inPeriod, isPeriodKey, resolvePeriod, type Period, type PeriodKey } from "./periods";
import type { InvoiceRecord } from "./records";

export const STATUS_OPTIONS = ["all", "paid", "unpaid"] as const;
export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount", label: "Highest amount" },
] as const;

export type StatusFilter = (typeof STATUS_OPTIONS)[number];
export type SortKey = (typeof SORT_OPTIONS)[number]["value"];

export type Filters = {
  period: PeriodKey;
  from: string;
  to: string;
  status: StatusFilter;
  q: string;
  sort: SortKey;
  page: number;
};

export type SearchParamsLike = Record<string, string | string[] | undefined> | URLSearchParams;

export const PAGE_SIZE = 25;

function read(params: SearchParamsLike, key: string): string {
  const value = params instanceof URLSearchParams ? params.get(key) : params[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function parseFilters(params: SearchParamsLike, defaultPeriod: PeriodKey = "all"): Filters {
  const period = read(params, "period");
  const status = read(params, "status");
  const sort = read(params, "sort");
  const page = parseInt(read(params, "page"), 10);
  return {
    period: isPeriodKey(period) ? period : defaultPeriod,
    from: read(params, "from"),
    to: read(params, "to"),
    status: (STATUS_OPTIONS as readonly string[]).includes(status) ? (status as StatusFilter) : "all",
    q: read(params, "q").trim().slice(0, 100),
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortKey) : "newest",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

// Defaults are left out so URLs stay short and readable.
export function filtersToQuery(filters: Partial<Filters>, defaultPeriod: PeriodKey = "all"): string {
  const params = new URLSearchParams();
  if (filters.period && filters.period !== defaultPeriod) params.set("period", filters.period);
  if (filters.period === "custom") {
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  }
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function periodFor(filters: Filters, today: string): Period {
  return resolvePeriod(filters.period, today, { from: filters.from, to: filters.to });
}

function matchesQuery(record: InvoiceRecord, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [record.invoiceNo, record.billTo.name, record.billTo.gstin, ...record.items.map((i) => i.name)].some((v) =>
    v.toLowerCase().includes(needle),
  );
}

export function applyFilters(records: InvoiceRecord[], filters: Filters, period: Period): InvoiceRecord[] {
  const results = records.filter(
    (r) =>
      inPeriod(r.date, period) &&
      (filters.status === "all" || r.status === filters.status) &&
      matchesQuery(r, filters.q),
  );
  const byNewest = (a: InvoiceRecord, b: InvoiceRecord) =>
    b.date.localeCompare(a.date) || b.invoiceNo.localeCompare(a.invoiceNo);
  switch (filters.sort) {
    case "oldest":
      return results.sort((a, b) => byNewest(b, a));
    case "amount":
      return results.sort((a, b) => b.totals.totalPaise - a.totals.totalPaise || byNewest(a, b));
    default:
      return results.sort(byNewest);
  }
}
