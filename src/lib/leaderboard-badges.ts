import type { SalesLeaderboardEntry } from "@/lib/analytics-types";

export type BadgeId =
  | "top-gun"
  | "closer"
  | "lead-hunter"
  | "sharp-shooter"
  | "appointment-setter"
  | "momentum-builder"
  | "consistency-king";

type BadgeThresholds = {
  minLeads?: number;
  minAppointments?: number;
  minSold?: number;
  minCloseRate?: number;
  minTrendDelta?: number;
  minStreak?: number;
  maxRank?: number;
  maxScoreGapPct?: number;
};

export type BadgeDefinition = {
  id: BadgeId;
  name: string;
  description: string;
  rule: string;
  icon: string;
  color: string;
  enabled: boolean;
  thresholds: BadgeThresholds;
};

type RankedEntry = SalesLeaderboardEntry & {
  weightedScore: number;
  trendDelta: number;
  rank: number;
};

export const badgeDefinitions: Record<BadgeId, BadgeDefinition> = {
  "top-gun": {
    id: "top-gun",
    name: "Top Gun",
    description: "Highest weighted performer in the selected period.",
    rule: "Rank must be #1.",
    icon: "Crown",
    color: "amber",
    enabled: true,
    thresholds: { maxRank: 1 },
  },
  closer: {
    id: "closer",
    name: "Closer",
    description: "Elite finisher with strong sold count and close rate.",
    rule: "Sold >= threshold and close rate >= threshold.",
    icon: "Target",
    color: "emerald",
    enabled: true,
    thresholds: { minSold: 10, minCloseRate: 12 },
  },
  "lead-hunter": {
    id: "lead-hunter",
    name: "Lead Hunter",
    description: "Generates high inbound lead volume.",
    rule: "Leads >= threshold.",
    icon: "Radar",
    color: "cyan",
    enabled: true,
    thresholds: { minLeads: 60 },
  },
  "sharp-shooter": {
    id: "sharp-shooter",
    name: "Sharp Shooter",
    description: "Highest conversion quality in the cohort.",
    rule: "Close rate among top two and >= threshold.",
    icon: "Crosshair",
    color: "violet",
    enabled: true,
    thresholds: { minCloseRate: 12 },
  },
  "appointment-setter": {
    id: "appointment-setter",
    name: "Appointment Setter",
    description: "Consistently drives appointment volume.",
    rule: "Appointments >= threshold.",
    icon: "CalendarCheck",
    color: "indigo",
    enabled: true,
    thresholds: { minAppointments: 22 },
  },
  "momentum-builder": {
    id: "momentum-builder",
    name: "Momentum Builder",
    description: "Meaningful score growth over prior period.",
    rule: "Trend delta >= threshold.",
    icon: "TrendingUp",
    color: "rose",
    enabled: true,
    thresholds: { minTrendDelta: 45 },
  },
  "consistency-king": {
    id: "consistency-king",
    name: "Consistency King",
    description: "Stays near the top with dependable streaks.",
    rule: "Streak >= threshold and score gap from leader <= threshold.",
    icon: "ShieldCheck",
    color: "slate",
    enabled: true,
    thresholds: { minStreak: 3, maxScoreGapPct: 20 },
  },
};

function passesThresholds(def: BadgeDefinition, entry: RankedEntry, ranked: RankedEntry[]) {
  const t = def.thresholds;
  const leaderScore = ranked[0]?.weightedScore ?? entry.weightedScore;
  const scoreGapPct = leaderScore ? ((leaderScore - entry.weightedScore) / leaderScore) * 100 : 0;

  if (t.maxRank !== undefined && entry.rank > t.maxRank) return false;
  if (t.minLeads !== undefined && entry.leadsCount < t.minLeads) return false;
  if (t.minAppointments !== undefined && entry.appointmentsCount < t.minAppointments) return false;
  if (t.minSold !== undefined && entry.soldCount < t.minSold) return false;
  if (t.minCloseRate !== undefined && entry.closeRate < t.minCloseRate) return false;
  if (t.minTrendDelta !== undefined && entry.trendDelta < t.minTrendDelta) return false;
  if (t.minStreak !== undefined && entry.streakCount < t.minStreak) return false;
  if (t.maxScoreGapPct !== undefined && scoreGapPct > t.maxScoreGapPct) return false;
  return true;
}

export function assignLeaderboardBadges(ranked: RankedEntry[], entry: RankedEntry): BadgeDefinition[] {
  const closeRateRank = [...ranked]
    .sort((a, b) => b.closeRate - a.closeRate)
    .findIndex((row) => row.id === entry.id);

  return Object.values(badgeDefinitions).filter((definition) => {
    if (!definition.enabled) return false;
    if (!passesThresholds(definition, entry, ranked)) return false;

    if (definition.id === "sharp-shooter") {
      return closeRateRank >= 0 && closeRateRank < 2;
    }
    return true;
  });
}
