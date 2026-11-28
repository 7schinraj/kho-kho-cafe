"use client";

import { useEffect, useRef, useState } from "react";
import { SORT_OPTIONS, type Filters, type SortKey, type StatusFilter } from "@/lib/filters";
import { todayIso } from "@/lib/format";
import { PERIOD_OPTIONS, type Period, type PeriodKey } from "@/lib/periods";
import { Button } from "../ui/Button";
import { controlClass } from "../ui/Field";
import { CloseIcon, FilterIcon, SearchIcon, Spinner } from "../ui/Icons";
import { Popover } from "../ui/Popover";
import { SegmentedControl } from "../ui/SegmentedControl";
import { ExportMenu } from "./ExportMenu";
import { PeriodOptions, useCustomRange } from "./PeriodOptions";
import { useFilterNav } from "./useFilterNav";

type InvoicesActionsProps = { filters: Filters; period: Period; resultCount: number };

const SORT_SHORT: Record<SortKey, string> = { newest: "Newest", oldest: "Oldest", amount: "Amount" };

export const iconButtonClass = (open: boolean) =>
  `relative inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border bg-white px-3 text-[14px] font-medium text-ink transition-colors hover:border-black/20 sm:px-4 ${
    open ? "border-navy/40 ring-2 ring-gold/40" : "border-black/[0.1]"
  }`;

/** Search (collapsed to an icon until used), Filters and Export, for the Invoices page header. */
export function InvoicesActions({ filters, period, resultCount }: InvoicesActionsProps) {
  const { go, pending } = useFilterNav("/invoices", filters, "all");
  const [query, setQuery] = useState(filters.q);
  const [sent, setSent] = useState(filters.q);
  const [prevQ, setPrevQ] = useState(filters.q);
  const [searchOpen, setSearchOpen] = useState(Boolean(filters.q));
  const inputRef = useRef<HTMLInputElement>(null);

  // The URL changed without us (e.g. a chip removed, or a ?q= link): reflect it in the box.
  if (filters.q !== prevQ) {
    setPrevQ(filters.q);
    if (filters.q !== sent) {
      setQuery(filters.q);
      setSent(filters.q);
      if (filters.q) setSearchOpen(true);
    }
  }

  useEffect(() => {
    const next = query.trim();
    if (next === sent) return;
    const id = setTimeout(() => {
      setSent(next);
      go({ q: next });
    }, 300);
    return () => clearTimeout(id);
  }, [query, sent, go]);

  useEffect(() => {
    if (searchOpen && !filters.q) inputRef.current?.focus();
  }, [searchOpen, filters.q]);

  const closeSearch = () => {
    setQuery("");
    setSearchOpen(false);
  };

  const activeCount = [filters.period !== "all", filters.status !== "all", filters.sort !== "newest"].filter(Boolean).length;

  return (
    <div className={`flex items-center gap-2 ${searchOpen ? "w-full sm:w-auto" : ""}`}>
      {searchOpen ? (
        <div className="relative min-w-0 flex-1 sm:w-72 sm:flex-none lg:w-80">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-faint" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeSearch();
            }}
            placeholder="Invoice no, customer, GSTIN, item"
            aria-label="Search invoices"
            className={`${controlClass} h-11 rounded-lg border border-black/[0.1] bg-white pr-10 pl-10 focus:border-transparent [&::-webkit-search-cancel-button]:hidden`}
          />
          {pending ? (
            <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-faint" />
          ) : (
            <button
              type="button"
              aria-label={query ? "Clear search" : "Close search"}
              onClick={closeSearch}
              className="absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-md text-faint hover:bg-black/[0.05] hover:text-ink sm:right-2 sm:size-7"
            >
              <CloseIcon className="size-3.5" />
            </button>
          )}
        </div>
      ) : (
        <button type="button" aria-label="Search invoices" onClick={() => setSearchOpen(true)} className={iconButtonClass(false)}>
          <SearchIcon className="size-[18px]" />
        </button>
      )}
      <FilterPanel filters={filters} period={period} activeCount={activeCount} onApply={go} />
      <ExportMenu filters={filters} disabled={resultCount === 0} />
    </div>
  );
}

