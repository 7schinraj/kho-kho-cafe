"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { monthStart } from "@/lib/dates";
import type { Filters } from "@/lib/filters";
import { todayIso } from "@/lib/format";
import { PERIOD_OPTIONS, resolvePeriod, type Period, type PeriodKey } from "@/lib/periods";
import { useFilterNav } from "../invoices/useFilterNav";
import { Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";
import { CheckIcon, ChevronIcon, FilterIcon, Spinner } from "../ui/Icons";
import { useMediaQuery } from "../ui/useMediaQuery";

type PeriodMenuProps = { filters: Filters; period: Period; basePath?: string; defaultPeriod?: PeriodKey };

export function PeriodMenu({ filters, period, basePath = "/", defaultPeriod = "this-month" }: PeriodMenuProps) {
  const { go, pending } = useFilterNav(basePath, filters, defaultPeriod);
  // Phones get a bottom sheet, portalled so no blurred ancestor can trap `position: fixed`.
  const asSheet = useMediaQuery("(max-width: 639px)");
  const [open, setOpen] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const panelId = useId();

  const openMenu = () => {
    const today = todayIso();
    setShowCustom(filters.period === "custom");
    setFrom(period.from ?? monthStart(today));
    setTo(period.to && period.to < today ? period.to : today);
    setOpen(true);
  };

  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const choose = (key: PeriodKey) => {
    if (key === "custom") {
      setShowCustom(true);
      return;
    }
    go({ period: key, from: "", to: "" });
    close();
  };

  const applyCustom = () => {
    go({ period: "custom", from, to });
    close();
  };

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target) || target.closest?.("[data-layer]")) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const today = open ? todayIso() : "";
  const hintFor = (key: PeriodKey) =>
    key === "custom" ? (filters.period === "custom" ? period.label : "Pick dates") : resolvePeriod(key, today).label;

  const panel = (
    <>
      {asSheet ? (
        <div aria-hidden onClick={() => close(false)} className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]" />
      ) : null}
      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            close();
          }
        }}
        className={
          asSheet
            ? "fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-white/95 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)] backdrop-blur-2xl"
            : "glass absolute top-[calc(100%+8px)] right-0 z-50 w-[340px] rounded-[22px] p-2 shadow-[0_12px_40px_-12px_rgba(19,40,77,0.18)]"
        }
        style={asSheet ? undefined : { backgroundColor: "rgb(255 255 255 / 0.94)" }}
      >
        {asSheet ? <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-black/15" /> : null}
        <p id={titleId} className="px-3 pt-1.5 pb-2 text-[12px] font-semibold tracking-wide text-faint uppercase">
          Show data for
        </p>

        <div role="radiogroup" aria-labelledby={titleId} className="flex flex-col">
          {PERIOD_OPTIONS.map((option) => {
            const selected = option.value === "custom" ? showCustom : !showCustom && filters.period === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => choose(option.value)}
                className={`flex items-center gap-3 rounded-xl px-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold/60 ${
                  asSheet ? "h-12" : "h-11"
                } ${selected ? "bg-navy/[0.06]" : "hover:bg-black/[0.04]"}`}
              >
                <span className={`flex-1 text-[15px] ${selected ? "font-semibold text-navy" : "font-medium text-ink"}`}>
                  {option.label}
                </span>
                <span className="truncate text-[13px] text-muted">{hintFor(option.value)}</span>
                <span className="grid size-4 shrink-0 place-items-center text-navy">
                  {selected ? <CheckIcon className="size-4" /> : null}
                </span>
              </button>
            );
          })}
        </div>

        {showCustom ? (
          <div className="mt-2 rounded-2xl bg-fill/80 p-3">
            <div className="grid grid-cols-2 gap-3">
              <DatePicker id="dash-from" label="From" value={from} onChange={setFrom} align="left" />
              <DatePicker id="dash-to" label="To" value={to} onChange={setTo} />
            </div>
            <div className="mt-3 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => (filters.period === "custom" ? close() : setShowCustom(false))}
              >
                Cancel
              </Button>
              <Button className="flex-1" onClick={applyCustom} disabled={!from || !to}>
                Apply
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`Period: ${period.label}. Change period`}
        onClick={() => (open ? close() : openMenu())}
        className={`flex h-10 max-w-[240px] items-center gap-2 rounded-full bg-white/80 pr-3 pl-1.5 text-[14px] font-medium ring-1 ring-black/[0.07] backdrop-blur transition-colors hover:bg-white ${
          open ? "bg-white ring-2 ring-gold/60" : ""
        }`}
      >
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-white">
          {pending ? <Spinner className="size-3.5" /> : <FilterIcon className="size-4" />}
        </span>
        <span className="truncate">{period.label}</span>
        <ChevronIcon direction="down" className={`size-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (asSheet ? createPortal(panel, document.body) : panel) : null}
    </div>
  );
}
