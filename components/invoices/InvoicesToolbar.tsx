"use client";

import { useEffect, useState } from "react";
import { SORT_OPTIONS, type Filters, type SortKey, type StatusFilter } from "@/lib/filters";
import type { Period } from "@/lib/periods";
import { controlClass } from "../ui/Field";
import { CloseIcon, SearchIcon } from "../ui/Icons";
import { SegmentedControl } from "../ui/SegmentedControl";
import { ExportMenu } from "./ExportMenu";
import { PeriodPicker } from "./PeriodPicker";
import { useFilterNav } from "./useFilterNav";

type InvoicesToolbarProps = { filters: Filters; period: Period; resultCount: number };

export function InvoicesToolbar({ filters, period, resultCount }: InvoicesToolbarProps) {
  const { go, pending } = useFilterNav("/invoices", filters, "all");
  const [query, setQuery] = useState(filters.q);
  const [sent, setSent] = useState(filters.q);
  const [prevQ, setPrevQ] = useState(filters.q);

  // The URL changed without us (e.g. "Clear filters"): reflect it in the box.
  if (filters.q !== prevQ) {
    setPrevQ(filters.q);
    if (filters.q !== sent) {
      setQuery(filters.q);
      setSent(filters.q);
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

  return (
    <div className={`flex flex-col gap-4 transition-opacity ${pending ? "opacity-70" : ""}`} aria-busy={pending}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search invoice no, customer, GSTIN or item"
            aria-label="Search invoices"
            className={`${controlClass} h-11 bg-white/80 pr-10 pl-10 ring-1 ring-black/[0.06] [&::-webkit-search-cancel-button]:hidden`}
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-faint hover:bg-black/[0.05] hover:text-ink"
            >
              <CloseIcon className="size-3.5" />
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl<StatusFilter>
            kind="radio"
            label="Payment status"
            className="w-[216px] flex-1 sm:flex-none"
            value={filters.status}
            onChange={(status) => go({ status })}
            options={[
              { value: "all", label: "All" },
              { value: "paid", label: "Paid" },
              { value: "unpaid", label: "Unpaid" },
            ]}
          />
          <label className="sr-only" htmlFor="sort">
            Sort
          </label>
          <select
            id="sort"
            value={filters.sort}
            onChange={(event) => go({ sort: event.target.value as SortKey })}
            className="h-9 shrink-0 cursor-pointer rounded-[10px] bg-black/[0.06] px-3 text-[13px] font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <div className="hidden sm:block">
            <ExportMenu filters={filters} disabled={resultCount === 0} />
          </div>
        </div>
      </div>
      <PeriodPicker filters={filters} period={period} onChange={go} />
    </div>
  );
}
