// PHASE2:BEGIN
// import { computeTotals } from "@/lib/computeTotals";
// import { appendInvoice, readInvoiceNumbers, withWorkbookLock, WorkbookLockedError } from "@/lib/excel";
// import { invoiceFileName } from "@/lib/format";
// import { nextInvoiceNo } from "@/lib/fy";
// import { renderInvoicePdf } from "@/lib/pdf/render";
// import { invoiceSlug } from "@/lib/records";
// import { invoiceSchema } from "@/lib/schema";
// 
// export async function POST(request: Request) {
//   const body = await request.json().catch(() => null);
//   const parsed = invoiceSchema.safeParse(body);
//   if (!parsed.success) {
//     const first = parsed.error.issues[0];
//     return Response.json({ error: first?.message ?? "Invalid invoice data" }, { status: 400 });
//   }
//   const input = parsed.data;
//   const totals = computeTotals(input.items, input.discount);
// 
//   try {
//     const { invoiceNo, pdf } = await withWorkbookLock(async () => {
//       const invoiceNo = nextInvoiceNo(await readInvoiceNumbers(), input.date);
//       const pdf = await renderInvoicePdf({ invoiceNo, date: input.date, billTo: input.billTo, totals });
//       await appendInvoice(invoiceNo, input, totals);
//       return { invoiceNo, pdf };
//     });
// 
//     return new Response(new Uint8Array(pdf), {
//       headers: {
//         "Content-Type": "application/pdf",
//         "Content-Disposition": `attachment; filename="${invoiceFileName(invoiceNo)}"`,
//         "X-Invoice-No": invoiceNo,
//         "X-Invoice-Slug": invoiceSlug(invoiceNo),
//         "Cache-Control": "no-store",
//       },
//     });
//   } catch (err) {
//     if (err instanceof WorkbookLockedError) {
//       return Response.json({ error: err.message }, { status: 409 });
//     }
//     console.error("Invoice generation failed", err);
//     return Response.json({ error: "Could not generate the invoice. Please try again." }, { status: 500 });
//   }
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
import { connection } from "next/server";
import { computeTotals } from "@/lib/computeTotals";
import { invoiceFileName } from "@/lib/format";
import { renderInvoicePdf } from "@/lib/pdf/render";
import { invoiceSchema } from "@/lib/schema";

// Warm-up ping from the form: loads this function (and the PDF library) before the user presses Generate.
export async function GET() {
  await connection();
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = invoiceSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return Response.json({ error: first?.message ?? "Invalid invoice data" }, { status: 400 });
  }
  const input = parsed.data;
  const totals = computeTotals(input.items, input.discount);

  try {
    const pdf = await renderInvoicePdf({
      invoiceNo: input.invoiceNo,
      date: input.date,
      billTo: input.billTo,
      totals,
    });
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${invoiceFileName(input.invoiceNo)}"`,
        "X-Invoice-No": encodeURIComponent(input.invoiceNo),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Invoice generation failed", err);
    return Response.json({ error: "Could not generate the invoice. Please try again." }, { status: 500 });
  }
}
// PHASE1-STUB:END
