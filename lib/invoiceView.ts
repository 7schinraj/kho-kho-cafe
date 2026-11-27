import type { ComputedTotals } from "./computeTotals";

export type InvoiceView = {
  invoiceNo: string;
  date: string;
  billTo: {
    name: string;
    address: string;
    gstin: string;
    placeOfSupply: string;
  };
  totals: ComputedTotals;
};

export function addressLines(address: string): string[] {
  return address
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}
