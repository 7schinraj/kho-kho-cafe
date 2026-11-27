"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DEFAULT_PLACE_OF_SUPPLY } from "@/lib/config";
import { computeTotals } from "@/lib/computeTotals";
import { formatRupee, invoiceFileName, todayIso } from "@/lib/format";
import { customerKey, type CustomerRecord } from "@/lib/records";
import { invoiceSchema, type InvoiceFormValues, type InvoiceInput } from "@/lib/schema";
import { InvoicePreview } from "../InvoicePreview";
import { Button, buttonClass } from "../ui/Button";
import { AlertIcon, CheckIcon, ChevronIcon, DownloadIcon, ResetIcon } from "../ui/Icons";
import { SegmentedControl } from "../ui/SegmentedControl";
import { useMediaQuery } from "../ui/useMediaQuery";
import { EMPTY_ITEM, InvoiceForm } from "./InvoiceForm";

type Tab = "form" | "preview";
type Notice =
  | { kind: "success"; message: string; fileUrl: string; fileName: string; slug: string }
  | { kind: "error"; message: string }
  | null;

const DRAFT_KEY = "khogo-invoice-draft-v2";

function blankInvoice(): InvoiceFormValues {
  return {
    date: todayIso(),
    billTo: { name: "", address: "", gstin: "", placeOfSupply: DEFAULT_PLACE_OF_SUPPLY },
    items: [{ ...EMPTY_ITEM }],
    discount: { type: "percent", value: "" },
  };
}

function firstErrorPath(errors: FieldErrors, prefix = ""): string | null {
  for (const [key, value] of Object.entries(errors)) {
    if (!value) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value.message === "string" && ("ref" in value || "type" in value)) return path;
    const nested = firstErrorPath(value as FieldErrors, path);
    if (nested) return nested;
  }
  return null;
}

function rememberCustomer(list: CustomerRecord[], input: InvoiceInput): CustomerRecord[] {
  const key = customerKey(input.billTo.name);
  const existing = list.find((c) => c.key === key);
  const updated: CustomerRecord = {
    ...input.billTo,
    key,
    invoiceCount: (existing?.invoiceCount ?? 0) + 1,
    totalBilledPaise: existing?.totalBilledPaise ?? 0,
    lastInvoiceDate: input.date,
  };
  return [updated, ...list.filter((c) => c.key !== key)];
}

