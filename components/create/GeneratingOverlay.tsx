"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, SparkleIcon } from "../ui/Icons";
import { useScrollLock } from "../ui/useScrollLock";

export type GenerateStatus = "working" | "done";

const STEPS = ["Checking the details", "Calculating GST", "Designing your invoice", "Creating the PDF"];
// Progress (0–100) at which each step becomes the active one.
const STEP_AT = [0, 22, 48, 74];

// Eases towards ~93% while the server works (we can't know the real progress), then jumps to 100% when done.
function progressFor(elapsedMs: number, status: GenerateStatus) {
  if (status === "done") return 100;
  return 93 * (1 - Math.exp(-elapsedMs / 2200));
}

/**
 * Full-screen "generating" state: blocks the page until the PDF is back.
 * Navy card, gold animated ring and progress bar; motion is skipped for users who prefer reduced motion.
 */
export function GeneratingOverlay({ status, subtitle }: { status: GenerateStatus; subtitle?: string }) {
  const [elapsed, setElapsed] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useScrollLock(true);

  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => setElapsed(performance.now() - start), 120);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    cardRef.current?.focus();
  }, []);

  const progress = progressFor(elapsed, status);
  const done = status === "done";
  const active = done ? STEPS.length : STEP_AT.filter((at) => progress >= at).length - 1;

  return createPortal(
    <div
      className="ai-fade fixed inset-0 z-[90] grid place-items-center bg-[#050d26]/75 p-4 backdrop-blur-md"
      onKeyDown={(event) => {
        if (event.key === "Escape" || event.key === "Tab") event.preventDefault();
      }}
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={!done}
        className="ai-rise relative w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#16316a] to-[#0a1838] px-6 pt-8 pb-6 text-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] outline-none"
      >
        <div aria-hidden className="ai-glow pointer-events-none absolute -top-24 left-1/2 size-64 -translate-x-1/2 rounded-full bg-[#f5b83d]/25 blur-3xl" />

        <div className="relative mx-auto grid size-24 place-items-center">
          <span aria-hidden className={`absolute inset-0 rounded-full ${done ? "ai-ring-done" : "ai-ring"}`} />
          <span aria-hidden className="ai-pulse absolute inset-3 rounded-full bg-[#f5b83d]/20" />
          <span className="relative grid size-14 place-items-center rounded-full bg-[#0a1838] text-[#f5b83d] ring-1 ring-white/10">
            {done ? <CheckIcon className="size-7" /> : <SparkleIcon className="ai-twinkle size-7" />}
          </span>
        </div>

        <h2 id={titleId} className="relative mt-5 text-center text-[19px] font-semibold tracking-[-0.01em]">
          <span className={done ? "text-white" : "ai-shimmer-text"}>{done ? "Invoice ready" : "Generating your invoice"}</span>
        </h2>
        {subtitle ? <p className="relative mt-1 truncate text-center text-[13.5px] text-white/60">{subtitle}</p> : null}

        <ol className="relative mt-6 flex flex-col gap-3" aria-live="polite">
          {STEPS.map((step, i) => {
            const state = i < active ? "done" : i === active ? "active" : "pending";
            return (
              <li key={step} className="flex items-center gap-3 text-[14px]">
                <span
                  aria-hidden
                  className={`grid size-5 shrink-0 place-items-center rounded-full transition-colors ${
                    state === "done" ? "bg-[#f5b83d] text-[#0a1838]" : state === "active" ? "bg-[#f5b83d]/15" : "bg-white/10"
                  }`}
                >
                  {state === "done" ? (
                    <CheckIcon className="size-3" />
                  ) : state === "active" ? (
                    <span className="ai-dot size-2 rounded-full bg-[#f5b83d]" />
                  ) : null}
                </span>
                <span className={state === "pending" ? "text-white/45" : "text-white"}>
                  {step}
                  {state === "active" ? <span className="sr-only"> — in progress</span> : null}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="relative mt-6">
          <div
            role="progressbar"
            aria-label="Invoice generation"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="h-1.5 overflow-hidden rounded-full bg-white/10"
          >
            <div
              className="ai-bar h-full rounded-full transition-[width] duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[12px] text-white/55">
            <span>{done ? "Done" : "Please keep this page open"}</span>
            <span className="tabular-nums">{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
