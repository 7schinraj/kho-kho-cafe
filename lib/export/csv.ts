import type { InvoiceRecord } from "../records";
import { INVOICE_EXPORT_COLUMNS } from "./rows";

function escape(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// BOM so Excel opens it as UTF-8 (₹ and Tamil names stay intact).
export function invoicesToCsv(records: InvoiceRecord[]): string {
  const lines = [
    INVOICE_EXPORT_COLUMNS.map((c) => escape(c.header)).join(","),
    ...records.map((r) => INVOICE_EXPORT_COLUMNS.map((c) => escape(c.value(r))).join(",")),
  ];
  return `﻿${lines.join("\r\n")}\r\n`;
}
