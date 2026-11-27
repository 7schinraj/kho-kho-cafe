"use client";

import { useState } from "react";
import { monthStart } from "@/lib/dates";
import { todayIso } from "@/lib/format";
import { PERIOD_OPTIONS, resolvePeriod, type Period, type PeriodKey } from "@/lib/periods";
import { Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";
import { CheckIcon } from "../ui/Icons";

export type CustomRange = ReturnType<typeof useCustomRange>;

export function useCustomRange(period: Period) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  return {
    from,
    to,
    setFrom,
    setTo,
    reset(today: string) {
      setFrom(period.from ?? monthStart(today));
      setTo(period.to && period.to < today ? period.to : today);
    },
  };
}

type PeriodOptionsProps = {
  value: PeriodKey;
  /** Label of the applied custom range, shown as its hint. */
  currentLabel: string;
  range: CustomRange;
  onPick: (key: PeriodKey) => void;
  onApplyCustom?: () => void;
  onCancelCustom?: () => void;
  /** When false the custom range has no own Apply/Cancel (a parent form applies it). */
  standalone?: boolean;
};

export function PeriodOptions({
  value,
  currentLabel,
  range,
  onPick,
  onApplyCustom,
  onCancelCustom,
  standalone = true,
}: PeriodOptionsProps) {
  const today = todayIso();
  return (
    <div className="flex flex-col">
      <div role="radiogroup" aria-label="Period" className="-mx-1 flex flex-col">
        {PERIOD_OPTIONS.map((option) => {
          const selected = value === option.value;
          const hint =
            option.value === "custom" ? currentLabel || "Pick dates" : resolvePeriod(option.value, today).label;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onPick(option.value)}
              className={`flex h-11 items-center gap-3 rounded-md px-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold/60 ${
                selected ? "bg-navy/[0.06]" : "hover:bg-black/[0.04]"
              }`}
            >
              <span className={`flex-1 text-[14.5px] ${selected ? "font-semibold text-navy" : "text-ink"}`}>
                {option.label}
              </span>
              <span className="truncate text-[13px] text-muted">{hint}</span>
              <span className="grid size-4 shrink-0 place-items-center text-navy">
                {selected ? <CheckIcon className="size-4" /> : null}
              </span>
            </button>
          );
        })}
      </div>

      {value === "custom" ? (
        <div className="mt-2 rounded-lg border border-black/[0.06] bg-fill/60 p-3">
          <div className="grid grid-cols-2 gap-3">
            <DatePicker id="range-from" label="From" value={range.from} onChange={range.setFrom} align="left" max={range.to || today} />
            <DatePicker id="range-to" label="To" value={range.to} onChange={range.setTo} />
          </div>
          {standalone ? (
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={onCancelCustom}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={onApplyCustom} disabled={!range.from || !range.to}>
                Apply
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
