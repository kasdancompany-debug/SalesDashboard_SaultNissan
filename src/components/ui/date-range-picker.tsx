"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker, type DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

type DateRangePickerProps = {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  className?: string;
};

function toDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const parsed = new Date(year, month, day);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toIso(date: Date | undefined) {
  if (!date) return "";
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function monthLabel(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function formatDisplayDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function DateRangePicker({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState<"start" | "end">("start");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });
  const [visibleMonthLeft, setVisibleMonthLeft] = useState<Date>(
    toDate(startDate) ?? new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const selectedRange = useMemo<DateRange | undefined>(() => {
    const from = toDate(startDate);
    const to = toDate(endDate);
    if (!from && !to) return undefined;
    if (from && to) return { from, to };
    if (from) return { from, to: from };
    if (to) return { from: to, to };
    return undefined;
  }, [startDate, endDate]);

  const [draftRange, setDraftRange] = useState<DateRange | undefined>(() => selectedRange);

  useEffect(() => {
    if (!open) return;
    const nextStart = toDate(startDate);
    const nextEnd = toDate(endDate);
    if (!nextStart && !nextEnd) {
      setDraftRange(undefined);
    } else if (nextStart && nextEnd) {
      setDraftRange({ from: nextStart, to: nextEnd });
    } else if (nextStart) {
      setDraftRange({ from: nextStart, to: nextStart });
    } else if (nextEnd) {
      setDraftRange({ from: nextEnd, to: nextEnd });
    }
    if (nextStart) {
      setVisibleMonthLeft(new Date(nextStart.getFullYear(), nextStart.getMonth(), 1));
    } else if (nextEnd) {
      setVisibleMonthLeft(new Date(nextEnd.getFullYear(), nextEnd.getMonth(), 1));
    }
  }, [open, startDate, endDate]);
  const activeRange = open ? draftRange : selectedRange;

  const displayStart = activeRange?.from ? formatDisplayDate(activeRange.from) : startDate;
  const displayEnd = activeRange?.to ? formatDisplayDate(activeRange.to) : endDate;

  const updatePosition = useMemo(
    () => () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const targetWidth = Math.max(640, rect.width);
      const maxLeft = Math.max(12, window.innerWidth - targetWidth - 12);
      setPosition({
        top: rect.bottom + 8,
        left: Math.min(rect.left, maxLeft),
        width: targetWidth,
      });
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onViewportChange = () => updatePosition();
    window.addEventListener("scroll", onViewportChange, true);
    window.addEventListener("resize", onViewportChange);
    return () => {
      window.removeEventListener("scroll", onViewportChange, true);
      window.removeEventListener("resize", onViewportChange);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideWrapper = wrapperRef.current?.contains(target);
      const insidePopover = popoverRef.current?.contains(target);
      if (!insideWrapper && !insidePopover) {
        setOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      triggerButtonRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    popoverRef.current?.focus();
  }, [open]);

  function openPicker(field: "start" | "end" = "start") {
    setActiveField(field);
    setOpen(true);
  }

  function clearSelection() {
    const today = new Date();
    const iso = toIso(today);
    onStartDateChange(iso);
    onEndDateChange(iso);
    setOpen(false);
  }

  function handleDayClick(day: Date) {
    const clicked = startOfDay(day);

    if (activeField === "start") {
      const existingEnd = draftRange?.to ? startOfDay(draftRange.to) : undefined;
      const nextRange: DateRange =
        existingEnd && clicked <= existingEnd ? { from: clicked, to: existingEnd } : { from: clicked, to: undefined };
      setDraftRange(nextRange);
      onStartDateChange(toIso(clicked));
      setActiveField("end");
      return;
    }

    const baseFrom = draftRange?.from ? startOfDay(draftRange.from) : clicked;
    const from = clicked < baseFrom ? clicked : baseFrom;
    const to = clicked < baseFrom ? baseFrom : clicked;
    setDraftRange({ from, to });
    onStartDateChange(toIso(from));
    onEndDateChange(toIso(to));
    setOpen(false);
  }

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      <div
        ref={buttonRef}
        className="grid h-10 w-full grid-cols-[1fr_1px_1fr_auto] items-center rounded-xl border border-white/10 bg-card/90 px-2 text-sm text-foreground transition hover:border-white/20 focus-within:border-primary/70"
      >
        <button
          type="button"
          onClick={() => openPicker("start")}
          className="h-8 rounded-md px-2 text-left transition hover:bg-white/10"
        >
          {displayStart}
        </button>
        <span className="mx-2 h-5 w-px bg-white/10" />
        <button
          type="button"
          onClick={() => openPicker("end")}
          className="h-8 rounded-md px-2 text-left transition hover:bg-white/10"
        >
          {displayEnd}
        </button>
        <button
          ref={triggerButtonRef}
          type="button"
          aria-label="Open date range picker"
          onClick={() => openPicker(activeField)}
          className="ml-1 rounded-md p-1.5 text-muted-foreground transition hover:bg-white/10 hover:text-slate-100"
        >
          <CalendarIcon className="h-4 w-4" />
        </button>
      </div>

      {open &&
        mounted &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Date range picker"
            tabIndex={-1}
            className="fixed z-[9999] rounded-2xl border border-white/15 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-md"
            style={{ top: position.top, left: position.left, width: position.width }}
          >
            <div className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5">
              <button
                type="button"
                onClick={() =>
                  setVisibleMonthLeft((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))
                }
                className="rounded-md border border-white/15 bg-white/[0.05] p-1.5 text-slate-200 transition hover:bg-white/15"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold text-slate-100">
                {monthLabel(visibleMonthLeft)} -{" "}
                {monthLabel(new Date(visibleMonthLeft.getFullYear(), visibleMonthLeft.getMonth() + 1, 1))}
              </span>
              <button
                type="button"
                onClick={() =>
                  setVisibleMonthLeft((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))
                }
                className="rounded-md border border-white/15 bg-white/[0.05] p-1.5 text-slate-200 transition hover:bg-white/15"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="mb-2 grid grid-cols-2 gap-4 px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <span>Start date</span>
              <span>End date</span>
            </div>
            <DayPicker
              mode="range"
              month={visibleMonthLeft}
              onMonthChange={setVisibleMonthLeft}
              selected={activeRange}
              onDayClick={handleDayClick}
              onSelect={(range) => {
                setDraftRange(range);
              }}
              numberOfMonths={2}
              showOutsideDays={false}
              fixedWeeks
              hideNavigation
              className="brand-date-range-picker text-sm text-slate-100"
              classNames={{
                months: "flex gap-4",
                month: "space-y-2",
                caption: "hidden",
                table: "w-full border-collapse",
                head_row: "flex",
                head_cell: "w-9 text-[11px] text-slate-400 font-medium text-center",
                row: "mt-1 flex w-full",
                cell: "h-9 w-9 p-0 text-center text-sm",
                day: "h-9 w-9 rounded-md p-0 text-center text-sm",
                day_button:
                  "h-9 w-9 rounded-md border border-transparent bg-transparent p-0 text-slate-100 transition hover:bg-sky-400/25 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60",
                day_selected: "bg-sky-400 text-slate-950 font-semibold hover:bg-sky-300",
                day_today: "border border-sky-300/80 text-sky-200",
                day_outside: "text-slate-500",
                day_range_start: "bg-sky-400 text-slate-950 font-semibold hover:bg-sky-300",
                day_range_end: "bg-sky-400 text-slate-950 font-semibold hover:bg-sky-300",
                day_range_middle: "bg-sky-300/30 text-sky-100 rounded-none",
                day_hidden: "pointer-events-none opacity-0",
              }}
            />
            <div className="mt-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300">
              {activeRange?.from && activeRange?.to ? (
                <span>
                  Selected range: <span className="font-semibold text-sky-200">{formatDisplayDate(activeRange.from)}</span> to{" "}
                  <span className="font-semibold text-sky-200">{formatDisplayDate(activeRange.to)}</span>
                </span>
              ) : activeRange?.from ? (
                <span>
                  Start date selected:{" "}
                  <span className="font-semibold text-sky-200">{formatDisplayDate(activeRange.from)}</span>. Select an end date.
                </span>
              ) : (
                <span>Select a start date, then select an end date.</span>
              )}
            </div>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={clearSelection}
                className="rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                Reset
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
