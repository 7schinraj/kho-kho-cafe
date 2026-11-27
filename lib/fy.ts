import { INVOICE_PREFIX } from "./config";

export function financialYear(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function formatInvoiceNo(fy: string, seq: number): string {
  return `${INVOICE_PREFIX}/${fy}/${String(seq).padStart(3, "0")}`;
}

export function nextInvoiceNo(existingNumbers: string[], isoDate: string): string {
  const fy = financialYear(isoDate);
  const prefix = `${INVOICE_PREFIX}/${fy}/`;
  const maxSeq = existingNumbers
    .filter((n) => n.startsWith(prefix))
    .map((n) => parseInt(n.slice(prefix.length), 10))
    .filter(Number.isFinite)
    .reduce((max, n) => Math.max(max, n), 0);
  return formatInvoiceNo(fy, maxSeq + 1);
}
