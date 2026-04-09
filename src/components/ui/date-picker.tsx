"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
};

function toDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function toIso(date: Date | undefined) {
  return date ? date.toISOString().slice(0, 10) : "";
}

function monthLabel(date: Date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function DatePicker({ value, onChange, label, className }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const selected = toDate(value);
  const [month, setMonth] = useState<Date>(selected ?? new Date());
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (selected) {
      setMonth(selected);
    }
  }, [selected]);

  const updatePosition = useMemo(
    () => () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPosition({
        top: rect.bottom + 8,
        left: rect.left,
        width: rect.width,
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

  return (
    <div ref={wrapperRef} className={cn("relative", className)}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-10 w-full items-center justify-between rounded-xl border border-white/10 bg-card/90 px-3 text-sm text-foreground outline-none transition hover:border-white/20 focus:border-primary/70"
      >
        <span>{value}</span>
        <CalendarIcon className="h-4 w-4 text-muted-foreground" />
      </button>
      {open &&
        mounted &&
        createPortal(
          <div
            ref={popoverRef}
            className="fixed z-[9999] rounded-2xl border border-white/15 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-md"
            style={{ top: position.top, left: position.left, minWidth: Math.max(290, position.width) }}
          >
            <p className="mb-2 text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
            <div className="mb-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5">
              <button
                type="button"
                onClick={() => setMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1))}
                className="rounded-md border border-white/15 bg-white/[0.05] p-1.5 text-slate-200 transition hover:bg-white/15"
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-semibold text-slate-100">{monthLabel(month)}</span>
              <button
                type="button"
                onClick={() => setMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1))}
                className="rounded-md border border-white/15 bg-white/[0.05] p-1.5 text-slate-200 transition hover:bg-white/15"
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <DayPicker
              mode="single"
              month={month}
              onMonthChange={setMonth}
              selected={selected}
              onSelect={(date) => {
                if (!date) return;
                onChange(toIso(date));
                setOpen(false);
              }}
              showOutsideDays
              hideNavigation
              className="text-sm text-slate-100"
              classNames={{
                months: "flex flex-col",
                month: "space-y-2",
                caption: "hidden",
                table: "w-full border-collapse",
                head_row: "flex",
                head_cell:
                  "w-9 text-[11px] text-slate-400 font-medium text-center",
                row: "mt-1 flex w-full",
                cell: "h-9 w-9 p-0 text-center text-sm",
                day: "h-9 w-9 rounded-md transition hover:bg-white/12",
                day_selected:
                  "bg-cyan-500 text-white hover:bg-cyan-500",
                day_today: "border border-cyan-300/60 text-cyan-200",
                day_outside: "text-slate-500",
              }}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
