import type { InvoiceStatus } from "@/lib/records";

export function StatusPill({ status, className = "" }: { status: InvoiceStatus; className?: string }) {
  const paid = status === "paid";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[12px] font-medium whitespace-nowrap ${
        paid ? "bg-success/[0.1] text-success" : "bg-gold/[0.14] text-[#9a6a0c]"
      } ${className}`}
    >
      <span aria-hidden className={`size-1.5 rounded-full ${paid ? "bg-success" : "bg-gold"}`} />
      {paid ? "Paid" : "Unpaid"}
    </span>
  );
}
