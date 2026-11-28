"use client";

// PHASE2: import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DEFAULT_PLACE_OF_SUPPLY } from "@/lib/config";
import { computeTotals } from "@/lib/computeTotals";
import { formatRupee, invoiceFileName, todayIso } from "@/lib/format";
import { rememberInvoiceNo, suggestInvoiceNo } from "@/lib/invoiceNumber";
// PHASE2: import { customerKey, type CustomerRecord } from "@/lib/records";
import { invoiceSchema, type InvoiceFormValues, type InvoiceInput } from "@/lib/schema";
import { shareInvoice } from "@/lib/share";
import { InvoicePreview } from "../InvoicePreview";
import { Button } from "../ui/Button";
import { AlertIcon, CheckIcon, DownloadIcon, EditIcon, ExpandIcon, EyeIcon, ResetIcon, ShrinkIcon, WhatsAppIcon } from "../ui/Icons";
import { SegmentedControl } from "../ui/SegmentedControl";
import { useKeyboardOpen } from "../ui/useKeyboardOpen";
import { useMediaQuery } from "../ui/useMediaQuery";
import { EMPTY_ITEM, InvoiceForm } from "./InvoiceForm";
import { GeneratingOverlay, type GenerateStatus } from "./GeneratingOverlay";
import { InvoiceReadyDialog } from "./InvoiceReadyDialog";

type Tab = "form" | "preview";
type Notice =
  | {
      kind: "success";
      message: string;
      fileUrl: string;
      fileName: string;
      file: File;
      invoiceNo: string;
      customer: string;
      totalText: string;
    }
  | { kind: "error"; message: string }
  | null;

const DRAFT_KEY = "khogo-invoice-draft-v2";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Returns a function that reports milliseconds since it was created (used from the submit handler only).
function stopwatch() {
  const start = performance.now();
  return () => performance.now() - start;
}

