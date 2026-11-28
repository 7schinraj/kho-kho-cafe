// PHASE2:BEGIN
// import type { Metadata } from "next";
// import Link from "next/link";
// import { connection } from "next/server";
// import { Suspense, type ReactNode } from "react";
// import { InvoiceCards, InvoiceTable } from "@/components/invoices/InvoiceList";
// import { ActiveFilters, InvoicesActions } from "@/components/invoices/InvoicesToolbar";
// import { StatusKpis } from "@/components/invoices/StatusKpis";
// import { buttonClass, ButtonLink } from "@/components/ui/Button";
// import { PlusIcon, Spinner } from "@/components/ui/Icons";
// import { EmptyState, PageContainer } from "@/components/ui/PageHeader";
// import { listInvoices } from "@/lib/excel";
// import { applyFilters, filtersToQuery, PAGE_SIZE, parseFilters, periodFor } from "@/lib/filters";
// import { todayIso } from "@/lib/format";
// import { summarize, unpaidInvoices } from "@/lib/stats";
// 
// export const metadata: Metadata = { title: "Invoices" };
// 
// async function InvoicesContent({ searchParams }: { searchParams: PageProps<"/invoices">["searchParams"] }) {
//   const params = await searchParams;
//   await connection();
//   const today = todayIso();
//   const filters = parseFilters(params, "all");
//   const period = periodFor(filters, today);
//   const all = await listInvoices();
//   const results = applyFilters(all, filters, period);
//   const summary = summarize(results);
//   const kpiBase = applyFilters(all, { ...filters, status: "all" }, period);
//   const oldestPending = unpaidInvoices(kpiBase, today)[0]?.daysPending ?? null;
//   const visible = results.slice(0, filters.page * PAGE_SIZE);
//   const hasFilters = filters.q || filters.status !== "all" || filters.period !== "all";
// 
//   return (
//     <div className="flex flex-col gap-5">
//       <InvoicesHeader actions={<InvoicesActions filters={filters} period={period} resultCount={results.length} />} />
// 
//       <ActiveFilters filters={filters} period={period} />
// 
//       {all.length ? <StatusKpis filters={filters} summary={summarize(kpiBase)} oldestPendingDays={oldestPending} /> : null}
// 
//       {all.length === 0 ? (
//         <EmptyState
//           title="No invoices yet"
//           body="Invoices you generate show up here with their payment status."
//           action={
//             <ButtonLink href="/invoices/new" icon={<PlusIcon />}>
//               Create your first invoice
//             </ButtonLink>
//           }
//         />
//       ) : results.length === 0 ? (
//         <EmptyState
//           title="No matching invoices"
//           body="Try a different period, status or search."
//           action={hasFilters ? <ButtonLink href="/invoices" variant="secondary">Clear filters</ButtonLink> : undefined}
//         />
//       ) : (
//         <>
//           <InvoiceTable records={visible} summary={summary} />
//           <InvoiceCards records={visible} />
//           {visible.length < results.length ? (
//             <div className="flex justify-center pt-2">
//               <Link
//                 href={`/invoices${filtersToQuery({ ...filters, page: filters.page + 1 }, "all")}`}
//                 scroll={false}
//                 className={buttonClass("secondary", "md")}
//               >
//                 Show more ({results.length - visible.length} left)
//               </Link>
//             </div>
//           ) : null}
//         </>
//       )}
//     </div>
//   );
// }
// 
// function InvoicesHeader({ actions }: { actions?: ReactNode }) {
//   return (
//     <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 sm:gap-x-6 sm:gap-y-4">
//       <div className="min-w-0 flex-1">
//         <h1 className="text-[26px] leading-tight font-bold tracking-[-0.03em] text-ink sm:text-[30px] lg:text-[34px]">Invoices</h1>
//       </div>
//       {actions}
//     </header>
//   );
// }
// 
// export default function InvoicesPage(props: PageProps<"/invoices">) {
//   return (
//     <PageContainer>
//       <Suspense
//         fallback={
//           <div className="flex flex-col gap-5">
//             <InvoicesHeader />
//             <div className="grid h-64 place-items-center text-muted">
//               <Spinner className="size-6" />
//             </div>
//           </div>
//         }
//       >
//         <InvoicesContent searchParams={props.searchParams} />
//       </Suspense>
//     </PageContainer>
//   );
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
import { notFound } from "next/navigation";

export default function Page() {
  notFound();
}
// PHASE1-STUB:END
