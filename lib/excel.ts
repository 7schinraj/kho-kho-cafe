import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { computeTotals, type ComputedTotals } from "./computeTotals";
import {
  customerKey,
  invoiceSlug,
  type BillTo,
  type CustomerRecord,
  type InvoiceRecord,
  type InvoiceStatus,
  type StoredItem,
} from "./records";
import type { InvoiceInput } from "./schema";

const DATA_DIR = path.join(process.cwd(), "data");
export const WORKBOOK_PATH = path.join(DATA_DIR, "invoices.xlsx");

type Column = { key: string; header: string; width: number; money?: boolean; wrap?: boolean };
type SheetSpec = { name: string; columns: Column[] };

// Columns are matched by header text, so older files and hand-reordered sheets still read correctly.
const INVOICES: SheetSpec = {
  name: "Invoices",
  columns: [
    { key: "invoiceNo", header: "Invoice No", width: 18 },
    { key: "date", header: "Date", width: 12 },
    { key: "customer", header: "Customer", width: 34 },
    { key: "address", header: "Address", width: 42, wrap: true },
    { key: "gstin", header: "GSTIN", width: 18 },
    { key: "placeOfSupply", header: "Place of Supply", width: 18 },
    { key: "items", header: "Items", width: 48 },
    { key: "subtotal", header: "Subtotal", width: 14, money: true },
    { key: "discount", header: "Discount", width: 12 },
    { key: "discountAmount", header: "Discount Amount", width: 16, money: true },
    { key: "taxable", header: "Taxable Value", width: 14, money: true },
    { key: "cgst", header: "CGST", width: 12, money: true },
    { key: "sgst", header: "SGST", width: 12, money: true },
    { key: "total", header: "Total", width: 14, money: true },
    { key: "words", header: "Amount in Words", width: 60 },
    { key: "createdAt", header: "Created At", width: 22 },
    { key: "discountType", header: "Discount Type", width: 14 },
    { key: "discountValue", header: "Discount Value", width: 14 },
    { key: "status", header: "Status", width: 10 },
    { key: "paidOn", header: "Paid On", width: 12 },
  ],
};

const ITEMS: SheetSpec = {
  name: "Items",
  columns: [
    { key: "invoiceNo", header: "Invoice No", width: 18 },
    { key: "date", header: "Date", width: 12 },
    { key: "customer", header: "Customer", width: 34 },
    { key: "item", header: "Item", width: 28 },
    { key: "description", header: "Description", width: 28 },
    { key: "hsn", header: "HSN", width: 10 },
    { key: "qty", header: "Qty", width: 8 },
    { key: "rate", header: "Rate", width: 12, money: true },
    { key: "amount", header: "Amount", width: 14, money: true },
  ],
};

const CUSTOMERS: SheetSpec = {
  name: "Customers",
  columns: [
    { key: "name", header: "Name", width: 34 },
    { key: "address", header: "Address", width: 42, wrap: true },
    { key: "gstin", header: "GSTIN", width: 18 },
    { key: "placeOfSupply", header: "Place of Supply", width: 18 },
    { key: "createdAt", header: "Created At", width: 22 },
    { key: "updatedAt", header: "Updated At", width: 22 },
  ],
};

const MONEY_FORMAT = "#,##,##0.00";
const HEADER_FILL = "FF13284D";

export class WorkbookLockedError extends Error {
  constructor() {
    super("invoices.xlsx is open in another program (probably Excel). Close it and try again.");
  }
}

type Sheet = {
  ws: ExcelJS.Worksheet;
  spec: SheetSpec;
  col: Record<string, number>;
};

function styleHeaderCell(cell: ExcelJS.Cell) {
  cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
}

function openSheet(workbook: ExcelJS.Workbook, spec: SheetSpec): Sheet {
  const ws = workbook.getWorksheet(spec.name) ?? workbook.addWorksheet(spec.name, { views: [{ state: "frozen", ySplit: 1 }] });
  const header = ws.getRow(1);
  const col: Record<string, number> = {};
  const byHeader = new Map<string, number>();
  header.eachCell((cell, colNumber) => byHeader.set(cellText(cell.value).trim().toLowerCase(), colNumber));

  let next = Math.max(0, ...byHeader.values()) + 1;
  for (const column of spec.columns) {
    let index = byHeader.get(column.header.toLowerCase());
    if (!index) {
      index = next++;
      const cell = header.getCell(index);
      cell.value = column.header;
      styleHeaderCell(cell);
      ws.getColumn(index).width = column.width;
    }
    col[column.key] = index;
  }
  return { ws, spec, col };
}

