// PHASE2:BEGIN
// import { getInvoice } from "@/lib/excel";
// import { invoiceFileName } from "@/lib/format";
// import { renderInvoicePdf } from "@/lib/pdf/render";
// 
// export async function GET(request: Request, ctx: RouteContext<"/api/invoices/[slug]/pdf">) {
//   const { slug } = await ctx.params;
//   const record = await getInvoice(slug);
//   if (!record) return Response.json({ error: "Invoice not found" }, { status: 404 });
// 
//   const pdf = await renderInvoicePdf({
//     invoiceNo: record.invoiceNo,
//     date: record.date,
//     billTo: record.billTo,
//     totals: record.totals,
//   });
//   const inline = new URL(request.url).searchParams.get("inline") === "1";
//   return new Response(new Uint8Array(pdf), {
//     headers: {
//       "Content-Type": "application/pdf",
//       "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${invoiceFileName(record.invoiceNo)}"`,
//       "Cache-Control": "no-store",
//     },
//   });
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
export function GET() {
  return Response.json({ error: "Not available in phase 1" }, { status: 404 });
}
// PHASE1-STUB:END
