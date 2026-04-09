import type { DashboardRange, LeadSourceMetric, NormalizedLead } from "@/lib/analytics-types";
import { nonNegative, percentChange } from "@/lib/analytics-utils";
import { calculateCloseRate, calculateCostPerLead, determineSourceStatus } from "@/lib/business-metrics";

function parseIsoLocal(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(value);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function filterLeads(
  leads: NormalizedLead[],
  startDate: string,
  endDate: string,
  salesperson: string,
  leadSource: string,
  campaign: string,
): NormalizedLead[] {
  const start = parseIsoLocal(startDate).getTime();
  const end = parseIsoLocal(endDate).getTime() + 86400000 - 1;

  return leads.filter((l) => {
    const ts = parseIsoLocal(l.dateIso).getTime();
    if (ts < start || ts > end) return false;
    if (salesperson !== "All Salespeople" && l.salesperson !== salesperson) return false;
    if (leadSource !== "All Lead Sources" && l.source !== leadSource) return false;
    if (campaign !== "All Campaigns" && l.campaign !== campaign) return false;
    return true;
  });
}

function bucketCountForRange(range: DashboardRange) {
  return range === "Last 30 days" ? 4 : 3;
}

function sparklineFromLeads(leads: NormalizedLead[], startDate: string, endDate: string, range: DashboardRange): number[] {
  const start = parseIsoLocal(startDate).getTime();
  const end = parseIsoLocal(endDate).getTime();
  const span = Math.max(1, end - start + 86400000);
  const n = bucketCountForRange(range);
  const buckets = Array.from({ length: n }, () => 0);

  leads.forEach((l) => {
    const ts = parseIsoLocal(l.dateIso).getTime();
    const rel = ts - start;
    const idx = Math.min(n - 1, Math.max(0, Math.floor((rel / span) * n)));
    buckets[idx] += 1;
  });

  return buckets;
}

function trendVsPriorFromLeads(leads: NormalizedLead[], startDate: string, endDate: string): number {
  if (leads.length < 2) return 0;
  const start = parseIsoLocal(startDate).getTime();
  const end = parseIsoLocal(endDate).getTime();
  const mid = start + (end - start) / 2;
  let first = 0;
  let second = 0;
  leads.forEach((l) => {
    const ts = parseIsoLocal(l.dateIso).getTime();
    if (ts <= mid) first += 1;
    else second += 1;
  });
  return percentChange(second, first, 0);
}

/** Roll filtered leads into dashboard source rows (same shape as legacy seed data). */
export function aggregateToLeadSourceMetrics(
  leads: NormalizedLead[],
  startDate: string,
  endDate: string,
  range: DashboardRange,
): LeadSourceMetric[] {
  const start = parseIsoLocal(startDate);
  const end = parseIsoLocal(endDate);
  const rangeDays = Math.max(1, Math.floor((end.getTime() - start.getTime()) / 86400000) + 1);

  const groups = new Map<
    string,
    {
      source: string;
      salesperson: string;
      campaign: string;
      platform: string;
      leads: NormalizedLead[];
    }
  >();

  leads.forEach((l) => {
    const key = `${l.source}\u0000${l.salesperson}\u0000${l.campaign}\u0000${l.platform}`;
    const g = groups.get(key);
    if (g) {
      g.leads.push(l);
    } else {
      groups.set(key, {
        source: l.source,
        salesperson: l.salesperson,
        campaign: l.campaign,
        platform: l.platform,
        leads: [l],
      });
    }
  });

  const rows: LeadSourceMetric[] = [];

  groups.forEach((g, key) => {
    const list = g.leads;
    const n = list.length;
    const appointments = list.filter((x) => x.appointment).length;
    const sold = list.filter((x) => x.sold).length;
    const spend = list.reduce((s, x) => s + x.spend, 0);
    const sparkline = sparklineFromLeads(list, startDate, endDate, range);
    const trendVsPriorPct = trendVsPriorFromLeads(list, startDate, endDate);
    const closeRate = calculateCloseRate(sold, n);
    const cpl = calculateCostPerLead(spend, n);
    const status = determineSourceStatus(closeRate, cpl);

    const id = `agg-${key.replace(/\u0000/g, "-")}`.slice(0, 120);

    rows.push({
      id,
      source: g.source,
      campaign: g.campaign,
      platform: g.platform,
      salesperson: g.salesperson,
      leads: n,
      appointments,
      sold,
      spend,
      monthlyAverage90d: nonNegative((n / rangeDays) * 30),
      trendVsPriorPct,
      sparkline,
      status,
    });
  });

  return rows;
}
