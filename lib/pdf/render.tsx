import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import type { InvoiceView } from "../invoiceView";
import { InvoiceDocument } from "./InvoiceDocument";

const PUBLIC_DIR = path.join(process.cwd(), "public");

async function readOptional(file: string): Promise<Buffer | undefined> {
  try {
    return await fs.readFile(path.join(PUBLIC_DIR, file));
  } catch {
    return undefined;
  }
}

export async function renderInvoicePdf(view: InvoiceView): Promise<Buffer> {
  const [logo, qr] = await Promise.all([readOptional("logo.png"), readOptional("upi-qr.png")]);
  return renderToBuffer(<InvoiceDocument view={view} logo={logo} qr={qr} />);
}
