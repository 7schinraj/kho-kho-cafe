"use client";

import { useState } from "react";
import { todayIso } from "@/lib/format";
import type { InvoiceStatus } from "@/lib/records";
import { buttonClass, Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";
import { CheckIcon, ClockIcon, DownloadIcon } from "../ui/Icons";
import { Popover } from "../ui/Popover";
import { useStatusUpdate } from "./MarkPaidControl";

/** Phone/tablet bar pinned above the tab bar so the two main actions stay under the thumb. */
export function DetailActionBar({ slug, status, pdfUrl }: { slug: string; status: InvoiceStatus; pdfUrl: string }) {
  const { run, busy, error } = useStatusUpdate(slug);
  const [paidOn, setPaidOn] = useState(todayIso);

  return (
    <div className="glass-bar fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-black/[0.06] lg:hidden">
      {error ? <p className="px-4 pt-2 text-[12.5px] text-danger">{error}</p> : null}
      <div className="mx-auto flex max-w-2xl gap-2 px-4 py-2.5">
        <a href={pdfUrl} className={buttonClass("secondary", "lg", "h-11 flex-1")}>
          <DownloadIcon /> Download
        </a>
        {status === "paid" ? (
          <Button
            size="lg"
            variant="primary"
            loading={busy}
            icon={busy ? undefined : <ClockIcon />}
            onClick={() => run("unpaid")}
            className="h-11 flex-1"
          >
            Mark pending
          </Button>
        ) : (
          <div className="flex-1">
            <Popover
              title="Mark as paid"
              subtitle="When was the payment received?"
              floating
              align="right"
              width="w-[320px]"
              estimatedHeight={230}
              onOpen={() => setPaidOn(todayIso())}
              triggerLabel="Mark as paid"
              triggerClassName={() => buttonClass("primary", "lg", "h-11 w-full")}
              trigger={
                <>
                  <CheckIcon /> Mark paid
                </>
              }
            >
              {(close) => (
                <div className="flex flex-col gap-4">
                  <DatePicker id="bar-paid-on" label="Payment received on" value={paidOn} onChange={setPaidOn} align="left" max={todayIso()} />
                  <Button
                    size="lg"
                    loading={busy}
                    onClick={async () => {
                      if (await run("paid", paidOn)) close();
                    }}
                  >
                    Confirm payment
                  </Button>
                </div>
              )}
            </Popover>
          </div>
        )}
      </div>
    </div>
  );
}
