import { TAX } from "./config";
import { paiseToWords } from "./numberToWords";

export type ItemLike = {
  name?: string;
  description?: string;
  hsn?: string;
  qty?: unknown;
  rate?: unknown;
};

export type DiscountLike = {
  type?: "percent" | "amount";
  value?: unknown;
};

export type ComputedLine = {
  name: string;
  description: string;
  hsn: string;
  qty: number;
  ratePaise: number;
  amountPaise: number;
};

export type ComputedTotals = {
  lines: ComputedLine[];
  subtotalPaise: number;
  discountPaise: number;
  discountLabel: string;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  totalPaise: number;
  amountInWords: string;
};

function toNumber(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(typeof v === "string" ? v : "");
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function trimNumber(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "");
}

// Math is done in integer paise so GST never drifts by a paisa.
// Discount is taken off before GST, so tax is charged on the discounted (taxable) value.
export function computeTotals(items: ItemLike[], discount?: DiscountLike): ComputedTotals {
  const lines = items.map((item) => {
    const qty = Math.floor(toNumber(item.qty));
    const ratePaise = Math.round(toNumber(item.rate) * 100);
    return {
      name: item.name?.trim() ?? "",
      description: item.description?.trim() ?? "",
      hsn: item.hsn?.trim() ?? "",
      qty,
      ratePaise,
      amountPaise: qty * ratePaise,
    };
  });
  const subtotalPaise = lines.reduce((sum, l) => sum + l.amountPaise, 0);

  const discountValue = toNumber(discount?.value);
  const isPercent = discount?.type !== "amount";
  const rawDiscount = isPercent
    ? Math.round((subtotalPaise * Math.min(discountValue, 100)) / 100)
    : Math.round(discountValue * 100);
  const discountPaise = Math.min(rawDiscount, subtotalPaise);
  const discountLabel = isPercent && discountValue > 0 ? `Discount (${trimNumber(Math.min(discountValue, 100))}%)` : "Discount";

  const taxablePaise = subtotalPaise - discountPaise;
  const cgstPaise = Math.round((taxablePaise * TAX.cgstPercent) / 100);
  const sgstPaise = Math.round((taxablePaise * TAX.sgstPercent) / 100);
  const totalPaise = taxablePaise + cgstPaise + sgstPaise;
  return {
    lines,
    subtotalPaise,
    discountPaise,
    discountLabel,
    taxablePaise,
    cgstPaise,
    sgstPaise,
    totalPaise,
    amountInWords: totalPaise > 0 ? paiseToWords(totalPaise) : "",
  };
}