function writeRow(sheet: Sheet, row: ExcelJS.Row, values: Record<string, unknown>) {
  for (const column of sheet.spec.columns) {
    if (!(column.key in values)) continue;
    const cell = row.getCell(sheet.col[column.key]);
    cell.value = values[column.key] as ExcelJS.CellValue;
    if (column.money) cell.numFmt = MONEY_FORMAT;
    if (column.wrap) cell.alignment = { wrapText: true, vertical: "top" };
  }
}

function appendRow(sheet: Sheet, values: Record<string, unknown>) {
  writeRow(sheet, sheet.ws.getRow(sheet.ws.rowCount + 1), values);
}

function cellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("richText" in value) return value.richText.map((r) => r.text).join("");
    if ("text" in value) return String(value.text);
    if ("result" in value) return cellText(value.result as ExcelJS.CellValue);
    return "";
  }
  return String(value);
}

function cellNumber(value: ExcelJS.CellValue): number {
  if (typeof value === "number") return value;
  const n = parseFloat(cellText(value).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function readRows(sheet: Sheet): Record<string, ExcelJS.CellValue>[] {
  const rows: Record<string, ExcelJS.CellValue>[] = [];
  sheet.ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const record: Record<string, ExcelJS.CellValue> = {};
    for (const column of sheet.spec.columns) record[column.key] = row.getCell(sheet.col[column.key]).value;
    rows.push(record);
  });
  return rows;
}

function findRow(sheet: Sheet, key: string, match: (value: string) => boolean): ExcelJS.Row | undefined {
  let found: ExcelJS.Row | undefined;
  sheet.ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1 || found) return;
    if (match(cellText(row.getCell(sheet.col[key]).value))) found = row;
  });
  return found;
}

function nowStamp(): string {
  return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
}

type Book = { workbook: ExcelJS.Workbook; invoices: Sheet; items: Sheet; customers: Sheet };

async function loadBook(): Promise<Book> {
  const workbook = new ExcelJS.Workbook();
  const exists = await fs.stat(WORKBOOK_PATH).then(
    () => true,
    () => false,
  );
  if (exists) await workbook.xlsx.readFile(WORKBOOK_PATH);
  const hadCustomers = !!workbook.getWorksheet(CUSTOMERS.name);
  const book = {
    workbook,
    invoices: openSheet(workbook, INVOICES),
    items: openSheet(workbook, ITEMS),
    customers: openSheet(workbook, CUSTOMERS),
  };
  if (!hadCustomers) seedCustomers(book);
  return book;
}

async function saveBook({ workbook }: Book): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await workbook.xlsx.writeFile(WORKBOOK_PATH);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "EBUSY" || code === "EPERM" || code === "EACCES") throw new WorkbookLockedError();
    throw err;
  }
}

// Files created before the Customers sheet existed get it filled from past invoices.
function seedCustomers(book: Book) {
  const latest = new Map<string, BillTo>();
  for (const row of readRows(book.invoices)) {
    const billTo = billToFromRow(row);
    if (billTo.name) latest.set(customerKey(billTo.name), billTo);
  }
  const stamp = nowStamp();
  for (const billTo of latest.values()) appendRow(book.customers, { ...billTo, createdAt: stamp, updatedAt: stamp });
}

function upsertCustomer(book: Book, billTo: BillTo) {
  const key = customerKey(billTo.name);
  const row = findRow(book.customers, "name", (name) => customerKey(name) === key);
  const stamp = nowStamp();
  if (row) {
    const { address, gstin, placeOfSupply } = billTo;
    writeRow(book.customers, row, { address, gstin, placeOfSupply, updatedAt: stamp });
  }
  else appendRow(book.customers, { ...billTo, createdAt: stamp, updatedAt: stamp });
}

function billToFromRow(row: Record<string, ExcelJS.CellValue>): BillTo {
  return {
    name: cellText(row.customer).trim(),
    address: cellText(row.address),
    gstin: cellText(row.gstin).trim().toUpperCase(),
    placeOfSupply: cellText(row.placeOfSupply).trim(),
  };
}

function discountFromRow(row: Record<string, ExcelJS.CellValue>): InvoiceRecord["discount"] {
  const type = cellText(row.discountType).trim().toLowerCase();
  if (type === "percent" || type === "amount") return { type, value: cellNumber(row.discountValue) };
  const amount = cellNumber(row.discountAmount);
  return amount > 0 ? { type: "amount", value: amount } : { type: "percent", value: 0 };
}

