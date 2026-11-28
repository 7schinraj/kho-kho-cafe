"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { createPortal } from "react-dom";
import { controlClass, FieldLabel, FieldMessage } from "./Field";
import { CalendarIcon, ChevronIcon } from "./Icons";
import { useMediaQuery } from "./useMediaQuery";
import { useScrollLock } from "./useScrollLock";

type Ymd = { y: number; m: number; d: number };

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parseIso(value: string | undefined): Ymd | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
}

function toIso({ y, m, d }: Ymd): string {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function fromDate(date: Date): Ymd {
  return { y: date.getFullYear(), m: date.getMonth(), d: date.getDate() };
}

function today(): Ymd {
  return fromDate(new Date());
}

function addDays(day: Ymd, n: number): Ymd {
  return fromDate(new Date(day.y, day.m, day.d + n));
}

function addMonths(day: Ymd, n: number): Ymd {
  const lastDay = new Date(day.y, day.m + n + 1, 0).getDate();
  return fromDate(new Date(day.y, day.m + n, Math.min(day.d, lastDay)));
}

function sameDay(a: Ymd | null, b: Ymd | null): boolean {
  return !!a && !!b && a.y === b.y && a.m === b.m && a.d === b.d;
}

function formatShort(day: Ymd): string {
  return `${day.d} ${MONTHS[day.m].slice(0, 3)} ${day.y}`;
}

function formatLong(day: Ymd): string {
  const date = new Date(day.y, day.m, day.d);
  return `${WEEKDAYS[date.getDay()]}, ${day.d} ${MONTHS[day.m].slice(0, 3)} ${day.y}`;
}

type DatePickerProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  required?: boolean;
  error?: string;
  ref?: Ref<HTMLButtonElement>;
  align?: "left" | "right";
  /** Latest selectable day (YYYY-MM-DD); later days are shown but can't be picked. */
  max?: string | "today";
};

// Never shown: openPicker() sets the real month before the calendar renders. Keeps the clock out of render.
const PLACEHOLDER: Ymd = { y: 2000, m: 0, d: 1 };

