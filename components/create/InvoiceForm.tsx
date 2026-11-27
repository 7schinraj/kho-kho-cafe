"use client";

import { Controller, useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { TAX } from "@/lib/config";
import type { ComputedTotals } from "@/lib/computeTotals";
import { formatRupee } from "@/lib/format";
import type { CustomerRecord } from "@/lib/records";
import type { DiscountType, InvoiceFormValues, InvoiceInput } from "@/lib/schema";
import { Button } from "../ui/Button";
import { DatePicker } from "../ui/DatePicker";
import { controlClass, FieldLabel, FieldMessage, InputField, TextAreaField } from "../ui/Field";
import { PlusIcon, TrashIcon } from "../ui/Icons";
import { Section } from "../ui/Section";
import { SegmentedControl } from "../ui/SegmentedControl";
import { CustomerField } from "./CustomerField";

export const EMPTY_ITEM = { name: "", description: "", hsn: "", qty: "", rate: "" };

type InvoiceFormProps = {
  form: UseFormReturn<InvoiceFormValues, unknown, InvoiceInput>;
  totals: ComputedTotals;
  invoiceNo: string;
  customers: CustomerRecord[];
};

export function InvoiceForm({ form, totals, invoiceNo, customers }: InvoiceFormProps) {
  const {
    register,
    control,
    formState: { errors },
  } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <p className="px-1 text-[13px] text-muted">
        Fields marked <span className="text-danger">*</span> are required.
      </p>

      <Section title="Invoice" description="Number is assigned when you generate the PDF." className="relative z-20">
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4">
          <InputField
            label="Invoice no."
            id="invoiceNo"
            value={invoiceNo || "…"}
            readOnly
            tabIndex={-1}
            className="cursor-default bg-transparent font-medium text-navy ring-1 ring-black/[0.06] focus:bg-transparent focus:ring-black/[0.06]"
          />
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <DatePicker
                id="date"
                label="Date"
                required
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
        description="Pick a saved customer or add a new one."
        className="relative z-10"
      >
        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          <CustomerField form={form} customers={customers} />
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
                      className="-mr-1.5 grid size-8 place-items-center rounded-full text-faint transition-colors hover:bg-danger/[0.08] hover:text-danger"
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
                    error={itemErrors?.rate?.message}
                    {...register(`items.${index}.rate`)}
                  />
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <span className="px-0.5 text-[13px] font-medium text-muted">Amount</span>
                    <span className="flex h-11 items-center justify-end truncate px-0.5 text-[15px] font-semibold tabular-nums text-ink">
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
