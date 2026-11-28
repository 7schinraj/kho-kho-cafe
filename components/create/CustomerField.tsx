"use client";

import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { DEFAULT_PLACE_OF_SUPPLY } from "@/lib/config";
import { shortDate } from "@/lib/dates";
import { customerKey, type CustomerRecord } from "@/lib/records";
import type { InvoiceFormValues, InvoiceInput } from "@/lib/schema";
import { controlClass, FieldLabel, FieldMessage } from "../ui/Field";
import { CheckIcon, PlusIcon, UserIcon } from "../ui/Icons";

type CustomerFieldProps = {
  form: UseFormReturn<InvoiceFormValues, unknown, InvoiceInput>;
  customers: CustomerRecord[];
};

type Option = { kind: "customer"; customer: CustomerRecord } | { kind: "create"; name: string };

const MAX_OPTIONS = 6;

function cityOf(address: string): string {
  const lines = address.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.at(-1) ?? "";
}

export function CustomerField({ form, customers }: CustomerFieldProps) {
  const {
    register,
    control,
    setValue,
    setFocus,
    formState: { errors, isSubmitted },
  } = form;
  const name = (useWatch({ control, name: "billTo.name" }) ?? "") as string;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const field = register("billTo.name");
  const error = errors.billTo?.name?.message;

  const query = name.trim();
  const match = useMemo(() => customers.find((c) => c.key === customerKey(query)), [customers, query]);

  const options = useMemo<Option[]>(() => {
    const needle = query.toLowerCase();
    const found = customers
      .filter((c) => !needle || c.name.toLowerCase().includes(needle) || c.gstin.toLowerCase().includes(needle))
      .slice(0, MAX_OPTIONS)
      .map((customer) => ({ kind: "customer" as const, customer }));
    return query && !match ? [...found, { kind: "create" as const, name: query }] : found;
  }, [customers, query, match]);

  const showList = open && options.length > 0;
  const activeIndex = Math.min(active, options.length - 1);

  const pick = (option: Option) => {
    const opts = { shouldDirty: true, shouldValidate: isSubmitted };
    if (option.kind === "customer") {
      const { customer } = option;
      setValue("billTo.name", customer.name, opts);
      setValue("billTo.address", customer.address, opts);
      setValue("billTo.gstin", customer.gstin, opts);
      setValue("billTo.placeOfSupply", customer.placeOfSupply || DEFAULT_PLACE_OF_SUPPLY, opts);
      setOpen(false);
    } else {
      setOpen(false);
      requestAnimationFrame(() => setFocus("billTo.address"));
    }
  };

  const change = () => {
    const opts = { shouldDirty: true };
    setValue("billTo.name", "", opts);
    setValue("billTo.address", "", opts);
    setValue("billTo.gstin", "", opts);
    setValue("billTo.placeOfSupply", DEFAULT_PLACE_OF_SUPPLY, opts);
    setActive(0);
    setOpen(true);
    requestAnimationFrame(() => setFocus("billTo.name"));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!showList) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + step + options.length) % options.length);
    } else if (event.key === "Enter" && showList) {
      event.preventDefault();
      pick(options[activeIndex]);
    } else if (event.key === "Escape" && showList) {
      event.preventDefault();
      setOpen(false);
    }
  };

  const optionId = (i: number) => `${listId}-option-${i}`;

  return (
    <div className="relative flex min-w-0 flex-col gap-1.5">
      <FieldLabel htmlFor="billTo.name" required>
        Customer
      </FieldLabel>
      <input
        {...field}
        id="billTo.name"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? optionId(activeIndex) : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "billTo.name-error" : undefined}
        autoComplete="off"
        placeholder={customers.length ? "Search saved customers or type a new name" : "Customer or company name"}
        className={`${controlClass} h-11`}
        onChange={(event) => {
          field.onChange(event);
          setActive(0);
          setOpen(true);
        }}
        onFocus={(event) => {
          setOpen(true);
          // On phones the keyboard covers the lower half; bring the field (and its dropdown) to the top.
          if (window.matchMedia("(max-width: 639px)").matches) {
            const input = event.currentTarget;
            setTimeout(() => input.scrollIntoView({ block: "start", behavior: "smooth" }), 250);
          }
        }}
        onBlur={(event) => {
          field.onBlur(event);
          setOpen(false);
        }}
        onKeyDown={onKeyDown}
      />

      {showList ? (
        <ul
          id={listId}
          role="listbox"
          aria-label="Customers"
          className="glass absolute inset-x-0 top-[calc(100%+6px)] z-50 max-h-[45dvh] overflow-y-auto sm:max-h-80 rounded-2xl p-1.5 shadow-[0_12px_40px_-12px_rgba(19,40,77,0.18)]"
          style={{ backgroundColor: "rgb(255 255 255 / 0.94)" }}
        >
          {!query && customers.length ? (
            <li role="presentation" className="px-3 pt-1.5 pb-1 text-[12px] font-medium text-faint">
              Recent customers
            </li>
          ) : null}
          {options.map((option, i) => (
            <li
              key={option.kind === "customer" ? option.customer.key : "create"}
              id={optionId(i)}
              role="option"
              aria-selected={i === activeIndex}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => pick(option)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 ${
                i === activeIndex ? "bg-navy/[0.06]" : ""
              }`}
            >
              {option.kind === "customer" ? (
                <>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-fill text-[13px] font-semibold text-navy">
                    {option.customer.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-ink">{option.customer.name}</span>
                    <span className="block truncate text-[12.5px] text-muted">
                      {[option.customer.gstin, cityOf(option.customer.address)].filter(Boolean).join(" · ") || "No address saved"}
                    </span>
                  </span>
                  {option.customer.invoiceCount ? (
                    <span className="shrink-0 text-[12px] text-faint">
                      {option.customer.invoiceCount} {option.customer.invoiceCount === 1 ? "invoice" : "invoices"}
                    </span>
                  ) : null}
                </>
              ) : (
                <>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gold/15 text-gold">
                    <PlusIcon />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[15px] text-navy">
                    Create new customer <span className="font-semibold">“{option.name}”</span>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <FieldMessage id="billTo.name" error={error} />
      ) : match ? (
        <div className="flex items-center gap-2 px-0.5 text-[12.5px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-success/[0.08] px-2 py-0.5 font-medium text-success">
            <CheckIcon className="size-3" /> Saved customer
          </span>
          <span className="truncate text-muted">
            {match.invoiceCount
              ? `${match.invoiceCount} ${match.invoiceCount === 1 ? "invoice" : "invoices"} · last ${shortDate(match.lastInvoiceDate)}`
              : "No invoices yet"}
          </span>
          <button type="button" onClick={change} className="ml-auto shrink-0 font-medium text-navy hover:underline">
            Change
          </button>
        </div>
      ) : query ? (
        <p className="flex items-center gap-1.5 px-0.5 text-[12.5px] text-muted">
          <UserIcon className="size-3.5 text-gold" /> New customer — will be saved for next time.
        </p>
      ) : null}
    </div>
  );
}
