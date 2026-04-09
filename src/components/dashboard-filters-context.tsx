"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { DashboardRange } from "@/lib/analytics-types";
import { normalizeDateRange } from "@/lib/analytics-utils";

export type DashboardDatePreset =
  | "Today"
  | "Yesterday"
  | "Last 7 days"
  | "Last 30 days"
  | "Last 90 days"
  | "Current month"
  | "Last month"
  | "Current quarter"
  | "Last quarter"
  | "Year to date"
  | "Custom range";

function toIso(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function fromIso(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(value);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function startOfQuarter(date: Date) {
  const q = Math.floor(date.getMonth() / 3) * 3;
  return new Date(date.getFullYear(), q, 1);
}

function endOfQuarter(date: Date) {
  const q = Math.floor(date.getMonth() / 3) * 3;
  return new Date(date.getFullYear(), q + 3, 0);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getPresetRange(preset: DashboardDatePreset) {
  const today = new Date();
  const current = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  switch (preset) {
    case "Today":
      return { startDate: toIso(current), endDate: toIso(current) };
    case "Yesterday": {
      const y = addDays(current, -1);
      return { startDate: toIso(y), endDate: toIso(y) };
    }
    case "Last 7 days":
      return { startDate: toIso(addDays(current, -6)), endDate: toIso(current) };
    case "Last 30 days":
      return { startDate: toIso(addDays(current, -29)), endDate: toIso(current) };
    case "Last 90 days":
      return { startDate: toIso(addDays(current, -89)), endDate: toIso(current) };
    case "Current month":
      return { startDate: toIso(startOfMonth(current)), endDate: toIso(current) };
    case "Last month": {
      const lastMonthDate = new Date(current.getFullYear(), current.getMonth() - 1, 1);
      return {
        startDate: toIso(startOfMonth(lastMonthDate)),
        endDate: toIso(endOfMonth(lastMonthDate)),
      };
    }
    case "Current quarter":
      return { startDate: toIso(startOfQuarter(current)), endDate: toIso(current) };
    case "Last quarter": {
      const lastQuarterDate = new Date(current.getFullYear(), current.getMonth() - 3, 1);
      return {
        startDate: toIso(startOfQuarter(lastQuarterDate)),
        endDate: toIso(endOfQuarter(lastQuarterDate)),
      };
    }
    case "Year to date":
      return { startDate: toIso(new Date(current.getFullYear(), 0, 1)), endDate: toIso(current) };
    case "Custom range":
      return { startDate: toIso(addDays(current, -29)), endDate: toIso(current) };
    default:
      return { startDate: toIso(addDays(current, -89)), endDate: toIso(current) };
  }
}

function daysBetween(startDate: string, endDate: string) {
  const start = fromIso(startDate);
  const end = fromIso(endDate);
  const ms = end.getTime() - start.getTime();
  return Math.max(1, Math.floor(ms / (1000 * 60 * 60 * 24)) + 1);
}

function toDataRangeBucket(startDate: string, endDate: string): DashboardRange {
  const days = daysBetween(startDate, endDate);
  return days <= 45 ? "Last 30 days" : "Last 90 days";
}

type FilterState = {
  datePreset: DashboardDatePreset;
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  dataRange: DashboardRange;
  salesperson: string;
  leadSource: string;
  campaign: string;
  setDatePreset: (value: DashboardDatePreset) => void;
  setStartDate: (value: string) => void;
  setEndDate: (value: string) => void;
  setSalesperson: (value: string) => void;
  setLeadSource: (value: string) => void;
  setCampaign: (value: string) => void;
  clearAllFilters: () => void;
};

const FiltersContext = createContext<FilterState | null>(null);

export function DashboardFiltersProvider({ children }: { children: React.ReactNode }) {
  const defaultPreset: DashboardDatePreset = "Last 90 days";
  const defaultDates = getPresetRange(defaultPreset);
  const [datePreset, setDatePresetState] = useState<DashboardDatePreset>(defaultPreset);
  const [startDate, setStartDateState] = useState(defaultDates.startDate);
  const [endDate, setEndDateState] = useState(defaultDates.endDate);
  const [salesperson, setSalesperson] = useState("All Salespeople");
  const [leadSource, setLeadSource] = useState("All Lead Sources");
  const [campaign, setCampaign] = useState("All Campaigns");

  const setDatePreset = useCallback((value: DashboardDatePreset) => {
    setDatePresetState(value);
    if (value !== "Custom range") {
      const range = getPresetRange(value);
      setStartDateState(range.startDate);
      setEndDateState(range.endDate);
    }
  }, []);

  const setStartDate = useCallback((value: string) => {
    const normalized = normalizeDateRange(value, endDate);
    setStartDateState(normalized.startDate);
    setEndDateState(normalized.endDate);
    setDatePresetState("Custom range");
  }, [endDate]);

  const setEndDate = useCallback((value: string) => {
    const normalized = normalizeDateRange(startDate, value);
    setStartDateState(normalized.startDate);
    setEndDateState(normalized.endDate);
    setDatePresetState("Custom range");
  }, [startDate]);

  const clearAllFilters = useCallback(() => {
    const reset = getPresetRange(defaultPreset);
    setDatePresetState(defaultPreset);
    setStartDateState(reset.startDate);
    setEndDateState(reset.endDate);
    setSalesperson("All Salespeople");
    setLeadSource("All Lead Sources");
    setCampaign("All Campaigns");
  }, []);

  const value = useMemo(
    () => ({
      datePreset,
      startDate,
      endDate,
      dateRangeLabel: `${startDate} to ${endDate}`,
      dataRange: toDataRangeBucket(startDate, endDate),
      salesperson,
      leadSource,
      campaign,
      setDatePreset,
      setStartDate,
      setEndDate,
      setSalesperson,
      setLeadSource,
      setCampaign,
      clearAllFilters,
    }),
    [datePreset, startDate, endDate, salesperson, leadSource, campaign, setDatePreset, setStartDate, setEndDate, clearAllFilters],
  );

  return <FiltersContext.Provider value={value}>{children}</FiltersContext.Provider>;
}

export function useDashboardFilters() {
  const ctx = useContext(FiltersContext);
  if (!ctx) {
    throw new Error("useDashboardFilters must be used within DashboardFiltersProvider");
  }
  return ctx;
}
