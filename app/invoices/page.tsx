import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { ExportMenu } from "@/components/invoices/ExportMenu";
import { InvoiceCards, InvoiceTable } from "@/components/invoices/InvoiceList";
import { InvoicesToolbar } from "@/components/invoices/InvoicesToolbar";
import { buttonClass, ButtonLink } from "@/components/ui/Button";
import { PlusIcon, Spinner } from "@/components/ui/Icons";
import { EmptyState, PageContainer, PageHeader } from "@/components/ui/PageHeader";
import { listInvoices } from "@/lib/excel";
import { applyFilters, filtersToQuery, PAGE_SIZE, parseFilters, periodFor } from "@/lib/filters";
import { formatRupee, todayIso } from "@/lib/format";
import { summarize } from "@/lib/stats";

export const metadata: Metadata = { title: "Invoices" };

async function InvoicesContent({ searchParams }: { searchParams: PageProps<"/invoices">["searchParams"] }) {
  const params = await searchParams;
  await connection();
  const filters = parseFilters(params, "all");
  const period = periodFor(filters, todayIso());
  const all = await listInvoices();
  const results = applyFilters(all, filters, period);
  const summary = summarize(results);
  const visible = results.slice(0, filters.page * PAGE_SIZE);
  const hasFilters = filters.q || filters.status !== "all" || filters.period !== "all";

  return (
    <div className="flex flex-col gap-5">
      <InvoicesToolbar filters={filters} period={period} resultCount={results.length} />

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-[14px] text-muted">
          <span className="font-semibold text-ink">{summary.count}</span> {summary.count === 1 ? "invoice" : "invoices"}
          {period.from ? <> · {period.label}</> : null} · <span className="font-semibold text-ink tabular-nums">{formatRupee(summary.billedPaise)}</span> billed
          {summary.outstandingPaise > 0 ? (
            <>
              {" "}· <span className="font-semibold text-[#9a6a0c] tabular-nums">{formatRupee(summary.outstandingPaise)}</span> outstanding
            </>
          ) : null}
        </p>
        <div className="sm:hidden">
          <ExportMenu filters={filters} disabled={results.length === 0} />
        </div>
      </div>

      {all.length === 0 ? (
        <EmptyState
          title="No invoices yet"
          body="Invoices you generate show up here with their payment status."
          action={
            <ButtonLink href="/invoices/new" icon={<PlusIcon />}>
              Create your first invoice
            </ButtonLink>
          }
        />
      ) : results.length === 0 ? (
        <EmptyState
          title="No matching invoices"
          body="Try a different period, status or search."
          action={hasFilters ? <ButtonLink href="/invoices" variant="secondary">Clear filters</ButtonLink> : undefined}
        />
      ) : (
        <>
          <InvoiceTable records={visible} />
          <InvoiceCards records={visible} />
          {visible.length < results.length ? (
            <div className="flex justify-center pt-2">
              <Link
                href={`/invoices${filtersToQuery({ ...filters, page: filters.page + 1 }, "all")}`}
                scroll={false}
                className={buttonClass("secondary", "md")}
              >
                Show more ({results.length - visible.length} left)
              </Link>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function InvoicesPage(props: PageProps<"/invoices">) {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6">
        <PageHeader title="Invoices" subtitle="Every bill you've generated, with payment status." />
        <Suspense
          fallback={
            <div className="grid h-64 place-items-center text-muted">
              <Spinner className="size-6" />
            </div>
          }
        >
          <InvoicesContent searchParams={props.searchParams} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
