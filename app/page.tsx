// PHASE2:BEGIN
// import { connection } from "next/server";
// import { Suspense, type ReactNode } from "react";
// import { PeriodMenu } from "@/components/dashboard/PeriodMenu";
// import { TrendChart } from "@/components/dashboard/TrendChart";
// import {
//   KpiCard,
//   OutstandingList,
//   Panel,
//   PanelLink,
//   PeriodEmptyNotice,
//   RecentInvoices,
//   StatStrip,
// } from "@/components/dashboard/Widgets";
// import { ButtonLink } from "@/components/ui/Button";
// import { PlusIcon, Spinner } from "@/components/ui/Icons";
// import { EmptyState, PageContainer, PageHeader } from "@/components/ui/PageHeader";
// import { listInvoices } from "@/lib/excel";
// import { filtersToQuery, parseFilters, periodFor } from "@/lib/filters";
// import { formatRupeeWhole, todayIso } from "@/lib/format";
// import { comparisonLabel, inPeriod, previousPeriod } from "@/lib/periods";
// import { inRange, monthlySeries, percentChange, summarize, unpaidInvoices } from "@/lib/stats";
// 
// const RECENT_LIMIT = 6;
// 
// async function Dashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
//   const params = await searchParams;
//   await connection();
//   const today = todayIso();
//   const filters = parseFilters(params, "this-month");
//   const period = periodFor(filters, today);
//   const records = await listInvoices();
// 
//   if (records.length === 0) {
//     return (
//       <>
//         <DashboardHeader />
//         <EmptyState
//           title="Welcome to KHO-GO Billing"
//           body="Create your first invoice — billing totals, GST and payments will appear here."
//           action={
//             <ButtonLink href="/invoices/new" icon={<PlusIcon />}>
//               Create first invoice
//             </ButtonLink>
//           }
//         />
//       </>
//     );
//   }
// 
//   const newestFirst = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.invoiceNo.localeCompare(a.invoiceNo));
//   const latestDate = newestFirst[0].date;
//   const current = newestFirst.filter((r) => inPeriod(r.date, period));
//   const prev = previousPeriod(period);
//   const summary = summarize(current);
//   const prevSummary = prev ? summarize(inRange(records, prev)) : null;
//   const vs = comparisonLabel(period);
//   // Chart window ends at the period's end, but never before the newest invoice (older data may be future-dated).
//   const horizon = latestDate > today ? latestDate : today;
//   const series = monthlySeries(records, period.to && period.to < horizon ? period.to : horizon);
//   const chartRange = `${series[0].label} ${series[0].year} – ${series.at(-1)!.label} ${series.at(-1)!.year}`;
//   const pending = unpaidInvoices(records, today);
//   const pendingTotal = pending.reduce((sum, r) => sum + r.totals.totalPaise, 0);
//   const periodQuery = filtersToQuery({ period: filters.period, from: filters.from, to: filters.to }, "all");
// 
//   return (
//     <div className="flex flex-col gap-5">
//       <DashboardHeader actions={<PeriodMenu filters={filters} period={period} />} />
// 
//       {current.length === 0 ? <PeriodEmptyNotice label={period.label} latestDate={latestDate} /> : null}
// 
//       <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
//         <KpiCard
//           label="Billed"
//           paise={summary.billedPaise}
//           delta={prevSummary ? { value: percentChange(summary.billedPaise, prevSummary.billedPaise), label: vs } : undefined}
//           detail={`${summary.count} ${summary.count === 1 ? "invoice" : "invoices"}`}
//         />
//         <KpiCard
//           label="Collected"
//           paise={summary.collectedPaise}
//           detail={
//             summary.billedPaise
//               ? `${Math.round((summary.collectedPaise / summary.billedPaise) * 100)}% of billed`
//               : "Nothing billed yet"
//           }
//         />
//         <KpiCard
//           label="Outstanding"
//           paise={summary.outstandingPaise}
//           detail={summary.unpaidCount ? `${summary.unpaidCount} unpaid ${summary.unpaidCount === 1 ? "invoice" : "invoices"}` : "All paid"}
//           tone={summary.outstandingPaise > 0 ? "accent" : "default"}
//         />
//         <KpiCard
//           label="GST collected"
//           paise={summary.gstPaise}
//           detail={`CGST ${formatRupeeWhole(summary.cgstPaise)} · SGST ${formatRupeeWhole(summary.sgstPaise)}`}
//         />
//       </div>
// 
//       <StatStrip
//         stats={[
//           { label: "Invoices", value: summary.count.toLocaleString("en-IN") },
//           { label: "Average invoice", paise: summary.averagePaise },
//           { label: "Taxable value", paise: summary.taxablePaise },
//           { label: "Discounts given", paise: summary.discountPaise },
//         ]}
//       />
// 
//       <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
//         <Panel title="Monthly billing" className="lg:col-span-2" action={<span className="text-[13px] text-muted">{chartRange}</span>}>
//           <TrendChart points={series} />
//         </Panel>
//         <Panel
//           title="Awaiting payment"
//           action={pending.length ? <PanelLink href="/invoices?status=unpaid&sort=oldest">See all</PanelLink> : undefined}
//         >
//           {pending.length ? (
//             <p className="-mt-2 mb-3 text-[13px] text-muted">
//               <span className="font-semibold text-ink tabular-nums">{formatRupeeWhole(pendingTotal)}</span> across {pending.length}{" "}
//               {pending.length === 1 ? "invoice" : "invoices"} · all time
//             </p>
//           ) : null}
//           <OutstandingList invoices={pending.slice(0, 5)} />
//         </Panel>
//       </div>
// 
//       <Panel
//         title="Recent invoices"
//         action={current.length ? <PanelLink href={`/invoices${periodQuery}`}>View all {current.length} →</PanelLink> : undefined}
//       >
//         {current.length ? (
//           <>
//             <p className="-mt-2 mb-4 text-[13px] text-muted">
//               {current.length > RECENT_LIMIT ? `Latest ${RECENT_LIMIT} of ${current.length}` : `${current.length} ${current.length === 1 ? "invoice" : "invoices"}`} in {period.label}
//             </p>
//             <RecentInvoices invoices={current.slice(0, RECENT_LIMIT)} />
//           </>
//         ) : (
//           <div className="flex flex-col items-center gap-3 py-8 text-center">
//             <p className="text-[14px] text-muted">No invoices in {period.label}.</p>
//             <ButtonLink href="/invoices/new" variant="secondary" icon={<PlusIcon />}>
//               Create invoice
//             </ButtonLink>
//           </div>
//         )}
//       </Panel>
//     </div>
//   );
// }
// 
// function DashboardHeader({ actions }: { actions?: ReactNode }) {
//   return (
//     <div className="mb-1">
//       <PageHeader title="Overview" actions={actions} />
//     </div>
//   );
// }
// 
// export default function DashboardPage(props: PageProps<"/">) {
//   return (
//     <PageContainer>
//       <Suspense
//         fallback={
//           <div className="flex flex-col gap-5">
//             <DashboardHeader />
//             <div className="grid h-64 place-items-center text-muted">
//               <Spinner className="size-6" />
//             </div>
//           </div>
//         }
//       >
//         <Dashboard searchParams={props.searchParams} />
//       </Suspense>
//     </PageContainer>
//   );
// }
// PHASE2:END

// PHASE1-STUB:BEGIN
import type { Metadata } from "next";
import { Suspense } from "react";
import { CreateInvoice } from "@/components/create/CreateInvoice";
import { Spinner } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "New invoice" };

// The form generates random ids while rendering, which Next doesn't allow during prerender; Suspense lets it render per visit.
export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="grid h-[60dvh] place-items-center text-muted">
          <Spinner className="size-6" />
        </div>
      }
    >
      <CreateInvoice />
    </Suspense>
  );
}
// PHASE1-STUB:END
