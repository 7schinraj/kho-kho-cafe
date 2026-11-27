export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type Ymd = { y: number; m: number; d: number };

export function parseIso(iso: string): Ymd {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m: m - 1, d };
}

export function toIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isoFrom(y: number, m: number, d: number): string {
  return toIso(new Date(y, m, d));
}

export function monthStart(iso: string, offset = 0): string {
  const { y, m } = parseIso(iso);
  return isoFrom(y, m + offset, 1);
}

export function monthEnd(iso: string, offset = 0): string {
  const { y, m } = parseIso(iso);
  return isoFrom(y, m + offset + 1, 0);
}

export function addDaysIso(iso: string, days: number): string {
  const { y, m, d } = parseIso(iso);
  return isoFrom(y, m, d + days);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  return Math.round((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 86_400_000);
}

export function shortDate(iso: string, withYear = true): string {
  if (!iso) return "";
  const { y, m, d } = parseIso(iso);
  return withYear ? `${d} ${MONTHS_SHORT[m]} ${y}` : `${d} ${MONTHS_SHORT[m]}`;
}
