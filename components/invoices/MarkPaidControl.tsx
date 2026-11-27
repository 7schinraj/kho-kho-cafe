"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { todayIso } from "@/lib/format";
import type { InvoiceStatus } from "@/lib/records";
import { Button } from "../ui/Button";
import { CheckIcon } from "../ui/Icons";
import { DatePicker } from "../ui/DatePicker";

async function updateStatus(slug: string, status: InvoiceStatus, paidOn?: string): Promise<string | null> {
  try {
    const res = await fetch(`/api/invoices/${slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, paidOn }),
    });
    if (res.ok) return null;
    const body = await res.json().catch(() => ({}));
    return body.error ?? "Could not update the invoice.";
  } catch {
    return "Could not reach the server.";
  }
}

export function useStatusUpdate(slug: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const run = async (status: InvoiceStatus, paidOn?: string) => {
    setBusy(true);
    setError(null);
    const failure = await updateStatus(slug, status, paidOn);
    setBusy(false);
    if (failure) setError(failure);
    else startTransition(() => router.refresh());
    return !failure;
  };
  return { run, busy, error };
}

/** One-tap "paid today", for lists. */
export function QuickMarkPaid({ slug }: { slug: string }) {
  const { run, busy, error } = useStatusUpdate(slug);
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={busy}
      icon={busy ? undefined : <CheckIcon className="size-3.5" />}
      onClick={() => run("paid", todayIso())}
      title={error ?? "Mark as paid today"}
      className={error ? "text-danger" : ""}
    >
      {error ? "Retry" : "Paid"}
    </Button>
  );
}

/** Full control with a payment date, for the detail page. */
export function MarkPaidControl({ slug, status }: { slug: string; status: InvoiceStatus }) {
  const { run, busy, error } = useStatusUpdate(slug);
  const [open, setOpen] = useState(false);
  const [paidOn, setPaidOn] = useState(todayIso);

  if (status === "paid") {
    return (
      <div className="flex flex-col gap-2">
        <Button variant="secondary" loading={busy} onClick={() => run("unpaid")} className="w-full">
          Mark as unpaid
        </Button>
        {error ? <p className="text-[13px] text-danger">{error}</p> : null}
      </div>
    );
  }

  if (!open) {
    return (
      <Button icon={<CheckIcon />} onClick={() => setOpen(true)} className="w-full">
        Mark as paid
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white/70 p-3 ring-1 ring-black/[0.05]">
      <DatePicker
        id="paid-on"
        label="Payment received on"
        value={paidOn}
        onChange={setPaidOn}
        align="left"
        max={todayIso()}
      />
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => setOpen(false)} className="flex-1">
          Cancel
        </Button>
        <Button
          loading={busy}
          onClick={async () => {
            if (await run("paid", paidOn)) setOpen(false);
          }}
          className="flex-1"
        >
          Confirm
        </Button>
      </div>
      {error ? <p className="text-[13px] text-danger">{error}</p> : null}
    </div>
  );
}
