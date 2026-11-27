"use client";

import type { Filters } from "@/lib/filters";
import { PERIOD_OPTIONS, type Period, type PeriodKey } from "@/lib/periods";
import { DatePicker } from "../ui/DatePicker";

type PeriodPickerProps = {
  filters: Filters;
  period: Period;
  onChange: (patch: Partial<Filters>) => void;
};

export function PeriodPicker({ filters, period, onChange }: PeriodPickerProps) {
  const select = (key: PeriodKey) => {
    if (key === "custom") onChange({ period: "custom", from: period.from ?? "", to: period.to ?? "" });
    else onChange({ period: key, from: "", to: "" });
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        role="radiogroup"
        aria-label="Period"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {PERIOD_OPTIONS.map((option) => {
          const selected = filters.period === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => select(option.value)}
              className={`h-9 shrink-0 rounded-full px-4 text-[14px] font-medium transition-colors ${
                selected ? "bg-navy text-white" : "bg-black/[0.05] text-ink hover:bg-black/[0.08]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {filters.period === "custom" ? (
        <div className="grid max-w-md grid-cols-2 gap-3">
          <DatePicker
            id="period-from"
            label="From"
            align="left"
            value={period.from ?? ""}
            onChange={(from) => onChange({ period: "custom", from, to: period.to ?? "" })}
          />
          <DatePicker
            id="period-to"
            label="To"
            value={period.to ?? ""}
            onChange={(to) => onChange({ period: "custom", from: period.from ?? "", to })}
          />
        </div>
      ) : null}
    </div>
  );
}
