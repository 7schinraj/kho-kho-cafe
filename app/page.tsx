import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { PeriodMenu } from "@/components/dashboard/PeriodMenu";
import { TrendChart } from "@/components/dashboard/TrendChart";
import {
  customerRows,
  itemRows,
  KpiCard,
  OutstandingList,
  Panel,
  PanelLink,
  RankedList,
  RecentList,
  StatStrip,
} from "@/components/dashboard/Widgets";
import { ButtonLink } from "@/components/ui/Button";
import { PlusIcon, Spinner } from "@/components/ui/Icons";
import { EmptyState, PageContainer, PageHeader } from "@/components/ui/PageHeader";
import { listInvoices } from "@/lib/excel";
import { filtersToQuery, parseFilters, periodFor } from "@/lib/filters";
import { formatRupeeWhole, todayIso } from "@/lib/format";
import { comparisonLabel, inPeriod, previousPeriod } from "@/lib/periods";
import { inRange, monthlySeries, percentChange, summarize, topCustomers, topItems, unpaidInvoices } from "@/lib/stats";

async function Dashboard({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const params = await searchParams;
  await connection();
  const today = todayIso();
  const filters = parseFilters(params, "this-month");
  const period = periodFor(filters, today);
  const records = await listInvoices();

  if (records.length === 0) {
    return (
      <>
        <DashboardHeader />
        <EmptyState
          title="Welcome to KHO-GO Billing"
          body="Create your first invoice — billing totals, GST and payments will appear here."
          action={
            <ButtonLink href="/invoices/new" icon={<PlusIcon />}>
              Create first invoice
            </ButtonLink>
          }
        />
      </>
    );
  }

  const current = records.filter((r) => inPeriod(r.date, period));
  const prev = previousPeriod(period);
  const summary = summarize(current);
  const prevSummary = prev ? summarize(inRange(records, prev)) : null;
  const vs = comparisonLabel(period);
  const series = monthlySeries(records, period.to && period.to < today ? period.to : today);
  const pending = unpaidInvoices(records, today);
  const pendingTotal = pending.reduce((sum, r) => sum + r.totals.totalPaise, 0);
  const recent = [...records].sort((a, b) => b.date.localeCompare(a.date) || b.invoiceNo.localeCompare(a.invoiceNo)).slice(0, 5);
  const periodQuery = filtersToQuery({ period: filters.period, from: filters.from, to: filters.to }, "all");

  return (
    <div className="flex flex-col gap-5">
      <DashboardHeader actions={<PeriodMenu filters={filters} period={period} />} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          label="Billed"
          value={formatRupeeWhole(summary.billedPaise)}
          delta={prevSummary ? { value: percentChange(summary.billedPaise, prevSummary.billedPaise), label: vs } : undefined}
          detail={`${summary.count} ${summary.count === 1 ? "invoice" : "invoices"}`}
        />
        <KpiCard
          label="Collected"
          value={formatRupeeWhole(summary.collectedPaise)}
          detail={
            summary.billedPaise
              ? `${Math.round((summary.collectedPaise / summary.billedPaise) * 100)}% of billed`
              : "Nothing billed yet"
          }
        />
        <KpiCard
          label="Outstanding"
          value={formatRupeeWhole(summary.outstandingPaise)}
          detail={summary.unpaidCount ? `${summary.unpaidCount} unpaid ${summary.unpaidCount === 1 ? "invoice" : "invoices"}` : "All paid"}
          tone={summary.outstandingPaise > 0 ? "accent" : "default"}
        />
        <KpiCard
          label="GST collected"
          value={formatRupeeWhole(summary.gstPaise)}
          detail={`CGST ${formatRupeeWhole(summary.cgstPaise)} · SGST ${formatRupeeWhole(summary.sgstPaise)}`}
        />
      </div>

      <StatStrip
        stats={[
          { label: "Invoices", value: summary.count.toLocaleString("en-IN") },
          { label: "Average invoice", value: formatRupeeWhole(summary.averagePaise) },
          { label: "Taxable value", value: formatRupeeWhole(summary.taxablePaise) },
          { label: "Discounts given", value: formatRupeeWhole(summary.discountPaise) },
        ]}
      />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        <Panel title="Monthly billing" className="lg:col-span-2" action={<span className="text-[13px] text-muted">Last 12 months</span>}>
          <TrendChart points={series} />
        </Panel>
        <Panel
          title="Awaiting payment"
          action={pending.length ? <PanelLink href="/invoices?status=unpaid&sort=oldest">See all</PanelLink> : undefined}
        >
          {pending.length ? (
            <p className="-mt-2 mb-3 text-[13px] text-muted">
              <span className="font-semibold text-ink tabular-nums">{formatRupeeWhole(pendingTotal)}</span> across {pending.length}{" "}
              {pending.length === 1 ? "invoice" : "invoices"} · all time
            </p>
          ) : null}
          <OutstandingList invoices={pending.slice(0, 5)} />
        </Panel>
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Top customers" action={<span className="text-[13px] text-muted">{period.label}</span>}>
          <RankedList rows={customerRows(topCustomers(current))} empty="No invoices in this period." />
        </Panel>
        <Panel title="Top items" action={<span className="text-[13px] text-muted">{period.label}</span>}>
          <RankedList rows={itemRows(topItems(current))} empty="No items sold in this period." />
        </Panel>
        <Panel
          title="Recent invoices"
          className="md:col-span-2 xl:col-span-1"
          action={<PanelLink href={`/invoices${periodQuery}`}>See all</PanelLink>}
        >
          <RecentList invoices={recent} />
        </Panel>
      </div>
    </div>
  );
}

function DashboardHeader({ actions }: { actions?: ReactNode }) {
  return (
    <div className="mb-1">
      <PageHeader title="Overview" subtitle="KHO-GO Sports Wear · billing and payments" actions={actions} />
    </div>
  );
}

export default function DashboardPage(props: PageProps<"/">) {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <div className="flex flex-col gap-5">
            <DashboardHeader />
            <div className="grid h-64 place-items-center text-muted">
              <Spinner className="size-6" />
            </div>
          </div>
        }
      >
        <Dashboard searchParams={props.searchParams} />
      </Suspense>
    </PageContainer>
  );
}
