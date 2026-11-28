// PHASE2:BEGIN
// import { z } from "zod";
// import { setInvoiceStatus, withWorkbookLock, WorkbookLockedError } from "@/lib/excel";
// import { todayIso } from "@/lib/format";
// 
// const bodySchema = z.object({
//   status: z.enum(["paid", "unpaid"]),
//   paidOn: z
//     .string()
//     .regex(/^\d{4}-\d{2}-\d{2}$/)
//     .refine((d) => d <= todayIso(), "Payment date can't be in the future")
//     .optional(),
// });
// 
// export async function PATCH(request: Request, ctx: RouteContext<"/api/invoices/[slug]">) {
//   const { slug } = await ctx.params;
//   const parsed = bodySchema.safeParse(await request.json().catch(() => null));
//   if (!parsed.success) return Response.json({ error: "Invalid status update" }, { status: 400 });
// 
//   const { status, paidOn } = parsed.data;
//   try {
//     const found = await withWorkbookLock(() => setInvoiceStatus(slug, status, paidOn ?? todayIso()));
//     if (!found) return Response.json({ error: "Invoice not found" }, { status: 404 });
//     return Response.json({ ok: true });
//   } catch (err) {
//     if (err instanceof WorkbookLockedError) return Response.json({ error: err.message }, { status: 409 });
//     console.error("Status update failed", err);
//     return Response.json({ error: "Could not update the invoice." }, { status: 500 });
//   }
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
export function PATCH() {
  return Response.json({ error: "Not available in phase 1" }, { status: 404 });
}
// PHASE1-STUB:END
