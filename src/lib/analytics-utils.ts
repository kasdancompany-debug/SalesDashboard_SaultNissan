import type { LeadSourceMetric } from "@/lib/analytics-types";

export function toFiniteNumber(value: number, fallback = 0) {
  return Number.isFinite(value) ? value : fallback;
}

export function nonNegative(value: number, fallback = 0) {
  const safe = toFiniteNumber(value, fallback);
  return safe < 0 ? fallback : safe;
}

export function safeDivide(numerator: number, denominator: number, fallback = 0) {
  const n = toFiniteNumber(numerator, 0);
  const d = toFiniteNumber(denominator, 0);
  if (!d) return fallback;
  return n / d;
}

export function percentChange(current: number, previous: number, fallback = 0) {
  const p = toFiniteNumber(previous, 0);
  if (!p) return fallback;
  return ((toFiniteNumber(current, 0) - p) / p) * 100;
}

export function normalizeDateRange(startDate: string, endDate: string) {
  const parseIsoLocal = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return new Date(value);
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  const start = parseIsoLocal(startDate);
  const end = parseIsoLocal(endDate);
  const startValid = !Number.isNaN(start.getTime());
  const endValid = !Number.isNaN(end.getTime());
  if (!startValid || !endValid) {
    return { startDate, endDate, isValid: false };
  }
  if (start.getTime() <= end.getTime()) {
    return { startDate, endDate, isValid: true };
  }
  return { startDate: endDate, endDate: startDate, isValid: true };
}

export function sanitizeLeadSourceRow(row: LeadSourceMetric): LeadSourceMetric {
  return {
    ...row,
    leads: nonNegative(row.leads),
    appointments: nonNegative(row.appointments),
    sold: nonNegative(row.sold),
    spend: nonNegative(row.spend),
    monthlyAverage90d: nonNegative(row.monthlyAverage90d),
    trendVsPriorPct: toFiniteNumber(row.trendVsPriorPct, 0),
    sparkline: (row.sparkline ?? []).map((v) => nonNegative(v)),
  };
}