export function CreateInvoice({ customers: initialCustomers }: { customers: CustomerRecord[] }) {
  const form = useForm<InvoiceFormValues, unknown, InvoiceInput>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: blankInvoice(),
    mode: "onTouched",
    shouldFocusError: false,
  });
  const { control, handleSubmit, reset, setFocus } = form;
  const values = useWatch({ control }) as InvoiceFormValues;
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const [tab, setTab] = useState<Tab>("form");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [customers, setCustomers] = useState(initialCustomers);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [numberVersion, setNumberVersion] = useState(0);
  const draftLoaded = useRef(false);

  const totals = useMemo(
    () => computeTotals(values.items ?? [], values.discount),
    [values.items, values.discount],
  );

  // Restore an unfinished invoice after a refresh.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) reset({ ...blankInvoice(), ...JSON.parse(saved), date: todayIso() });
    } catch {}
    draftLoaded.current = true;
  }, [reset]);

  const done = notice?.kind === "success";

  useEffect(() => {
    if (!draftLoaded.current || done) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(values));
      } catch {}
    }, 400);
    return () => clearTimeout(id);
  }, [values, done]);

  useEffect(() => {
    const date = values.date;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const controller = new AbortController();
    fetch(`/api/invoice/next-number?date=${encodeURIComponent(date)}`, { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.invoiceNo) setInvoiceNo(data.invoiceNo);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [values.date, numberVersion]);

  useEffect(() => {
    const url = notice?.kind === "success" ? notice.fileUrl : undefined;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [notice]);

  const onValid = async (data: InvoiceInput) => {
    setSubmitting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setNotice({ kind: "error", message: body.error ?? "Something went wrong. Please try again." });
        return;
      }
      const assignedNo = res.headers.get("X-Invoice-No") ?? invoiceNo;
      const slug = res.headers.get("X-Invoice-Slug") ?? "";
      const fileName = invoiceFileName(assignedNo);
      const fileUrl = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = fileName;
      link.click();
      setNotice({ kind: "success", message: `Invoice ${assignedNo} saved`, fileUrl, fileName, slug });
      setInvoiceNo(assignedNo);
      setCustomers((list) => rememberCustomer(list, data));
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
    } catch {
      setNotice({ kind: "error", message: "Could not reach the server. Is it running?" });
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (errors: FieldErrors<InvoiceFormValues>) => {
    setTab("form");
    const path = firstErrorPath(errors as FieldErrors);
    if (path) requestAnimationFrame(() => setFocus(path as Parameters<typeof setFocus>[0], { shouldSelect: false }));
  };

  const submit = handleSubmit(onValid, onInvalid);

  const startNew = () => {
    reset(blankInvoice());
    setNotice(null);
    setTab("form");
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    setNumberVersion((v) => v + 1);
  };

  const view = {
    invoiceNo,
    date: values.date ?? "",
    billTo: {
      name: values.billTo?.name ?? "",
      address: values.billTo?.address ?? "",
      gstin: values.billTo?.gstin ?? "",
      placeOfSupply: values.billTo?.placeOfSupply ?? "",
    },
    totals,
  };

  return (
    <div className="flex h-dvh flex-col lg:h-[calc(100dvh-3.5rem)]">
      <header className="glass-bar z-20 shrink-0 border-b border-black/[0.06] pt-[env(safe-area-inset-top)] lg:bg-transparent lg:backdrop-blur-none">
        <div className="flex h-14 items-center justify-between gap-3 px-2 sm:px-4 lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-1 lg:gap-3">
            <Link href="/" className={buttonClass("ghost", "md", "px-2.5 lg:hidden")} aria-label="Back to dashboard">
              <ChevronIcon direction="left" className="size-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-[17px] font-semibold tracking-[-0.02em] lg:text-[22px]">New invoice</h1>
              <p className="hidden text-[13px] text-muted lg:block">Fill the details on the left — the invoice updates on the right.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" icon={<ResetIcon />} onClick={startNew} className="lg:hidden">
              Clear
            </Button>
            <Button variant="secondary" icon={<ResetIcon />} onClick={startNew} className="hidden lg:inline-flex">
              Clear
            </Button>
            <Button icon={<DownloadIcon />} loading={submitting} onClick={submit} className="hidden lg:inline-flex">
              Generate PDF
            </Button>
          </div>
        </div>
        <div className="px-4 pb-3 sm:px-6 lg:hidden">
          <SegmentedControl
            label="View"
            value={tab}
            onChange={setTab}
            options={[
              { value: "form", label: "Details" },
              { value: "preview", label: "Preview" },
            ]}
          />
        </div>
      </header>

      <main className="grid min-h-0 flex-1 lg:grid-cols-2 lg:border-t lg:border-black/[0.06]">
        <div className={`scroll-pane min-h-0 ${tab === "form" ? "block" : "hidden"} lg:block`} aria-label="Invoice details">
          <form
            onSubmit={submit}
            noValidate
            className="mx-auto w-full max-w-2xl px-4 pt-4 pb-36 sm:px-6 sm:pt-6 lg:max-w-none lg:px-8 lg:pt-6 lg:pb-12 xl:px-12"
          >
            {notice ? <NoticeBanner notice={notice} onNew={startNew} onDismiss={() => setNotice(null)} /> : null}
            <InvoiceForm form={form} totals={totals} invoiceNo={invoiceNo} customers={customers} />
          </form>
        </div>

        <div
          className={`scroll-pane min-h-0 bg-black/[0.025] lg:border-l lg:border-black/[0.06] ${
            tab === "preview" ? "block" : "hidden"
          } lg:block`}
          aria-label="Invoice preview"
        >
          <div className="hidden items-center justify-between px-8 pt-6 lg:flex xl:px-12">
            <p className="text-[13px] font-medium text-muted">Live preview</p>
            <p className="text-[13px] text-faint">A4 · updates as you type</p>
          </div>
          <div className="pb-36 lg:pb-6">
            <InvoicePreview view={view} framePadding={isDesktop ? 40 : 16} />
          </div>
        </div>
      </main>

      <div className="glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.06] pb-safe lg:hidden">
        <div className="mx-auto flex h-[72px] max-w-2xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[12px] text-muted">Total</p>
            <p className="truncate text-[19px] font-semibold tracking-[-0.02em] text-navy tabular-nums">
              {formatRupee(totals.totalPaise)}
            </p>
          </div>
          {done ? (
            <Button size="lg" icon={<ResetIcon />} onClick={startNew}>
              New invoice
            </Button>
          ) : (
            <Button size="lg" icon={<DownloadIcon />} loading={submitting} onClick={submit}>
              Generate PDF
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function NoticeBanner({ notice, onNew, onDismiss }: { notice: NonNullable<Notice>; onNew: () => void; onDismiss: () => void }) {
  const success = notice.kind === "success";
  return (
    <div
      role={success ? "status" : "alert"}
      className={`mb-4 flex flex-col gap-3 rounded-[22px] p-4 sm:mb-5 ${
        success ? "bg-success/[0.08] ring-1 ring-success/15" : "bg-danger/[0.06] ring-1 ring-danger/15"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-px grid size-6 shrink-0 place-items-center rounded-full text-white ${success ? "bg-success" : "bg-danger"}`}
        >
          {success ? <CheckIcon className="size-3.5" /> : <AlertIcon className="size-3.5" />}
        </span>
        <div>
          <p className="text-[15px] font-medium">{notice.message}</p>
          <p className="text-[13px] text-muted">
            {success ? "PDF downloaded and recorded in invoices.xlsx." : "Nothing was saved."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-9">
        {notice.kind === "success" ? (
          <>
            {notice.slug ? (
              <Link href={`/invoices/${notice.slug}`} className={buttonClass("secondary")}>
                View invoice
              </Link>
            ) : null}
            <a href={notice.fileUrl} download={notice.fileName} className={buttonClass("secondary")}>
              Download again
            </a>
            <Button onClick={onNew}>New invoice</Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onDismiss}>
            Dismiss
          </Button>
        )}
      </div>
    </div>
  );
}
