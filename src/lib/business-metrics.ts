import { safeDivide } from "@/lib/analytics-utils";
import type { LeadSourceStatus, SalesLeaderboardEntry } from "@/lib/analytics-types";

export function calculateTotals(
  rows: Array<{ leads: number; appointments: number; sold: number; spend: number }>,
) {
  return rows.reduce(
    (acc, row) => {
      acc.leads += row.leads;
      acc.appointments += row.appointments;
      acc.sold += row.sold;
      acc.spend += row.spend;
      return acc;
    },
    { leads: 0, appointments: 0, sold: 0, spend: 0 },
  );
}

export function calculateCloseRate(sold: number, leads: number) {
  return safeDivide(sold, leads) * 100;
}

export function calculateCostPerLead(spend: number, leads: number) {
  return safeDivide(spend, leads);
}

export function calculateCostPerSale(spend: number, sold: number) {
  return safeDivide(spend, sold);
}

export function calculateCostPerAppointment(spend: number, appointments: number) {
  return safeDivide(spend, appointments);
}

export function calculateLeaderboardScore(entry: {
  soldCount: number;
  appointmentsCount: number;
  leadsCount: number;
  closeRate: number;
}) {
  return (
    entry.soldCount * 20 +
    entry.appointmentsCount * 8 +
    entry.leadsCount * 2 +
    entry.closeRate * 50
  );
}

export function determineSourceStatus(closeRate: number, costPerLead: number): LeadSourceStatus {
  if (closeRate >= 12 && costPerLead < 130) return "Scale";
  if (closeRate >= 9) return "Watch";
  return "Kill";
}

export function buildRankedLeaderboard(entries: SalesLeaderboardEntry[]) {
  return entries
    .map((entry) => {
      const weightedScore = calculateLeaderboardScore(entry);
      return {
        ...entry,
        weightedScore,
        trendDelta: weightedScore - entry.previousScore,
      };
    })
    .sort((a, b) => b.weightedScore - a.weightedScore)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
}
