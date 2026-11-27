import type { ComputedTotals } from "./computeTotals";
import type { DiscountType } from "./schema";

export type InvoiceStatus = "paid" | "unpaid";

export type StoredItem = {
  name: string;
  description: string;
  hsn: string;
  qty: number;
  rate: number;
};

export type BillTo = {
  name: string;
  address: string;
  gstin: string;
  placeOfSupply: string;
};

export type InvoiceRecord = {
  invoiceNo: string;
  slug: string;
  date: string;
  billTo: BillTo;
  items: StoredItem[];
  discount: { type: DiscountType; value: number };
  totals: ComputedTotals;
  status: InvoiceStatus;
  paidOn: string;
  createdAt: string;
};

export type CustomerRecord = BillTo & {
  key: string;
  invoiceCount: number;
  totalBilledPaise: number;
  lastInvoiceDate: string;
};

export function invoiceSlug(invoiceNo: string): string {
  return invoiceNo.replace(/\//g, "-");
}

export function customerKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
