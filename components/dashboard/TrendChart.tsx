"use client";

import { useEffect, useRef, useState } from "react";
import { formatRupeeCompact, formatRupeeWhole } from "@/lib/format";
import type { MonthPoint } from "@/lib/stats";

const H = 220;
const BASE_PAD = { top: 12, right: 8, bottom: 26, left: 44 };
const GAP = 2;
const RADIUS = 4;

function niceMax(value: number): number {
  if (value <= 0) return 100_000;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * exp >= value / 4) ?? 10;
  return Math.ceil(value / (step * exp)) * step * exp;
}

// Bar anchored to the baseline with only the top corners rounded.
function topRoundedRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

// Drawn at the container's real pixel width so axis text never scales down on phones.
function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, Math.round(entry.contentRect.width))));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

export function TrendChart({ points }: { points: MonthPoint[] }) {
  const { ref, width: W } = useWidth(640);
  const PAD = { ...BASE_PAD, left: W < 420 ? 36 : BASE_PAD.left };
  const [hover, setHover] = useState<number | null>(null);
  const totals = points.map((p) => p.paidPaise + p.unpaidPaise);
  const max = niceMax(Math.max(...totals));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / points.length;
  const barW = Math.min(28, slot * 0.56);
  const y = (paise: number) => PAD.top + plotH - (paise / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const active = hover === null ? null : points[hover];
  const labelEvery = slot < 30 ? 2 : 1;

  return (
    <div ref={ref} className="relative">
      <div className="mb-3 flex items-center gap-4 text-[13px] text-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-chart-paid" /> Paid
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-chart-unpaid" /> Unpaid
        </span>
      </div>

      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block overflow-visible"
        role="img"
        aria-label="Monthly billing for the last 12 months, split by paid and unpaid"
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(t)}
              y2={y(t)}
              stroke="currentColor"
              className={t === 0 ? "text-black/15" : "text-black/[0.06]"}
              strokeWidth={1}
            />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-faint text-[10.5px] tabular-nums">
              {t === 0 ? "0" : formatRupeeCompact(t)}
            </text>
          </g>
        ))}

        {points.map((p, i) => {
          const cx = PAD.left + slot * i + slot / 2;
          const x = cx - barW / 2;
          const paidTop = y(p.paidPaise);
          const total = p.paidPaise + p.unpaidPaise;
          const paidH = PAD.top + plotH - paidTop;
          const unpaidTop = y(total);
          const unpaidH = paidTop - unpaidTop - (p.paidPaise > 0 ? GAP : 0);
          const dimmed = hover !== null && hover !== i;
          return (
            <g key={p.key} opacity={dimmed ? 0.45 : 1} className="transition-opacity">
              {p.paidPaise > 0 ? (
                <path
                  d={p.unpaidPaise > 0 ? `M${x},${paidTop}h${barW}v${paidH}h${-barW}Z` : topRoundedRect(x, paidTop, barW, paidH, RADIUS)}
                  className="fill-chart-paid"
                />
              ) : null}
              {p.unpaidPaise > 0 && unpaidH > 0 ? (
                <path d={topRoundedRect(x, unpaidTop, barW, unpaidH, RADIUS)} className="fill-chart-unpaid" />
              ) : null}
              {hover === i || (points.length - 1 - i) % labelEvery === 0 ? (
                <text
                  x={cx}
                  y={H - 8}
                  textAnchor="middle"
                  className={`text-[10.5px] ${hover === i ? "fill-ink font-semibold" : "fill-faint"}`}
                >
                  {p.label}
                </text>
              ) : null}
              <rect
                x={PAD.left + slot * i}
                y={PAD.top}
                width={slot}
                height={plotH + PAD.bottom}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onClick={() => setHover(i)}
              >
                <title>{`${p.label} ${p.year}: ${formatRupeeWhole(total)}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>

      {active && hover !== null ? (
        <div
          role="status"
          className="pointer-events-none absolute top-8 z-10 w-44 -translate-x-1/2 rounded-xl bg-white/95 p-3 text-[12.5px] ring-1 ring-black/[0.08] backdrop-blur"
          style={{
            left: `clamp(88px, ${((PAD.left + slot * hover + slot / 2) / W) * 100}%, calc(100% - 88px))`,
          }}
        >
          <p className="mb-1.5 font-semibold text-ink">
            {active.label} {active.year}
          </p>
          <p className="flex items-center justify-between gap-2 text-muted">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-[2px] bg-chart-paid" /> Paid
            </span>
            <span className="text-ink tabular-nums">{formatRupeeWhole(active.paidPaise)}</span>
          </p>
          <p className="flex items-center justify-between gap-2 text-muted">
            <span className="flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-[2px] bg-chart-unpaid" /> Unpaid
            </span>
            <span className="text-ink tabular-nums">{formatRupeeWhole(active.unpaidPaise)}</span>
          </p>
          <p className="mt-1.5 flex justify-between border-t border-black/[0.06] pt-1.5 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatRupeeWhole(active.paidPaise + active.unpaidPaise)}</span>
          </p>
        </div>
      ) : null}

      <table className="sr-only">
        <caption>Monthly billing</caption>
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col">Paid</th>
            <th scope="col">Unpaid</th>
          </tr>
        </thead>
        <tbody>
          {points.map((p) => (
            <tr key={p.key}>
              <th scope="row">{`${p.label} ${p.year}`}</th>
              <td>{formatRupeeWhole(p.paidPaise)}</td>
              <td>{formatRupeeWhole(p.unpaidPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
