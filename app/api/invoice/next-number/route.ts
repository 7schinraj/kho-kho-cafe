// PHASE2:BEGIN
// import { connection, type NextRequest } from "next/server";
// import { readInvoiceNumbers } from "@/lib/excel";
// import { nextInvoiceNo } from "@/lib/fy";
// import { todayIso } from "@/lib/format";
// 
// export async function GET(request: NextRequest) {
//   await connection();
//   const date = request.nextUrl.searchParams.get("date");
//   const isoDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayIso();
//   try {
//     const invoiceNo = nextInvoiceNo(await readInvoiceNumbers(), isoDate);
//     return Response.json({ invoiceNo }, { headers: { "Cache-Control": "no-store" } });
//   } catch (err) {
//     console.error("Could not read invoices.xlsx", err);
//     return Response.json({ error: "Could not read invoices.xlsx" }, { status: 500 });
//   }
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
export function GET() {
  return Response.json({ error: "Not available in phase 1" }, { status: 404 });
}
// PHASE1-STUB:END
