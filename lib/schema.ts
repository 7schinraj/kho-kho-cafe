import { z } from "zod";
import { computeTotals } from "./computeTotals";
import { todayIso } from "./format";

const GSTIN_PATTERN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const positiveNumber = (label: string) =>
  z.coerce
    .number({ error: `${label} must be a number` })
    .refine((n) => Number.isFinite(n) && n > 0, `${label} must be greater than 0`);

export const DISCOUNT_TYPES = ["percent", "amount"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const itemSchema = z.object({
  name: z.string().trim().min(1, "Item name is required"),
  description: z.string().trim().optional().default(""),
  hsn: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/, "HSN must be 4–8 digits"),
  qty: positiveNumber("Qty").refine((n) => Number.isInteger(n), "Qty must be a whole number"),
  rate: positiveNumber("Rate"),
});

const discountSchema = z.object({
  type: z.enum(DISCOUNT_TYPES).default("percent"),
  value: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? 0 : v),
    z.coerce
      .number({ error: "Discount must be a number" })
      .refine((n) => Number.isFinite(n) && n >= 0, "Discount can't be negative"),
  ),
});

export const invoiceSchema = z
  .object({
    invoiceNo: z
      .string({ error: "Invoice number is required" })
      .trim()
      .min(1, "Invoice number is required")
      .max(32, "Invoice number is too long")
      .regex(/^[A-Za-z0-9][A-Za-z0-9/._-]*$/, "Use letters, numbers and / . _ - only"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date")
      .refine((d) => d <= todayIso(), "Invoice date can't be in the future"),
    billTo: z.object({
      name: z.string().trim().min(1, "Customer name is required"),
      address: z.string().trim().min(1, "Address is required"),
      gstin: z
        .string()
        .trim()
        .toUpperCase()
        .refine((v) => v === "" || GSTIN_PATTERN.test(v), "Enter a valid 15-character GSTIN")
        .optional()
        .default(""),
      placeOfSupply: z.string().trim().min(1, "Place of supply is required"),
    }),
    items: z.array(itemSchema).min(1, "Add at least one item"),
    discount: discountSchema.default({ type: "percent", value: 0 }),
  })
  .superRefine((data, ctx) => {
    const { type, value } = data.discount;
    if (type === "percent" && value > 100) {
      ctx.addIssue({ code: "custom", path: ["discount", "value"], message: "Discount can't be more than 100%" });
    }
    if (type === "amount") {
      const { subtotalPaise } = computeTotals(data.items);
      if (Math.round(value * 100) > subtotalPaise) {
        ctx.addIssue({ code: "custom", path: ["discount", "value"], message: "Discount can't be more than the subtotal" });
      }
    }
  });

export type InvoiceFormValues = z.input<typeof invoiceSchema>;
export type InvoiceInput = z.output<typeof invoiceSchema>;
export type InvoiceItemInput = z.output<typeof itemSchema>;
