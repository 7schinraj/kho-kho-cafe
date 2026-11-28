"use client";

import { useState } from "react";
import type { Filters } from "@/lib/filters";
import { todayIso } from "@/lib/format";
import { type Period } from "@/lib/periods";
import { useFilterNav } from "../invoices/useFilterNav";
import { PeriodOptions, useCustomRange } from "../invoices/PeriodOptions";
import { ChevronIcon, FilterIcon, Spinner } from "../ui/Icons";
import { Popover } from "../ui/Popover";

export function PeriodMenu({ filters, period }: { filters: Filters; period: Period }) {
  const { go, pending } = useFilterNav("/", filters, "this-month");
  const [draft, setDraft] = useState(filters.period);
  const range = useCustomRange(period);

  return (
    <Popover
      title="Show data for"
      triggerLabel={`Period: ${period.label}. Change period`}
      onOpen={() => {
        setDraft(filters.period);
        range.reset(todayIso());
      }}
      triggerClassName={(open) =>
        `flex h-11 max-w-[62vw] items-center gap-2 sm:h-10 sm:max-w-[240px] rounded-lg border bg-white pr-3 pl-2 text-[14px] font-medium transition-colors hover:border-black/20 ${
          open ? "border-navy/40 ring-2 ring-gold/40" : "border-black/[0.1]"
        }`
      }
      trigger={
        <>
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-navy text-white">
            {pending ? <Spinner className="size-3.5" /> : <FilterIcon className="size-3.5" />}
          </span>
          <span className="truncate">{period.label}</span>
          <ChevronIcon direction="down" className="size-4 shrink-0 text-muted" />
        </>
      }
    >
      {(close) => (
        <PeriodOptions
          value={draft}
          currentLabel={filters.period === "custom" ? period.label : ""}
          range={range}
          onPick={(key) => {
            if (key === "custom") {
              setDraft("custom");
              return;
            }
            go({ period: key, from: "", to: "" });
            close();
          }}
          onApplyCustom={() => {
            go({ period: "custom", from: range.from, to: range.to });
            close();
          }}
          onCancelCustom={() => setDraft(filters.period)}
        />
      )}
    </Popover>
  );
}