function FilterPanel({
  filters,
  period,
  activeCount,
  onApply,
}: {
  filters: Filters;
  period: Period;
  activeCount: number;
  onApply: (patch: Partial<Filters>) => void;
}) {
  const [draftPeriod, setDraftPeriod] = useState<PeriodKey>(filters.period);
  const [status, setStatus] = useState<StatusFilter>(filters.status);
  const [sort, setSort] = useState<SortKey>(filters.sort);
  const range = useCustomRange(period);

  return (
    <Popover
      title="Filter invoices"
      width="w-[380px]"
      triggerLabel={activeCount ? `Filters, ${activeCount} active` : "Filters"}
      triggerClassName={iconButtonClass}
      onOpen={() => {
        setDraftPeriod(filters.period);
        setStatus(filters.status);
        setSort(filters.sort);
        range.reset(todayIso());
      }}
      trigger={
        <>
          <FilterIcon className="size-[18px]" />
          <span className="hidden sm:inline">Filters</span>
          {activeCount ? (
            <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-navy text-[11px] font-semibold text-white ring-2 ring-canvas">
              {activeCount}
            </span>
          ) : null}
        </>
      }
    >
      {(close) => (
        <div className="flex flex-col gap-5">
          <section>
            <h3 className="mb-1.5 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">Period</h3>
            <PeriodOptions
              value={draftPeriod}
              currentLabel={filters.period === "custom" ? period.label : ""}
              range={range}
              onPick={setDraftPeriod}
              standalone={false}
            />
          </section>

          <section>
            <h3 className="mb-2 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">Payment status</h3>
            <SegmentedControl<StatusFilter>
              kind="radio"
              size="sm"
              label="Payment status"
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: "All" },
                { value: "paid", label: "Paid" },
                { value: "unpaid", label: "Unpaid" },
              ]}
            />
          </section>

          <section>
            <h3 className="mb-2 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">Sort by</h3>
            <SegmentedControl<SortKey>
              kind="radio"
              size="sm"
              label="Sort by"
              value={sort}
              onChange={setSort}
              options={SORT_OPTIONS.map((o) => ({ value: o.value, label: SORT_SHORT[o.value], ariaLabel: o.label }))}
            />
          </section>

          <div className="sticky bottom-0 -mx-4 -mb-4 flex gap-2 border-t border-black/[0.06] bg-white px-4 py-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                onApply({ period: "all", from: "", to: "", status: "all", sort: "newest" });
                close();
              }}
            >
              Reset
            </Button>
            <Button
              className="flex-1"
              disabled={draftPeriod === "custom" && (!range.from || !range.to)}
              onClick={() => {
                onApply({
                  period: draftPeriod,
                  from: draftPeriod === "custom" ? range.from : "",
                  to: draftPeriod === "custom" ? range.to : "",
                  status,
                  sort,
                });
                close();
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      )}
    </Popover>
  );
}

export function ActiveFilters({ filters, period }: { filters: Filters; period: Period }) {
  const { go } = useFilterNav("/invoices", filters, "all");
  const chips: { key: string; label: string; clear: Partial<Filters> }[] = [];
  if (filters.period !== "all") {
    const name = PERIOD_OPTIONS.find((o) => o.value === filters.period)?.label;
    chips.push({
      key: "period",
      label: filters.period === "custom" ? period.label : `${name} · ${period.label}`,
      clear: { period: "all", from: "", to: "" },
    });
  }
  if (filters.status !== "all") chips.push({ key: "status", label: filters.status === "paid" ? "Paid" : "Unpaid", clear: { status: "all" } });
  if (filters.sort !== "newest") {
    chips.push({ key: "sort", label: SORT_OPTIONS.find((o) => o.value === filters.sort)?.label ?? "", clear: { sort: "newest" } });
  }
  if (filters.q) chips.push({ key: "q", label: `“${filters.q}”`, clear: { q: "" } });
  if (!chips.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <span
          key={chip.key}
          className="inline-flex h-9 max-w-full items-center gap-0.5 rounded-md border border-black/[0.08] bg-white pr-0.5 pl-2.5 text-[13px] text-ink sm:h-8 sm:pr-1"
        >
          <span className="max-w-[58vw] truncate sm:max-w-[260px]" title={chip.label}>
            {chip.label}
          </span>
          <button
            type="button"
            aria-label={`Remove filter ${chip.label}`}
            onClick={() => go(chip.clear)}
            className="grid size-8 shrink-0 place-items-center rounded text-faint hover:bg-black/[0.05] hover:text-ink sm:size-6"
          >
            <CloseIcon className="size-3" />
          </button>
        </span>
      ))}
      {chips.length > 1 ? (
        <button
          type="button"
          onClick={() => go({ period: "all", from: "", to: "", status: "all", sort: "newest", q: "" })}
          className="h-9 px-2 text-[13px] font-medium text-navy hover:underline sm:h-8 sm:px-1"
        >
          Clear all
        </button>
      ) : null}
    </div>
  );
}
