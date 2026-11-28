const inr = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPaise(paise: number): string {
  return inr.format(paise / 100);
}

export function formatRupee(paise: number): string {
  return `₹ ${formatPaise(paise)}`;
}

const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function formatRupeeWhole(paise: number): string {
  return `₹${whole.format(Math.round(paise / 100))}`;
}

// Indian short form for tight spaces: ₹950, ₹12.5K, ₹1.2L, ₹3.4Cr.
export function formatRupeeCompact(paise: number): string {
  const rupees = paise / 100;
  const trim = (n: number) => (n >= 100 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, ""));
  if (rupees >= 1_00_00_000) return `₹${trim(rupees / 1_00_00_000)}Cr`;
  if (rupees >= 1_00_000) return `₹${trim(rupees / 1_00_000)}L`;
  if (rupees >= 1000) return `₹${trim(rupees / 1000)}K`;
  return `₹${Math.round(rupees)}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatInvoiceDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function invoiceFileName(invoiceNo: string): string {
  return `KHO-GO_Invoice_${invoiceNo.replace(/[^A-Za-z0-9._-]+/g, "-")}.pdf`;
}
