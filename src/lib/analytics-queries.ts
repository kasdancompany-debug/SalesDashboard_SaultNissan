import type { DashboardRange, KPI, NormalizedLead } from "@/lib/analytics-types";
import { nonNegative, safeDivide, sanitizeLeadSourceRow, toFiniteNumber, percentChange } from "@/lib/analytics-utils";
import {
  calculateTotals,
  calculateCloseRate,
  calculateCostPerLead,
  calculateCostPerSale,
  determineSourceStatus,
} from "@/lib/business-metrics";
import { aggregateToLeadSourceMetrics, filterLeads } from "@/lib/aggregate-leads";

function parseIsoLocal(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(value);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

function toIsoLocal(d: Date) {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function daysInclusive(startDate: string, endDate: string) {
  const start = parseIsoLocal(startDate).getTime();
  const end = parseIsoLocal(endDate).getTime();
  return Math.max(1, Math.floor((end - start) / 86400000) + 1);
}

function previousPeriod(startDate: string, endDate: string) {
  const days = daysInclusive(startDate, endDate);
  const endPrev = new Date(parseIsoLocal(startDate).getTime() - 86400000);
  const startPrev = new Date(endPrev.getTime() - (days - 1) * 86400000);
  return { start: toIsoLocal(startPrev), end: toIsoLocal(endPrev) };
}

export function getLeadSourceMetrics(
  allLeads: NormalizedLead[],
  range: DashboardRange,
  startDate: string,
  endDate: string,
  salesperson: string,
  leadSource: string,
  campaign: string,
) {
  const filtered = filterLeads(allLeads, startDate, endDate, salesperson, leadSource, campaign);
  const rows = aggregateToLeadSourceMetrics(filtered, startDate, endDate, range);
  return rows.map(sanitizeLeadSourceRow);
}

type LeaderboardArgs = {
  allLeads: NormalizedLead[];
  range: DashboardRange;
  startDate: string;
  endDate: string;
  salesperson: string;
  leadSource: string;
  campaign: string;
};

export function getSalesLeaderboard({
  allLeads,
  range,
  startDate,
  endDate,
  salesperson,
  leadSource,
  campaign,
}: LeaderboardArgs) {
  const rows = getLeadSourceMetrics(allLeads, range, startDate, endDate, salesperson, leadSource, campaign);
  const grouped = new Map<string, { leads: number; appointments: number; sold: number; streak: number }>();

  rows.forEach((row) => {
    const current = grouped.get(row.salesperson) ?? { leads: 0, appointments: 0, sold: 0, streak: 1 };
    grouped.set(row.salesperson, {
      leads: current.leads + row.leads,
      appointments: current.appointments + row.appointments,
      sold: current.sold + row.sold,
      streak: Math.max(current.streak, Math.max(1, Math.round(row.trendVsPriorPct / 3))),
    });
  });

  return [...grouped.entries()]
    .map(([name, totals]) => {
      const closeRate = calculateCloseRate(totals.sold, totals.leads);
      const weightedScore =
        totals.sold * 20 + totals.appointments * 8 + totals.leads * 2 + closeRate * 50;
      return {
        id: `sp-${name.toLowerCase().replace(/\s+/g, "-")}-${range === "Last 30 days" ? "30" : "90"}`,
        name,
        leadsCount: totals.leads,
        appointmentsCount: totals.appointments,
        soldCount: totals.sold,
        closeRate,
        streakCount: totals.streak,
        badges: [],
        previousScore: nonNegative(weightedScore * 0.9),
      };
    })
    .sort((a, b) => {
      if (b.soldCount !== a.soldCount) return b.soldCount - a.soldCount;
      return b.closeRate - a.closeRate;
    });
}

function totalsForPeriod(
  allLeads: NormalizedLead[],
  range: DashboardRange,
  start: string,
  end: string,
  salesperson: string,
  leadSource: string,
  campaign: string,
) {
  const rows = getLeadSourceMetrics(allLeads, range, start, end, salesperson, leadSource, campaign);
  return calculateTotals(rows);
}

export function getOverviewData(
  allLeads: NormalizedLead[],
  range: DashboardRange,
  startDate: string,
  endDate: string,
  salesperson: string,
  leadSource: string,
  campaign: string,
) {
  const rows = getLeadSourceMetrics(allLeads, range, startDate, endDate, salesperson, leadSource, campaign);
  const totals = calculateTotals(rows);

  const prev = previousPeriod(startDate, endDate);
  const prevTotals = totalsForPeriod(allLeads, range, prev.start, prev.end, salesperson, leadSource, campaign);

  const closeRate = calculateCloseRate(totals.sold, totals.leads);
  const prevCloseRate = calculateCloseRate(prevTotals.sold, prevTotals.leads);
  const cpl = calculateCostPerLead(totals.spend, totals.leads);
  const prevCpl = calculateCostPerLead(prevTotals.spend, prevTotals.leads);
  const cps = calculateCostPerSale(totals.spend, totals.sold);
  const prevCps = calculateCostPerSale(prevTotals.spend, prevTotals.sold);

  const topSource = [...rows].sort(
    (a, b) => safeDivide(b.sold, b.leads) - safeDivide(a.sold, a.leads),
  )[0];
  const weakestSource = [...rows].sort(
    (a, b) => calculateCostPerLead(b.spend, b.leads) - calculateCostPerLead(a.spend, a.leads),
  )[0];

  const leaderboard = getSalesLeaderboard({
    allLeads,
    range,
    startDate,
    endDate,
    salesperson,
    leadSource,
    campaign,
  });

  const kpis: KPI[] = [
    {
      label: "Total Leads",
      value: totals.leads.toLocaleString(),
      changePct: percentChange(totals.leads, prevTotals.leads, 0),
    },
    {
      label: "Appointments",
      value: totals.appointments.toLocaleString(),
      changePct: percentChange(totals.appointments, prevTotals.appointments, 0),
    },
    {
      label: "Sold",
      value: totals.sold.toLocaleString(),
      changePct: percentChange(totals.sold, prevTotals.sold, 0),
    },
    {
      label: "Close Rate",
      value: `${toFiniteNumber(closeRate).toFixed(1)}%`,
      changePct: percentChange(closeRate, prevCloseRate, 0),
    },
    {
      label: "Cost Per Lead",
      value: `$${Math.round(cpl).toLocaleString()}`,
      changePct: percentChange(cpl, prevCpl, 0),
      inverted: true,
    },
    {
      label: "Cost Per Sale",
      value: `$${Math.round(cps).toLocaleString()}`,
      changePct: percentChange(cps, prevCps, 0),
      inverted: true,
    },
  ];

  const sourcePerformance = rows.map((row) => ({
    name: row.source,
    leads: row.leads,
    closeRate: calculateCloseRate(row.sold, row.leads),
    cpl: calculateCostPerLead(row.spend, row.leads),
  }));

  const recommendationItems = rows
    .map((row) => {
      const close = calculateCloseRate(row.sold, row.leads);
      const cplValue = calculateCostPerLead(row.spend, row.leads);
      const status = determineSourceStatus(close, cplValue);
      return {
        source: `${row.source} - ${row.salesperson}`,
        status,
        note:
          status === "Scale"
            ? "Strong close rate with healthy efficiency"
            : status === "Watch"
              ? "Steady volume, monitor conversion quality"
              : "Low efficiency, consider budget reallocation",
      };
    })
    .slice(0, 3);

  const trendLabels =
    range === "Last 30 days" ? ["Week 1", "Week 2", "Week 3", "Week 4"] : ["Period 1", "Period 2", "Period 3"];
  const trend = trendLabels.map((label, idx) => {
    const leads = rows.reduce((acc, row) => acc + (row.sparkline[idx] ?? 0), 0);
    const sold = rows.reduce((acc, row) => {
      const share = safeDivide(row.sparkline[idx] ?? 0, row.leads);
      return acc + row.sold * share;
    }, 0);
    return { day: label, leads: Math.round(nonNegative(leads)), sold: Math.round(nonNegative(sold)) };
  });

  return {
    kpis,
    leaderboard,
    sourcePerformance,
    recommendationItems,
    trend,
    topSource,
    weakestSource,
  };
}

/** Unique filter values for dropdowns (full dataset, not date-filtered). */
export function deriveFilterOptions(leads: NormalizedLead[]) {
  const salespeople = new Set<string>();
  const sources = new Set<string>();
  const campaigns = new Set<string>();
  leads.forEach((l) => {
    salespeople.add(l.salesperson);
    sources.add(l.source);
    campaigns.add(l.campaign);
  });
  return {
    salespeople: [...salespeople].sort((a, b) => a.localeCompare(b)),
    sources: [...sources].sort((a, b) => a.localeCompare(b)),
    campaigns: [...campaigns].sort((a, b) => a.localeCompare(b)),
  };
}
