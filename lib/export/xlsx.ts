import "server-only";
import ExcelJS from "exceljs";
import type { InvoiceRecord } from "../records";
import { INVOICE_EXPORT_COLUMNS } from "./rows";

const MONEY_FORMAT = "#,##,##0.00";

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF13284D" } };
}

export async function invoicesToXlsx(records: InvoiceRecord[], title: string): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "KHO-GO Billing";

  const invoices = workbook.addWorksheet("Invoices", { views: [{ state: "frozen", ySplit: 1 }] });
  styleHeader(invoices.addRow(INVOICE_EXPORT_COLUMNS.map((c) => c.header)));
  INVOICE_EXPORT_COLUMNS.forEach((c, i) => {
    invoices.getColumn(i + 1).width = c.width;
    if (c.money) invoices.getColumn(i + 1).numFmt = MONEY_FORMAT;
  });
  for (const r of records) invoices.addRow(INVOICE_EXPORT_COLUMNS.map((c) => c.value(r)));

  if (records.length) {
    const first = 2;
    const last = records.length + 1;
    const totals = invoices.addRow(
      INVOICE_EXPORT_COLUMNS.map((c, i) => {
        if (i === 0) return `Total (${title})`;
        if (!c.money) return "";
        const letter = invoices.getColumn(i + 1).letter;
        return { formula: `SUM(${letter}${first}:${letter}${last})` };
      }),
    );
    totals.font = { bold: true };
    totals.border = { top: { style: "thin", color: { argb: "FF13284D" } } };
  }

  const items = workbook.addWorksheet("Items", { views: [{ state: "frozen", ySplit: 1 }] });
  const itemHeaders: [string, number, boolean?][] = [
    ["Invoice No", 18],
    ["Date", 12],
    ["Customer", 34],
    ["Item", 28],
    ["Description", 28],
    ["HSN", 10],
    ["Qty", 8],
    ["Rate", 12, true],
    ["Amount", 14, true],
  ];
  styleHeader(items.addRow(itemHeaders.map(([h]) => h)));
  itemHeaders.forEach(([, width, money], i) => {
    items.getColumn(i + 1).width = width;
    if (money) items.getColumn(i + 1).numFmt = MONEY_FORMAT;
  });
  for (const r of records) {
    for (const line of r.totals.lines) {
      items.addRow([r.invoiceNo, r.date, r.billTo.name, line.name, line.description, line.hsn, line.qty, line.ratePaise / 100, line.amountPaise / 100]);
    }
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}