// The date is filled in by an effect after mount: reading the clock while rendering would freeze the
// build-time (UTC) date into the prerendered page.
function blankInvoice(invoiceNo = "", date = ""): InvoiceFormValues {
  return {
    invoiceNo,
    date,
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

// PHASE2: remembers customers returned by the Customers sheet so they can be picked again.
// function rememberCustomer(list: CustomerRecord[], input: InvoiceInput): CustomerRecord[] {
//   const key = customerKey(input.billTo.name);
//   const existing = list.find((c) => c.key === key);
//   const updated: CustomerRecord = {
//     ...input.billTo,
//     key,
//     invoiceCount: (existing?.invoiceCount ?? 0) + 1,
//     totalBilledPaise: existing?.totalBilledPaise ?? 0,
//     lastInvoiceDate: input.date,
//   };
//   return [updated, ...list.filter((c) => c.key !== key)];
// }

// PHASE2: export function CreateInvoice({ customers: initialCustomers }: { customers: CustomerRecord[] }) {
export function CreateInvoice() {
  const form = useForm<InvoiceFormValues, unknown, InvoiceInput>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: blankInvoice(),
    mode: "onTouched",
    shouldFocusError: false,
  });
  const { control, handleSubmit, reset, setFocus, getValues, setValue } = form;
  const invoiceNoEdited = Boolean(form.formState.dirtyFields.invoiceNo);
  const values = useWatch({ control }) as InvoiceFormValues;
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const [tab, setTab] = useState<Tab>("form");
  // PHASE2: const [customers, setCustomers] = useState(initialCustomers);
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState<GenerateStatus | null>(null);
  const [generatingFor, setGeneratingFor] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [shareHint, setShareHint] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const keyboardOpen = useKeyboardOpen();
  const [actualSize, setActualSize] = useState(false);
  const draftLoaded = useRef(false);

  const totals = useMemo(
    () => computeTotals(values.items ?? [], values.discount),
    [values.items, values.discount],
  );

  // Restore an unfinished invoice after a refresh, and suggest the next invoice number.
  useEffect(() => {
    const date = todayIso();
    let saved: Partial<InvoiceFormValues> = {};
    try {
      saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "{}") ?? {};
    } catch {}
    reset({ ...blankInvoice(), ...saved, date, invoiceNo: saved.invoiceNo || suggestInvoiceNo(date) });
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

  // A new financial year (April) restarts the numbering, unless the number was typed in by hand.
  useEffect(() => {
    if (!draftLoaded.current || invoiceNoEdited || !values.date || !/^\d{4}-\d{2}-\d{2}$/.test(values.date)) return;
    const next = suggestInvoiceNo(values.date);
    if (next !== getValues("invoiceNo")) setValue("invoiceNo", next);
  }, [values.date, invoiceNoEdited, getValues, setValue]);

  // PHASE2: the invoice number came from invoices.xlsx instead of this browser.
  // useEffect(() => {
  //   const date = values.date;
  //   if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  //   const controller = new AbortController();
  //   fetch(`/api/invoice/next-number?date=${encodeURIComponent(date)}`, { cache: "no-store", signal: controller.signal })
  //     .then((res) => (res.ok ? res.json() : null))
  //     .then((data) => { if (data?.invoiceNo) setInvoiceNo(data.invoiceNo); })
  //     .catch(() => {});
  //   return () => controller.abort();
  // }, [values.date, numberVersion]);

  // Wake the PDF function while the form is being filled, so the first Generate doesn't wait for a cold start.
  useEffect(() => {
    fetch("/api/invoice", { method: "GET", cache: "no-store" }).catch(() => {});
  }, []);

  useEffect(() => {
    const url = notice?.kind === "success" ? notice.fileUrl : undefined;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [notice]);

  const onValid = async (data: InvoiceInput) => {
    setSubmitting(true);
    setNotice(null);
    setShareHint(null);
    setDialogOpen(false);
    setGeneratingFor(`${data.invoiceNo} · ${data.billTo.name}`);
    setGenerating("working");
    const elapsed = stopwatch();
    try {
      const res = await fetch("/api/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setGenerating(null);
        setNotice({ kind: "error", message: body.error ?? "Something went wrong. Please try again." });
        return;
      }
      const blob = await res.blob();
      // Let the progress read as intentional rather than flash, then show the finished state briefly.
      await wait(Math.max(0, 900 - elapsed()));
      setGenerating("done");
      await wait(650);
      setGenerating(null);
      const fileName = invoiceFileName(data.invoiceNo);
      const fileUrl = URL.createObjectURL(blob);
      rememberInvoiceNo(data.invoiceNo);
      setNotice({
        kind: "success",
        message: `Invoice ${data.invoiceNo} is ready`,
        fileUrl,
        fileName,
        file: new File([blob], fileName, { type: "application/pdf" }),
        invoiceNo: data.invoiceNo,
        customer: data.billTo.name,
        totalText: formatRupee(computeTotals(data.items, data.discount).totalPaise),
      });
      setDialogOpen(true);
      // PHASE2: setCustomers((list) => rememberCustomer(list, data));
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
    } catch {
      setGenerating(null);
      setNotice({ kind: "error", message: "Could not reach the server. Check your connection and try again." });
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

  const onShare = async () => {
    if (notice?.kind !== "success") return;
    const outcome = await shareInvoice(notice);
    setShareHint(outcome === "whatsapp-text" ? "WhatsApp opened with the message — download the PDF and attach it there." : null);
  };

  const startNew = () => {
    const date = todayIso();
    reset(blankInvoice(suggestInvoiceNo(date), date));
    setNotice(null);
    setShareHint(null);
    setDialogOpen(false);
    setTab("form");
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
  };

  // Clear is an icon in the top bar, so guard it: if anything was typed, the first tap only asks "Clear?".
  const onClearClick = () => {
    if (confirmClear || !form.formState.isDirty) {
      setConfirmClear(false);
      startNew();
    } else {
      setConfirmClear(true);
    }
  };

  useEffect(() => {
    if (!confirmClear) return;
    const id = setTimeout(() => setConfirmClear(false), 3500);
    return () => clearTimeout(id);
  }, [confirmClear]);

  const view = {
    invoiceNo: values.invoiceNo ?? "",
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
    <div
      inert={generating !== null}
      className="flex h-[calc(100dvh-48px-env(safe-area-inset-top))] flex-col sm:h-[calc(100dvh-64px-env(safe-area-inset-top))] lg:h-[calc(100dvh-72px-env(safe-area-inset-top))]"
    >
      <header className="glass-bar z-20 shrink-0 border-b border-black/[0.06] lg:bg-transparent lg:backdrop-blur-none">
        <div className="flex h-[52px] items-center gap-2 px-3 sm:h-14 sm:gap-3 sm:px-6 lg:h-16 lg:px-8">
          <h1 className="hidden text-[22px] font-semibold tracking-[-0.02em] lg:block">New invoice</h1>

          {/* Phones: icon-only tabs and a Clear icon in one slim row (the logo bar above already names the app) */}
          <div className="min-w-0 flex-1 lg:hidden">
            <SegmentedControl
              label="View"
              value={tab}
              onChange={setTab}
              iconsOnlyOnPhone
              className="max-w-[200px] sm:max-w-[260px]"
              options={[
                { value: "form", label: "Details", icon: <EditIcon className="size-[18px]" /> },
                { value: "preview", label: "Preview", icon: <EyeIcon className="size-[18px]" /> },
              ]}
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onClearClick}
              aria-label={confirmClear ? "Tap again to clear the form" : "Clear form"}
              title={confirmClear ? "Tap again to clear" : "Clear form"}
              className={`inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-3 text-[14px] font-medium transition-colors lg:h-10 lg:bg-black/[0.05] lg:hover:bg-black/[0.08] ${
                confirmClear ? "bg-danger/[0.1] text-danger" : "text-navy hover:bg-navy/[0.06] lg:text-ink"
              }`}
            >
              <ResetIcon className="size-[18px]" />
              <span className={confirmClear ? "" : "max-lg:sr-only"}>{confirmClear ? "Clear?" : "Clear"}</span>
            </button>
            {done ? (
              <Button icon={<WhatsAppIcon />} onClick={onShare} className="max-lg:hidden">
                Share on WhatsApp
              </Button>
            ) : null}
            <Button
              variant={done ? "secondary" : "primary"}
              icon={<DownloadIcon />}
              loading={submitting}
              onClick={submit}
              className="max-lg:hidden"
            >
              {done ? "Generate again" : "Generate PDF"}
            </Button>
          </div>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 lg:grid-cols-2 lg:border-t lg:border-black/[0.06]">
        <div className={`scroll-pane min-h-0 ${tab === "form" ? "block" : "hidden"} lg:block`} aria-label="Invoice details">
          <form
            onSubmit={submit}
            noValidate
            className="mx-auto w-full max-w-2xl px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+96px)] sm:px-6 sm:pt-6 lg:max-w-none lg:px-8 lg:pt-6 lg:pb-12 xl:px-12"
          >
            {notice ? (
              <NoticeBanner notice={notice} hint={shareHint} onShare={onShare} onNew={startNew} onDismiss={() => setNotice(null)} />
            ) : null}
            {/* PHASE2: <InvoiceForm form={form} totals={totals} customers={customers} /> */}
            <InvoiceForm form={form} totals={totals} />
          </form>
        </div>

        <div
          className={`scroll-pane min-h-0 bg-black/[0.025] lg:border-l lg:border-black/[0.06] ${
            tab === "preview" ? "block" : "hidden"
          } ${actualSize && !isDesktop ? "overflow-x-auto" : ""} lg:block`}
          aria-label="Invoice preview"
        >
          <div className="hidden items-center justify-between px-8 pt-6 lg:flex xl:px-12">
            <p className="text-[13px] font-medium text-muted">Live preview</p>
            <p className="text-[13px] text-faint">A4 · updates as you type</p>
          </div>
          <div className="sticky left-0 flex justify-end px-3 pt-2 sm:px-6 lg:hidden">
            <button
              type="button"
              onClick={() => setActualSize((v) => !v)}
              aria-pressed={actualSize}
              aria-label={actualSize ? "Fit invoice to screen" : "Show invoice at actual size"}
              title={actualSize ? "Fit to screen" : "Actual size"}
              className="grid size-11 place-items-center rounded-lg border border-black/[0.1] bg-white text-navy transition-colors hover:border-black/20"
            >
              {actualSize ? <ShrinkIcon className="size-[18px]" /> : <ExpandIcon className="size-[18px]" />}
            </button>
          </div>
          <div className="pb-[calc(env(safe-area-inset-bottom)+96px)] lg:pb-6">
            <InvoicePreview view={view} framePadding={isDesktop ? 40 : 16} actualSize={actualSize && !isDesktop} />
          </div>
        </div>
      </main>

      <div
        className={`glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.06] pb-safe lg:hidden ${keyboardOpen ? "hidden" : ""}`}
      >
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 [@media(max-height:500px)]:h-14">
          <div className="min-w-0">
            <p className="text-[12px] text-muted">Total</p>
            <p className="text-[clamp(16px,5.2vw,19px)] leading-tight font-semibold tracking-[-0.02em] whitespace-nowrap text-navy tabular-nums">
              {formatRupee(totals.totalPaise)}
            </p>
          </div>
          {done ? (
            <div className="flex shrink-0 gap-2">
              <Button size="lg" variant="secondary" icon={<ResetIcon />} onClick={startNew} aria-label="New invoice" className="px-4" />
              <Button size="lg" icon={<WhatsAppIcon className="size-5" />} onClick={onShare} className="px-5">
                Share
              </Button>
            </div>
          ) : (
            <Button size="lg" icon={<DownloadIcon />} loading={submitting} onClick={submit} className="shrink-0 px-5">
              Generate<span className="max-[359px]:hidden"> PDF</span>
            </Button>
          )}
        </div>
      </div>

      {generating ? <GeneratingOverlay status={generating} subtitle={generatingFor} /> : null}

      {notice?.kind === "success" && dialogOpen ? (
        <InvoiceReadyDialog
          invoiceNo={notice.invoiceNo}
          customer={notice.customer}
          totalText={notice.totalText}
          fileUrl={notice.fileUrl}
          fileName={notice.fileName}
          hint={shareHint}
          onShare={onShare}
          onNew={startNew}
          onClose={() => setDialogOpen(false)}
        />
      ) : null}
    </div>
  );
}

function NoticeBanner({
  notice,
  hint,
  onShare,
  onNew,
  onDismiss,
}: {
  notice: NonNullable<Notice>;
  hint: string | null;
  onShare: () => void;
  onNew: () => void;
  onDismiss: () => void;
}) {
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
        <div className="min-w-0">
          <p className="text-[15px] font-medium break-words">{notice.message}</p>
          <p className="text-[13px] text-muted">
            {success ? hint ?? "Your PDF is ready — share it on WhatsApp or download it." : "Nothing was generated."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pl-9">
        {notice.kind === "success" ? (
          <>
            <Button icon={<WhatsAppIcon />} onClick={onShare}>
              Share on WhatsApp
            </Button>
            <a
              href={notice.fileUrl}
              download={notice.fileName}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-black/[0.05] px-4 text-sm font-medium text-ink hover:bg-black/[0.08]"
            >
              Download PDF
            </a>
            <Button variant="secondary" onClick={onNew}>
              New invoice
            </Button>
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
