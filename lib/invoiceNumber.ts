// Phase 1 has no database or Excel file, so the next invoice number is suggested from a counter kept in
// this browser (per device). The number stays editable on the form. Phase 2 reads the real sequence from Excel.
import { INVOICE_PREFIX } from "./config";
import { financialYear, formatInvoiceNo } from "./fy";

const KEY = "khogo-last-invoice-v1";

type Saved = { fy: string; seq: number };

function read(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return saved && typeof saved.fy === "string" && Number.isInteger(saved.seq) ? saved : null;
  } catch {
    return null;
  }
}

export function suggestInvoiceNo(isoDate: string): string {
  const fy = financialYear(isoDate);
  const saved = read();
  return formatInvoiceNo(fy, saved?.fy === fy ? saved.seq + 1 : 1);
}

export function rememberInvoiceNo(invoiceNo: string) {
  const match = invoiceNo.match(new RegExp(`^${INVOICE_PREFIX}/(\\d{4}-\\d{2})/(\\d+)$`));
  if (!match) return;
  const [, fy, seqText] = match;
  const seq = parseInt(seqText, 10);
  const saved = read();
  if (saved?.fy === fy && saved.seq >= seq) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ fy, seq }));
  } catch {}
}
