import type { InvoiceRecord } from "../records";

export type ExportColumn = { header: string; width: number; money?: boolean; value: (r: InvoiceRecord) => string | number };

const rupees = (paise: number) => paise / 100;

export const INVOICE_EXPORT_COLUMNS: ExportColumn[] = [
  { header: "Invoice No", width: 18, value: (r) => r.invoiceNo },
  { header: "Date", width: 12, value: (r) => r.date },
  { header: "Customer", width: 34, value: (r) => r.billTo.name },
  { header: "GSTIN", width: 18, value: (r) => r.billTo.gstin },
  { header: "Place of Supply", width: 18, value: (r) => r.billTo.placeOfSupply },
  { header: "Items", width: 40, value: (r) => r.items.map((i) => `${i.name} ×${i.qty}`).join("; ") },
  { header: "Subtotal", width: 14, money: true, value: (r) => rupees(r.totals.subtotalPaise) },
  { header: "Discount", width: 12, money: true, value: (r) => rupees(r.totals.discountPaise) },
  { header: "Taxable Value", width: 14, money: true, value: (r) => rupees(r.totals.taxablePaise) },
  { header: "CGST", width: 12, money: true, value: (r) => rupees(r.totals.cgstPaise) },
  { header: "SGST", width: 12, money: true, value: (r) => rupees(r.totals.sgstPaise) },
  { header: "Total", width: 14, money: true, value: (r) => rupees(r.totals.totalPaise) },
  { header: "Status", width: 10, value: (r) => (r.status === "paid" ? "Paid" : "Unpaid") },
  { header: "Paid On", width: 12, value: (r) => r.paidOn },
];

export function exportFileName(label: string, ext: string): string {
  const slug = label.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "All";
  return `KHO-GO_Invoices_${slug}.${ext}`;
}
