import { daysBetween, MONTHS_SHORT, monthStart, parseIso } from "./dates";
import { inPeriod, type Period } from "./periods";
import type { InvoiceRecord } from "./records";

export type Summary = {
  count: number;
  billedPaise: number;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  gstPaise: number;
  discountPaise: number;
  collectedPaise: number;
  outstandingPaise: number;
  unpaidCount: number;
  averagePaise: number;
};

export function summarize(records: InvoiceRecord[]): Summary {
  const s: Summary = {
    count: records.length,
    billedPaise: 0,
    taxablePaise: 0,
    cgstPaise: 0,
    sgstPaise: 0,
    gstPaise: 0,
    discountPaise: 0,
    collectedPaise: 0,
    outstandingPaise: 0,
    unpaidCount: 0,
    averagePaise: 0,
  };
  for (const { totals, status } of records) {
    s.billedPaise += totals.totalPaise;
    s.taxablePaise += totals.taxablePaise;
    s.cgstPaise += totals.cgstPaise;
    s.sgstPaise += totals.sgstPaise;
    s.discountPaise += totals.discountPaise;
    if (status === "paid") s.collectedPaise += totals.totalPaise;
    else {
      s.outstandingPaise += totals.totalPaise;
      s.unpaidCount += 1;
    }
  }
  s.gstPaise = s.cgstPaise + s.sgstPaise;
  s.averagePaise = s.count ? Math.round(s.billedPaise / s.count) : 0;
  return s;
}

export function inRange(records: InvoiceRecord[], period: Period | null): InvoiceRecord[] {
  return period ? records.filter((r) => inPeriod(r.date, period)) : [];
}

// Percent change; null when there's nothing to compare against.
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export type MonthPoint = { key: string; label: string; year: number; paidPaise: number; unpaidPaise: number };

export function monthlySeries(records: InvoiceRecord[], endIso: string, months = 12): MonthPoint[] {
  const points: MonthPoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const start = monthStart(endIso, -i);
    const { y, m } = parseIso(start);
    points.push({ key: start.slice(0, 7), label: MONTHS_SHORT[m], year: y, paidPaise: 0, unpaidPaise: 0 });
  }
  const byKey = new Map(points.map((p) => [p.key, p]));
  for (const r of records) {
    const point = byKey.get(r.date.slice(0, 7));
    if (!point) continue;
    if (r.status === "paid") point.paidPaise += r.totals.totalPaise;
    else point.unpaidPaise += r.totals.totalPaise;
  }
  return points;
}

export type PendingInvoice = InvoiceRecord & { daysPending: number };

export function unpaidInvoices(records: InvoiceRecord[], today: string): PendingInvoice[] {
  return records
    .filter((r) => r.status === "unpaid")
    .map((r) => ({ ...r, daysPending: Math.max(0, daysBetween(r.date, today)) }))
    .sort((a, b) => b.daysPending - a.daysPending || b.totals.totalPaise - a.totals.totalPaise);
}
