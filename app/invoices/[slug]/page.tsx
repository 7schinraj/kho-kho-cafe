import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { InvoicePreview } from "@/components/InvoicePreview";
import { MarkPaidControl } from "@/components/invoices/MarkPaidControl";
import { StatusPill } from "@/components/invoices/StatusPill";
import { buttonClass } from "@/components/ui/Button";
import { ChevronIcon, DownloadIcon, Spinner } from "@/components/ui/Icons";
import { PageContainer } from "@/components/ui/PageHeader";
import { TAX } from "@/lib/config";
import { daysBetween, shortDate } from "@/lib/dates";
import { getInvoice } from "@/lib/excel";
import { formatRupee, todayIso } from "@/lib/format";
import { addressLines } from "@/lib/invoiceView";

export const metadata: Metadata = { title: "Invoice" };

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="glass rounded-[22px] p-5">
      <h2 className="mb-3 text-[13px] font-semibold tracking-wide text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value, strong, accent }: { label: string; value: ReactNode; strong?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1 text-[15px]">
      <dt className="text-muted">{label}</dt>
      <dd className={`text-right tabular-nums ${strong ? "font-semibold" : ""} ${accent ? "text-success" : ""}`}>{value}</dd>
    </div>
  );
}

async function InvoiceDetail({ params }: { params: PageProps<"/invoices/[slug]">["params"] }) {
  const { slug } = await params;
  await connection();
  const record = await getInvoice(slug);
  if (!record) notFound();

  const { totals, billTo } = record;
  const daysPending = daysBetween(record.date, todayIso());
  const pdfUrl = `/api/invoices/${record.slug}/pdf`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Link href="/invoices" className="-ml-1 inline-flex w-fit items-center gap-1 text-[15px] text-navy hover:underline">
          <ChevronIcon direction="left" /> Invoices
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] tabular-nums lg:text-[34px]">
                {record.invoiceNo}
              </h1>
              <StatusPill status={record.status} />
            </div>
            <p className="mt-1 text-[15px] text-muted">
              {billTo.name} · {shortDate(record.date)}
            </p>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <a href={`${pdfUrl}?inline=1`} target="_blank" rel="noopener" className={buttonClass("secondary", "md")}>
              Open PDF
            </a>
            <a href={pdfUrl} className={buttonClass("primary", "md")}>
              <DownloadIcon /> Download
            </a>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <aside className="flex flex-col gap-4 lg:order-2 lg:sticky lg:top-20">
          <section className="glass relative z-10 rounded-[22px] p-5">
            <p className="text-[13px] text-muted">Total amount</p>
            <p className="mt-0.5 text-[32px] leading-tight font-bold tracking-[-0.03em] text-navy tabular-nums">
              {formatRupee(totals.totalPaise)}
            </p>
            <p className="mt-1 text-[13px] text-muted">{totals.amountInWords}</p>
            <div className="mt-4 border-t border-black/[0.06] pt-4">
              {record.status === "paid" ? (
                <p className="mb-3 text-[14px] text-success">
                  Paid on {shortDate(record.paidOn) || "—"}
                </p>
              ) : (
                <p className="mb-3 text-[14px] text-[#9a6a0c]">
                  {daysPending <= 0 ? "Billed today — awaiting payment" : `Awaiting payment · ${daysPending} ${daysPending === 1 ? "day" : "days"}`}
                </p>
              )}
              <MarkPaidControl slug={record.slug} status={record.status} />
            </div>
          </section>

          <Card title="Breakdown">
            <dl>
              <Row label="Subtotal" value={formatRupee(totals.subtotalPaise)} />
              {totals.discountPaise > 0 ? (
                <>
                  <Row label={totals.discountLabel} value={`− ${formatRupee(totals.discountPaise)}`} accent />
                  <Row label="Taxable value" value={formatRupee(totals.taxablePaise)} />
                </>
              ) : null}
              <Row label={`CGST (${TAX.cgstPercent}%)`} value={formatRupee(totals.cgstPaise)} />
              <Row label={`SGST (${TAX.sgstPercent}%)`} value={formatRupee(totals.sgstPaise)} />
              <div className="mt-2 border-t border-black/[0.06] pt-2">
                <Row label="Total" value={formatRupee(totals.totalPaise)} strong />
              </div>
            </dl>
          </Card>

          <Card title="Customer">
            <p className="text-[16px] font-semibold">{billTo.name}</p>
            <div className="mt-1 text-[14px] leading-relaxed text-muted">
              {addressLines(billTo.address).map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
            <dl className="mt-3 border-t border-black/[0.06] pt-2">
              <Row label="GSTIN" value={billTo.gstin || "—"} />
              <Row label="Place of supply" value={billTo.placeOfSupply || "—"} />
            </dl>
            <Link
              href={`/invoices?q=${encodeURIComponent(billTo.name)}`}
              className="mt-3 inline-block text-[14px] font-medium text-navy hover:underline"
            >
              All invoices for this customer →
            </Link>
          </Card>

          <Card title="Details">
            <dl>
              <Row label="Invoice date" value={shortDate(record.date)} />
              <Row label="Items" value={`${totals.lines.length} · ${totals.lines.reduce((n, l) => n + l.qty, 0)} pcs`} />
              <Row label="Created" value={record.createdAt || "—"} />
            </dl>
          </Card>
        </aside>

        <section className="glass overflow-hidden rounded-[22px] lg:order-1" aria-label="Invoice preview">
          <InvoicePreview
            view={{ invoiceNo: record.invoiceNo, date: record.date, billTo, totals }}
            framePadding={16}
          />
        </section>
      </div>
    </div>
  );
}

export default function InvoiceDetailPage(props: PageProps<"/invoices/[slug]">) {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <div className="grid h-64 place-items-center text-muted">
            <Spinner className="size-6" />
          </div>
        }
      >
        <InvoiceDetail params={props.params} />
      </Suspense>
    </PageContainer>
  );
}