function toRecords(book: Book): InvoiceRecord[] {
  const itemsByInvoice = new Map<string, StoredItem[]>();
  for (const row of readRows(book.items)) {
    const invoiceNo = cellText(row.invoiceNo).trim();
    if (!invoiceNo) continue;
    const list = itemsByInvoice.get(invoiceNo) ?? [];
    list.push({
      name: cellText(row.item),
      description: cellText(row.description),
      hsn: cellText(row.hsn),
      qty: cellNumber(row.qty),
      rate: cellNumber(row.rate),
    });
    itemsByInvoice.set(invoiceNo, list);
  }

  const records: InvoiceRecord[] = [];
  for (const row of readRows(book.invoices)) {
    const invoiceNo = cellText(row.invoiceNo).trim();
    if (!invoiceNo) continue;
    const items = itemsByInvoice.get(invoiceNo) ?? [];
    const discount = discountFromRow(row);
    const status: InvoiceStatus = cellText(row.status).trim().toLowerCase() === "paid" ? "paid" : "unpaid";
    records.push({
      invoiceNo,
      slug: invoiceSlug(invoiceNo),
      date: cellText(row.date).slice(0, 10),
      billTo: billToFromRow(row),
      items,
      discount,
      totals: computeTotals(items, discount),
      status,
      paidOn: status === "paid" ? cellText(row.paidOn).slice(0, 10) : "",
      createdAt: cellText(row.createdAt),
    });
  }
  return records;
}

let queue: Promise<unknown> = Promise.resolve();

// Serialises read → write so two quick submits can't get the same number or clobber each other.
export function withWorkbookLock<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export async function readInvoiceNumbers(): Promise<string[]> {
  const book = await loadBook();
  return readRows(book.invoices)
    .map((row) => cellText(row.invoiceNo).trim())
    .filter(Boolean);
}

export async function listInvoices(): Promise<InvoiceRecord[]> {
  return toRecords(await loadBook());
}

export async function getInvoice(slug: string): Promise<InvoiceRecord | null> {
  return (await listInvoices()).find((r) => r.slug === slug) ?? null;
}

export async function listCustomers(): Promise<CustomerRecord[]> {
  const book = await loadBook();
  const stats = new Map<string, { count: number; total: number; last: string }>();
  for (const record of toRecords(book)) {
    const key = customerKey(record.billTo.name);
    const s = stats.get(key) ?? { count: 0, total: 0, last: "" };
    s.count += 1;
    s.total += record.totals.totalPaise;
    if (record.date > s.last) s.last = record.date;
    stats.set(key, s);
  }
  return readRows(book.customers)
    .map((row) => {
      const billTo: BillTo = {
        name: cellText(row.name).trim(),
        address: cellText(row.address),
        gstin: cellText(row.gstin).trim().toUpperCase(),
        placeOfSupply: cellText(row.placeOfSupply).trim(),
      };
      const key = customerKey(billTo.name);
      const s = stats.get(key);
      return { ...billTo, key, invoiceCount: s?.count ?? 0, totalBilledPaise: s?.total ?? 0, lastInvoiceDate: s?.last ?? "" };
    })
    .filter((c) => c.name)
    .sort((a, b) => b.lastInvoiceDate.localeCompare(a.lastInvoiceDate) || a.name.localeCompare(b.name));
}

export async function appendInvoice(invoiceNo: string, input: InvoiceInput, totals: ComputedTotals): Promise<void> {
  const book = await loadBook();
  const rupees = (paise: number) => paise / 100;
  const { discount } = input;

  appendRow(book.invoices, {
    invoiceNo,
    date: input.date,
    customer: input.billTo.name,
    address: input.billTo.address,
    gstin: input.billTo.gstin,
    placeOfSupply: input.billTo.placeOfSupply,
    items: totals.lines.map((l) => `${l.name} ×${l.qty} @${rupees(l.ratePaise)}`).join("; "),
    subtotal: rupees(totals.subtotalPaise),
    discount: totals.discountPaise > 0 ? (discount.type === "percent" ? `${discount.value}%` : `₹${discount.value}`) : "",
    discountAmount: rupees(totals.discountPaise),
    taxable: rupees(totals.taxablePaise),
    cgst: rupees(totals.cgstPaise),
    sgst: rupees(totals.sgstPaise),
    total: rupees(totals.totalPaise),
    words: totals.amountInWords,
    createdAt: nowStamp(),
    discountType: discount.type,
    discountValue: discount.value,
    status: "Unpaid",
    paidOn: "",
  });

  for (const line of totals.lines) {
    appendRow(book.items, {
      invoiceNo,
      date: input.date,
      customer: input.billTo.name,
      item: line.name,
      description: line.description,
      hsn: line.hsn,
      qty: line.qty,
      rate: rupees(line.ratePaise),
      amount: rupees(line.amountPaise),
    });
  }

  upsertCustomer(book, input.billTo);
  await saveBook(book);
}

export async function setInvoiceStatus(slug: string, status: InvoiceStatus, paidOn: string): Promise<boolean> {
  const book = await loadBook();
  const row = findRow(book.invoices, "invoiceNo", (no) => invoiceSlug(no.trim()) === slug);
  if (!row) return false;
  writeRow(book.invoices, row, {
    status: status === "paid" ? "Paid" : "Unpaid",
    paidOn: status === "paid" ? paidOn : "",
  });
  await saveBook(book);
  return true;
}