export function DatePicker({ id, label, value, onChange, onBlur, required, error, ref, align = "right", max }: DatePickerProps) {
  const selected = parseIso(value);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<Ymd>(() => selected ?? PLACEHOLDER);
  // Phones get a bottom sheet; it's portalled because the glass sections' backdrop-filter breaks `position: fixed`.
  const asSheet = useMediaQuery("(max-width: 639px)");
  useScrollLock(open && asSheet);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const daysRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const dialogId = useId();

  const setTriggerRef = (el: HTMLButtonElement | null) => {
    triggerRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

  const openPicker = () => {
    setCursor(selected ?? today());
    setOpen(true);
  };

  const close = (restoreFocus = true) => {
    setOpen(false);
    onBlur?.();
    if (restoreFocus) triggerRef.current?.focus();
  };

  // "today" is resolved only while the calendar is open (a client-side interaction), never during prerender.
  const maxIso = open ? (max === "today" ? toIso(today()) : max) : undefined;
  const isBlocked = (day: Ymd) => !!maxIso && toIso(day) > maxIso;

  const choose = (day: Ymd) => {
    if (isBlocked(day)) return;
    onChange(toIso(day));
    close();
  };

  useEffect(() => {
    if (!open) return;
    daysRef.current?.querySelector<HTMLButtonElement>('[data-cursor="true"]')?.focus({ preventScroll: true });
  }, [open, cursor]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
      onBlur?.();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, onBlur]);

  const onDaysKeyDown = (event: KeyboardEvent) => {
    const moves: Record<string, () => Ymd> = {
      ArrowLeft: () => addDays(cursor, -1),
      ArrowRight: () => addDays(cursor, 1),
      ArrowUp: () => addDays(cursor, -7),
      ArrowDown: () => addDays(cursor, 7),
      PageUp: () => addMonths(cursor, -1),
      PageDown: () => addMonths(cursor, 1),
      Home: () => ({ ...cursor, d: 1 }),
      End: () => ({ ...cursor, d: new Date(cursor.y, cursor.m + 1, 0).getDate() }),
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setCursor(move());
    }
  };

  const firstWeekday = new Date(cursor.y, cursor.m, 1).getDay();
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const now = open ? today() : PLACEHOLDER;

  const panel = (
    <>
      {asSheet ? (
        <div
          aria-hidden
          data-layer
          onClick={() => close(false)}
          className="fixed inset-0 z-[60] bg-black/25 backdrop-blur-[2px]"
        />
      ) : null}
      <div
        ref={panelRef}
        id={dialogId}
        role="dialog"
        data-layer
        aria-labelledby={labelId}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
        className={
          asSheet
            ? "fixed inset-x-0 bottom-0 z-[70] rounded-t-[28px] bg-white/95 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)] backdrop-blur-2xl"
            : `glass absolute ${align === "left" ? "left-0" : "right-0"} top-[calc(100%+8px)] z-50 w-[328px] rounded-[22px] p-4 shadow-[0_12px_40px_-12px_rgba(19,40,77,0.18)]`
        }
        style={asSheet ? undefined : { backgroundColor: "rgb(255 255 255 / 0.92)" }}
      >
        {asSheet ? <div aria-hidden className="mx-auto mb-4 h-1 w-9 rounded-full bg-black/15" /> : null}

        <div className="mb-3 flex items-center justify-between">
          <p className="pl-1 text-[16px] font-semibold tracking-[-0.01em]" aria-live="polite">
            {MONTHS[cursor.m]} <span className="text-gold">{cursor.y}</span>
          </p>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursor(addMonths(cursor, -1))}
              className="grid size-9 place-items-center rounded-full text-navy transition-colors hover:bg-navy/[0.06]"
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              disabled={!!maxIso && toIso(cursor).slice(0, 7) >= maxIso.slice(0, 7)}
              onClick={() => setCursor(addMonths(cursor, 1))}
              className="grid size-9 place-items-center rounded-full text-navy transition-colors hover:bg-navy/[0.06] disabled:text-faint disabled:hover:bg-transparent"
            >
              <ChevronIcon direction="right" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 pb-1" aria-hidden>
          {WEEKDAYS.map((day) => (
            <span key={day} className="text-center text-[11px] font-medium uppercase tracking-wide text-faint">
              {day.slice(0, 1)}
            </span>
          ))}
        </div>

        <div
          ref={daysRef}
          role="group"
          aria-label={`${MONTHS[cursor.m]} ${cursor.y}`}
          onKeyDown={onDaysKeyDown}
          className="grid grid-cols-7 gap-y-1"
        >
          {Array.from({ length: firstWeekday }, (_, i) => (
            <span key={`blank-${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = { y: cursor.y, m: cursor.m, d: i + 1 };
            const isSelected = sameDay(day, selected);
            const isToday = sameDay(day, now);
            const isCursor = day.d === cursor.d;
            const blocked = isBlocked(day);
            return (
              <button
                key={day.d}
                type="button"
                tabIndex={isCursor ? 0 : -1}
                data-cursor={isCursor}
                aria-pressed={isSelected}
                aria-disabled={blocked || undefined}
                aria-current={isToday ? "date" : undefined}
                aria-label={blocked ? `${formatLong(day)}, not available` : formatLong(day)}
                onClick={() => choose(day)}
                className={`mx-auto grid place-items-center rounded-full tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-gold/70 ${
                  asSheet ? "size-11 text-[16px]" : "size-9 text-[14px]"
                } ${
                  blocked
                    ? "cursor-not-allowed text-black/20"
                    : isSelected
                      ? "bg-navy font-semibold text-white"
                      : isToday
                        ? "font-semibold text-gold hover:bg-gold/10"
                        : "text-ink hover:bg-black/[0.05]"
                }`}
              >
                {day.d}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-black/[0.06] pt-3">
          <button
            type="button"
            onClick={() => choose(now)}
            className="h-9 rounded-full px-3 text-[14px] font-medium text-navy transition-colors hover:bg-navy/[0.06]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => close()}
            className="h-9 rounded-full px-3 text-[14px] font-medium text-muted transition-colors hover:bg-black/[0.05]"
          >
            Cancel
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div ref={rootRef} className="relative flex min-w-0 flex-col gap-1.5">
      <FieldLabel id={labelId} htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <button
        ref={setTriggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => (open ? close() : openPicker())}
        className={`${controlClass} flex h-11 items-center justify-between gap-2 text-left ${
          open ? "bg-white ring-2 ring-gold/60" : error ? "bg-danger/[0.04] ring-1 ring-danger/40" : ""
        }`}
      >
        <span className={`truncate ${selected ? "" : "text-faint"}`}>{selected ? formatShort(selected) : "Select date"}</span>
        <CalendarIcon className="size-[18px] shrink-0 text-muted" />
      </button>
      <FieldMessage id={id} error={error} />

      {open ? (asSheet ? createPortal(panel, document.body) : panel) : null}
    </div>
  );
}
