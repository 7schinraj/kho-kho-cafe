// PHASE2:BEGIN
// import { promises as fs } from "node:fs";
// import path from "node:path";
// import { renderToBuffer } from "@react-pdf/renderer";
// import type { NextRequest } from "next/server";
// import { shortDate } from "@/lib/dates";
// import { listInvoices } from "@/lib/excel";
// import { invoicesToCsv } from "@/lib/export/csv";
// import { exportFileName } from "@/lib/export/rows";
// import { invoicesToXlsx } from "@/lib/export/xlsx";
// import { applyFilters, parseFilters, periodFor, SORT_OPTIONS } from "@/lib/filters";
// import { todayIso } from "@/lib/format";
// import { ReportDocument } from "@/lib/pdf/ReportDocument";
// import { summarize } from "@/lib/stats";
// 
// const TYPES = {
//   xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
//   csv: "text/csv; charset=utf-8",
//   pdf: "application/pdf",
// } as const;
// 
// export async function GET(request: NextRequest) {
//   const params = request.nextUrl.searchParams;
//   const format = params.get("format") as keyof typeof TYPES | null;
//   if (!format || !(format in TYPES)) {
//     return Response.json({ error: "format must be xlsx, csv or pdf" }, { status: 400 });
//   }
// 
//   const today = todayIso();
//   const filters = parseFilters(params, "all");
//   const period = periodFor(filters, today);
//   const records = applyFilters(await listInvoices(), filters, period);
//   const fileName = exportFileName(period.label, format);
// 
//   let body: Buffer | string;
//   if (format === "csv") {
//     body = invoicesToCsv(records);
//   } else if (format === "xlsx") {
//     body = await invoicesToXlsx(records, period.label);
//   } else {
//     const notes = [
//       filters.status !== "all" ? `${filters.status === "paid" ? "Paid" : "Unpaid"} only` : "",
//       filters.q ? `Search: “${filters.q}”` : "",
//       filters.sort !== "newest" ? SORT_OPTIONS.find((o) => o.value === filters.sort)?.label ?? "" : "",
//     ].filter(Boolean);
//     const logo = await fs.readFile(path.join(process.cwd(), "public", "logo.png")).catch(() => undefined);
//     body = await renderToBuffer(
//       <ReportDocument
//         title={period.from ? `${period.label} (${shortDate(period.from)} – ${shortDate(period.to ?? today)})` : period.label}
//         filtersNote={notes.join(" · ")}
//         records={records}
//         summary={summarize(records)}
//         logo={logo}
//         generatedOn={shortDate(today)}
//       />,
//     );
//   }
// 
//   return new Response(typeof body === "string" ? body : new Uint8Array(body), {
//     headers: {
//       "Content-Type": TYPES[format],
//       "Content-Disposition": `attachment; filename="${fileName}"`,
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
