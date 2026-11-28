"use client";

import { Controller, useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { TAX } from "@/lib/config";
import type { ComputedTotals } from "@/lib/computeTotals";
import { formatRupee } from "@/lib/format";
// PHASE2: import type { CustomerRecord } from "@/lib/records";
import type { DiscountType, InvoiceFormValues, InvoiceInput } from "@/lib/schema";
import { Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";
import { controlClass, FieldLabel, FieldMessage, InputField, TextAreaField } from "../ui/Field";
import { PlusIcon, TrashIcon } from "../ui/Icons";
import { Section } from "../ui/Section";
import { SegmentedControl } from "../ui/SegmentedControl";
// PHASE2: import { CustomerField } from "./CustomerField";

export const EMPTY_ITEM = { name: "", description: "", hsn: "", qty: "", rate: "" };

type InvoiceFormProps = {
  form: UseFormReturn<InvoiceFormValues, unknown, InvoiceInput>;
  totals: ComputedTotals;
  // PHASE2: customers: CustomerRecord[];
};

// PHASE2: export function InvoiceForm({ form, totals, customers }: InvoiceFormProps) {
export function InvoiceForm({ form, totals }: InvoiceFormProps) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  return (
    <div className="flex flex-col gap-4 sm:gap-5">


      <Section title="Invoice" description="The number is suggested for you — change it if you need to." className="relative z-20">
        <div className="grid grid-cols-1 gap-3 min-[390px]:grid-cols-2 sm:gap-4">
          <InputField
            label="Invoice no."
            id="invoiceNo"
            required
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            placeholder="KG/2026-27/001"
            className="font-medium text-navy"
            error={errors.invoiceNo?.message}
            {...register("invoiceNo")}
          />
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <DatePicker
                id="date"
                label="Date"
                required
                max="today"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
                error={errors.date?.message}
              />
            )}
          />
        </div>
      </Section>

      <Section
        title="Bill to"
        description="Customer details as they should appear on the invoice."
        className="relative z-10"
      >
        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          {/* PHASE2: <CustomerField form={form} customers={customers} /> — pick a saved customer or add a new one */}
          <InputField
            label="Customer"
            id="billTo.name"
            required
            placeholder="Customer or company name"
            autoComplete="organization"
            error={errors.billTo?.name?.message}
            {...register("billTo.name")}
          />
          <TextAreaField
            label="Address"
            id="billTo.address"
            required
            rows={3}
            placeholder={"Street, area\nCity - PIN"}
            hint="Each line prints as a separate line."
            error={errors.billTo?.address?.message}
            {...register("billTo.address")}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <InputField
              label="GSTIN"
              id="billTo.gstin"
              optional
              placeholder="33ABCDE1234F1Z5"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={15}
              className="uppercase placeholder:normal-case"
              error={errors.billTo?.gstin?.message}
              {...register("billTo.gstin")}
            />
            <InputField
              label="Place of supply"
              id="billTo.placeOfSupply"
              required
              error={errors.billTo?.placeOfSupply?.message}
              {...register("billTo.placeOfSupply")}
            />
          </div>
        </div>
      </Section>

      <Section
        title="Items"
        description={`${fields.length} ${fields.length === 1 ? "item" : "items"}`}
        action={
          <Button variant="ghost" icon={<PlusIcon />} onClick={() => append({ ...EMPTY_ITEM })} className="-mr-2 -mt-1">
            Add
          </Button>
        }
      >
        <ul className="flex flex-col gap-3">
          {fields.map((field, index) => {
            const itemErrors = errors.items?.[index];
            const amount = totals.lines[index]?.amountPaise ?? 0;
            return (
              <li key={field.id} className="rounded-2xl bg-white/70 p-4 ring-1 ring-black/[0.05]">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-muted">Item {index + 1}</span>
                  {fields.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={`Remove item ${index + 1}`}
                      className="-my-2 -mr-3 grid size-11 place-items-center rounded-full text-faint transition-colors hover:bg-danger/[0.08] hover:text-danger sm:-my-0 sm:-mr-1.5 sm:size-8"
                    >
                      <TrashIcon />
                    </button>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <InputField
                    label="Item name"
                    id={`items.${index}.name`}
                    required
                    placeholder="Plain T-Shirt"
                    wrapperClassName="col-span-2"
                    error={itemErrors?.name?.message}
                    {...register(`items.${index}.name`)}
                  />
                  <InputField
                    label="Description"
                    id={`items.${index}.description`}
                    optional
                    placeholder="Fabric: Dotnet"
                    wrapperClassName="col-span-2"
                    {...register(`items.${index}.description`)}
                  />
                  <InputField
                    label="HSN"
                    id={`items.${index}.hsn`}
                    required
                    placeholder="6109"
                    inputMode="numeric"
                    maxLength={8}
                    error={itemErrors?.hsn?.message}
                    {...register(`items.${index}.hsn`)}
                  />
                  <InputField
                    label="Qty"
                    id={`items.${index}.qty`}
                    required
                    placeholder="0"
                    inputMode="numeric"
                    error={itemErrors?.qty?.message}
                    {...register(`items.${index}.qty`)}
                  />
                  <InputField
                    label="Rate (₹)"
                    id={`items.${index}.rate`}
                    required
                    placeholder="0.00"
                    inputMode="decimal"
                    wrapperClassName="col-span-2 sm:col-span-1"
                    error={itemErrors?.rate?.message}
                    {...register(`items.${index}.rate`)}
                  />
                  <div className="col-span-2 flex min-w-0 items-center justify-between gap-3 border-t border-black/[0.06] pt-3 sm:col-span-1 sm:flex-col sm:items-stretch sm:justify-start sm:gap-1.5 sm:border-0 sm:pt-0">
                    <span className="px-0.5 text-[13px] font-medium text-muted">Amount</span>
                    <span className="flex items-center justify-end px-0.5 text-[16px] font-semibold whitespace-nowrap tabular-nums text-ink sm:h-11 sm:text-[15px]">
                      {formatRupee(amount)}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {errors.items?.root?.message || errors.items?.message ? (
          <p className="mt-3 text-[12.5px] text-danger">{errors.items?.root?.message ?? errors.items?.message}</p>
        ) : null}
        <button
          type="button"
          onClick={() => append({ ...EMPTY_ITEM })}
          className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-black/[0.12] text-sm font-medium text-navy transition-colors hover:bg-navy/[0.04]"
        >
          <PlusIcon /> Add another item
        </button>
      </Section>

      <Section title="Summary" description="Discount is applied before GST.">
        <DiscountField form={form} />
        <dl className="mt-5 flex flex-col gap-2 border-t border-black/[0.06] pt-4 text-[15px]">
          <Row label="Subtotal" value={formatRupee(totals.subtotalPaise)} />
          {totals.discountPaise > 0 ? (
            <>
              <Row label={totals.discountLabel} value={`− ${formatRupee(totals.discountPaise)}`} accent />
              <Row label="Taxable value" value={formatRupee(totals.taxablePaise)} />
            </>
          ) : null}
          <Row label={`CGST (${TAX.cgstPercent}%)`} value={formatRupee(totals.cgstPaise)} />
          <Row label={`SGST (${TAX.sgstPercent}%)`} value={formatRupee(totals.sgstPaise)} />
          <div className="mt-2 flex items-baseline justify-between border-t border-black/[0.06] pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="text-xl font-semibold tracking-[-0.02em] text-navy tabular-nums">
              {formatRupee(totals.totalPaise)}
            </dd>
          </div>
          {totals.amountInWords ? <p className="text-[13px] text-muted">{totals.amountInWords}</p> : null}
        </dl>
      </Section>
    </div>
  );
}

function DiscountField({ form }: { form: InvoiceFormProps["form"] }) {
  const {
    register,
    control,
    setValue,
    trigger,
    formState: { errors, isSubmitted },
  } = form;
  const type = (useWatch({ control, name: "discount.type" }) ?? "percent") as DiscountType;
  const error = errors.discount?.value?.message;
  const isPercent = type === "percent";

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor="discount.value" optional>
        Discount
      </FieldLabel>
      <div className="flex gap-2">
        <SegmentedControl
          kind="radio"
          size="sm"
          label="Discount type"
          className="w-[108px] shrink-0"
          value={type}
          onChange={(next) => {
            setValue("discount.type", next, { shouldDirty: true });
            if (isSubmitted) trigger("discount.value");
          }}
          options={[
            { value: "percent", label: "%", ariaLabel: "Percentage" },
            { value: "amount", label: "₹", ariaLabel: "Fixed amount" },
          ]}
        />
        <div className="relative min-w-0 flex-1">
          {isPercent ? null : (
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-muted">
              ₹
            </span>
          )}
          <input
            id="discount.value"
            inputMode="decimal"
            placeholder={isPercent ? "0" : "0.00"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "discount.value-error" : undefined}
            className={`${controlClass} h-11 tabular-nums ${isPercent ? "pr-9" : "pl-8"}`}
            {...register("discount.value")}
          />
          {isPercent ? (
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[15px] text-muted">
              %
            </span>
          ) : null}
        </div>
      </div>
      <FieldMessage
        id="discount.value"
        error={error}
        hint={isPercent ? "Percentage of the subtotal." : "Flat amount off the subtotal."}
      />
    </div>
  );
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={`tabular-nums ${accent ? "text-success" : ""}`}>{value}</dd>
    </div>
  );
}
