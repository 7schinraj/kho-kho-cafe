"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BANK, COMPANY, FOOTER, TAX } from "@/lib/config";
import { formatInvoiceDate, formatRupee } from "@/lib/format";
import { addressLines, type InvoiceView } from "@/lib/invoiceView";

// Laid out in PDF points (A4 = 595 × 842) and scaled to fit, so it matches the PDF 1:1.
const SHEET_W = 595;
const SHEET_H = 842;

function useFitScale(padding: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width - padding * 2;
      if (width > 0) setScale(Math.min(width / SHEET_W, 1.6));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [padding]);
  return { ref, scale };
}

function useContentHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(SHEET_H);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setHeight(Math.max(SHEET_H, el.offsetHeight)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, height };
}

function Label({ children }: { children: ReactNode }) {
  return <p className="mb-[6px] text-[7.5px] font-bold tracking-[0.4px] text-gold">{children}</p>;
}

function KV({ label, value, className = "mt-[8px]" }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex items-end text-[8.5px] ${className}`}>
      <span className="mr-[6px] text-muted">{label}</span>
      {value ? (
        <span className="text-[9.5px] font-bold text-navy">{value}</span>
      ) : (
        <span className="mb-[2px] inline-block w-[66px] border-b-[0.75px] border-muted" />
      )}
    </div>
  );
}

function SummaryRow({ label, value, discount = false }: { label: string; value: string; discount?: boolean }) {
  return (
    <div className="flex justify-between py-[4px] pl-[8px]">
      <span className="text-muted">{label}</span>
      <span className={discount ? "text-success" : undefined}>{value}</span>
    </div>
  );
}

function Placeholder({ children }: { children: ReactNode }) {
  return <span className="text-faint">{children}</span>;
}

// Hidden until it loads: public/upi-qr.png is kept out of git and may be missing on a fresh clone.
function UpiQr() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={loaded ? "flex flex-col items-center" : "hidden"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/upi-qr.png"
        alt="UPI QR code"
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        className="size-[92px]"
      />
      <p className="mt-[4px] text-[7px] text-muted">Scan to pay via UPI</p>
    </div>
  );
}

// The <img> stays hidden until it actually loads, so a missing logo.png never shows a broken image.
function Logo() {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt={COMPANY.name}
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoaded(true);
        }}
        onLoad={() => setLoaded(true)}
        className={loaded ? "h-[94px] w-[108px] object-contain" : "hidden"}
      />
      {loaded ? null : (
        <div className="pt-[14px]">
          <p className="text-[24px] leading-[1.1] font-bold tracking-[-0.4px] text-navy">KHO-GO</p>
          <p className="mt-[2px] text-[8px] leading-[1.2] font-bold tracking-[1.6px] text-gold">SPORTS WEAR</p>
        </div>
      )}
    </>
  );
}

export function InvoicePreview({
  view,
  framePadding = 24,
  actualSize = false,
}: {
  view: InvoiceView;
  framePadding?: number;
  /** Render at 1:1 (595px wide) so the parent can scroll sideways, instead of shrinking to fit. */
  actualSize?: boolean;
}) {
  const { ref: frameRef, scale } = useFitScale(framePadding);
  const { ref: sheetRef, height } = useContentHeight();
  const { totals, billTo } = view;
  const lines = totals.lines.filter((l) => l.name || l.hsn || l.qty || l.ratePaise);

  return (
    <div ref={frameRef} className="w-full" style={{ padding: framePadding, minWidth: actualSize ? SHEET_W + framePadding * 2 : undefined }}>
      <div className="mx-auto" style={{ width: SHEET_W * scale, height: height * scale }}>
        <div
          ref={sheetRef}
          className="origin-top-left rounded-[3px] bg-white text-[9.5px] leading-[1.45] text-ink ring-1 ring-black/[0.06]"
          style={{ width: SHEET_W, minHeight: SHEET_H, transform: `scale(${scale})`, padding: "44px 58px 48px" }}
        >
          <div className="flex items-start justify-between">
            <Logo />
            <div className="flex flex-col items-end pt-[10px]">
              <p className="text-[26px] leading-[1.1] font-bold tracking-[0.2px] text-navy">INVOICE</p>
              <p className="mt-[10px] text-[9px] leading-[1.3]">
                <span className="mr-[5px] text-muted">No.</span>
                <span className="font-bold text-navy">{view.invoiceNo || "—"}</span>
              </p>
              <p className="mt-[4px] text-[9px] leading-[1.3]">
                <span className="mr-[5px] text-muted">Date</span>
                <span className="font-bold text-navy">{formatInvoiceDate(view.date) || "—"}</span>
              </p>
            </div>
          </div>

          <div className="mt-[14px] mb-[14px] h-px bg-gold" />

          <div className="flex">
            <div className="w-1/2 pr-[16px]">
              <Label>FROM</Label>
              <p className="mb-[4px] text-[12px] font-bold text-navy">{COMPANY.name}</p>
              {COMPANY.addressLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
              <KV label="GSTIN" value={COMPANY.gstin} />
            </div>
            <div className="w-1/2 pr-[16px]">
              <Label>BILL TO</Label>
              <p className="mb-[4px] text-[12px] font-bold text-navy">
                {billTo.name || <Placeholder>Customer name</Placeholder>}
              </p>
              {billTo.address ? (
                addressLines(billTo.address).map((line, i) => <p key={i}>{line}</p>)
              ) : (
                <p>
                  <Placeholder>Customer address</Placeholder>
                </p>
              )}
              <KV label="GSTIN" value={billTo.gstin.toUpperCase()} />
              <KV label="Place of Supply" value={billTo.placeOfSupply} className="mt-[4px]" />
            </div>
          </div>

          <div className="mt-[22px]">
            <div className="flex border-b-[1.25px] border-navy pb-[7px] text-[7.5px] font-bold tracking-[0.3px] text-navy">
              <span className="w-[44%] pr-[8px]">ITEM</span>
              <span className="w-[12%] text-center">HSN</span>
              <span className="w-[10%] text-center">QTY</span>
              <span className="w-[16%] text-right">RATE</span>
              <span className="w-[18%] text-right">AMOUNT</span>
            </div>
            {lines.length === 0 ? (
              <div className="border-b-[0.6px] border-hairline py-[9px] text-faint">Add an item to see it here</div>
            ) : (
              lines.map((line, i) => (
                <div key={i} className="flex items-start border-b-[0.6px] border-hairline py-[9px]">
                  <div className="w-[44%] pr-[8px]">
                    <p className="text-[10px] font-semibold">{line.name || <Placeholder>Item name</Placeholder>}</p>
                    {line.description ? <p className="mt-px text-[8px] text-muted">{line.description}</p> : null}
                  </div>
                  <span className="w-[12%] text-center">{line.hsn}</span>
                  <span className="w-[10%] text-center">{line.qty || ""}</span>
                  <span className="w-[16%] text-right">{formatRupee(line.ratePaise)}</span>
                  <span className="w-[18%] text-right">{formatRupee(line.amountPaise)}</span>
                </div>
              ))
            )}
          </div>

          <div className="mt-[12px] flex">
            <div className="w-1/2 pr-[24px]">
              <Label>AMOUNT IN WORDS</Label>
              <p className="leading-[1.55]">{totals.amountInWords || <Placeholder>—</Placeholder>}</p>
            </div>
            <div className="w-1/2">
              <SummaryRow label="Subtotal" value={formatRupee(totals.subtotalPaise)} />
              {totals.discountPaise > 0 ? (
                <>
                  <SummaryRow label={totals.discountLabel} value={`− ${formatRupee(totals.discountPaise)}`} discount />
                  <SummaryRow label="Taxable value" value={formatRupee(totals.taxablePaise)} />
                </>
              ) : null}
              <SummaryRow label={`CGST (${TAX.cgstPercent}%)`} value={formatRupee(totals.cgstPaise)} />
              <SummaryRow label={`SGST (${TAX.sgstPercent}%)`} value={formatRupee(totals.sgstPaise)} />
              <div className="mt-[6px] flex items-center justify-between bg-navy px-[10px] py-[9px]">
                <span className="text-[10px] font-bold text-white">Total</span>
                <span className="text-[13px] font-bold text-gold-soft">{formatRupee(totals.totalPaise)}</span>
              </div>
            </div>
          </div>

          <div className="mt-[24px] mb-[14px] h-[0.6px] bg-hairline" />

          <div className="flex justify-between">
            <div>
              <Label>PAYMENT DETAILS</Label>
              {[
                ["Account name", BANK.accountName],
                ["Bank", BANK.bankName],
                ["Account no.", BANK.accountNo],
                ["IFSC", BANK.ifsc],
                ["UPI ID", BANK.upiId],
              ].map(([label, value]) => (
                <KV key={label} label={label} value={value} className="mb-[5px]" />
              ))}
            </div>
            <UpiQr />
          </div>

          <div className="mt-[26px] flex justify-between">
            <div>
              <p className="mb-[4px] text-[10.5px] font-bold text-navy">{FOOTER.thanks}</p>
              <p className="w-[250px] text-[7px] leading-[1.5] text-muted">{FOOTER.terms}</p>
            </div>
            <div className="flex flex-col items-end">
              <p className="text-[9px] font-bold text-navy">For {COMPANY.name}</p>
              <p className="mt-[30px] text-[8px] text-muted">Authorised Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
