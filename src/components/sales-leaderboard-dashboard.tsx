"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  CalendarCheck,
  Crosshair,
  Flame,
  Radar,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { SalesBadge } from "@/lib/analytics-types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardFilters } from "@/components/dashboard-filters-context";
import { useUploadedData } from "@/components/uploaded-data-context";
import { assignLeaderboardBadges, type BadgeDefinition } from "@/lib/leaderboard-badges";
import { cn } from "@/lib/utils";
import { calculateCloseRate } from "@/lib/business-metrics";

type RawLeadRecord = {
  id: string;
  date: string;
  salesperson: string;
  source: string;
  campaign: string;
  appointment: boolean;
  sold: boolean;
};

type RankedEntry = {
  id: string;
  name: string;
  leadsCount: number;
  appointmentsCount: number;
  soldCount: number;
  closeRate: number;
  streakCount: number;
  badges: SalesBadge[];
  previousScore: number;
  weightedScore: number;
  trendDelta: number;
  rank: number;
};
type RankedWithBadges = Omit<RankedEntry, "badges"> & { badges: BadgeDefinition[] };

const badgeColorClasses: Record<string, string> = {
  amber: "bg-amber-400/20 text-amber-200",
  emerald: "bg-emerald-400/20 text-emerald-200",
  cyan: "bg-cyan-400/20 text-cyan-200",
  violet: "bg-violet-400/20 text-violet-200",
  indigo: "bg-indigo-400/20 text-indigo-200",
  rose: "bg-rose-400/20 text-rose-200",
  slate: "bg-slate-400/20 text-slate-200",
};

const badgeIconMap = {
  Target,
  Radar,
  Crosshair,
  CalendarCheck,
  TrendingUp,
  ShieldCheck,
};

function badgeStyle(color: string) {
  return badgeColorClasses[color] ?? "bg-white/10 text-slate-200";
}

function toIsoLocal(date: Date) {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoLocal(value: string) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!parts) return new Date(value);
  return new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]));
}

function daysDiffInclusive(startDate: string, endDate: string) {
  const start = parseIsoLocal(startDate).getTime();
  const end = parseIsoLocal(endDate).getTime();
  return Math.max(1, Math.floor((end - start) / 86400000) + 1);
}

function scoreFromMetrics(leadsCount: number, appointmentsCount: number, soldCount: number, closeRate: number) {
  const adjustedCloseRate = closeRate * Math.min(1, leadsCount / 5);
  return soldCount * 25 + appointmentsCount * 8 + leadsCount * 2 + adjustedCloseRate * 5;
}

function computeLeaderboard(
  records: RawLeadRecord[],
  filters: { startDate: string; endDate: string; salesperson: string; leadSource: string; campaign: string },
) {
  const start = parseIsoLocal(filters.startDate).getTime();
  const end = parseIsoLocal(filters.endDate).getTime();

  const filtered = records.filter((record) => {
    const ts = parseIsoLocal(record.date).getTime();
    const inDate = ts >= start && ts <= end;
    const salespersonMatch =
      filters.salesperson === "All Salespeople" || record.salesperson === filters.salesperson;
    const sourceMatch = filters.leadSource === "All Lead Sources" || record.source === filters.leadSource;
    const campaignMatch = filters.campaign === "All Campaigns" || record.campaign === filters.campaign;
    return inDate && salespersonMatch && sourceMatch && campaignMatch;
  });

  const grouped = new Map<string, { leads: number; appointments: number; sold: number }>();
  filtered.forEach((record) => {
    const current = grouped.get(record.salesperson) ?? { leads: 0, appointments: 0, sold: 0 };
    grouped.set(record.salesperson, {
      leads: current.leads + 1,
      appointments: current.appointments + (record.appointment ? 1 : 0),
      sold: current.sold + (record.sold ? 1 : 0),
    });
  });

  return [...grouped.entries()]
    .map(([name, totals]) => {
      const closeRate = calculateCloseRate(totals.sold, totals.leads);
      const weightedScore = scoreFromMetrics(totals.leads, totals.appointments, totals.sold, closeRate);
      return {
        id: `sp-${name.toLowerCase()}-dynamic`,
        name,
        leadsCount: totals.leads,
        appointmentsCount: totals.appointments,
        soldCount: totals.sold,
        closeRate,
        streakCount: Math.max(1, Math.round((totals.sold + totals.appointments) / 4)),
        badges: [] as SalesBadge[],
        previousScore: weightedScore * 0.9,
        weightedScore,
      };
    })
    .sort((a, b) => b.weightedScore - a.weightedScore);
}

export function SalesLeaderboardDashboard() {
  const { dateRangeLabel, startDate, endDate, salesperson, leadSource, campaign } =
    useDashboardFilters();
  const { leads } = useUploadedData();

  const rawLeadRecords = useMemo<RawLeadRecord[]>(
    () =>
      leads.map((l) => ({
        id: l.id,
        date: l.dateIso,
        salesperson: l.salesperson,
        source: l.source,
        campaign: l.campaign,
        appointment: l.appointment,
        sold: l.sold,
      })),
    [leads],
  );

  const ranked = useMemo<RankedEntry[]>(() => {
    const current = computeLeaderboard(rawLeadRecords, {
      startDate,
      endDate,
      salesperson,
      leadSource,
      campaign,
    });

    const periodDays = daysDiffInclusive(startDate, endDate);
    const prevEnd = new Date(parseIsoLocal(startDate).getTime() - 86400000);
    const prevStart = new Date(prevEnd.getTime() - (periodDays - 1) * 86400000);
    const previous = computeLeaderboard(rawLeadRecords, {
      startDate: toIsoLocal(prevStart),
      endDate: toIsoLocal(prevEnd),
      salesperson,
      leadSource,
      campaign,
    });
    const prevScores = new Map(previous.map((entry) => [entry.name, entry.weightedScore]));

    return current.map((entry, idx) => ({
      ...entry,
      previousScore: prevScores.get(entry.name) ?? entry.weightedScore * 0.9,
      trendDelta: entry.weightedScore - (prevScores.get(entry.name) ?? entry.weightedScore * 0.9),
      rank: idx + 1,
    }));
  }, [rawLeadRecords, startDate, endDate, salesperson, leadSource, campaign]);

  const rankedWithBadges = useMemo<RankedWithBadges[]>(() => {
    return ranked.map((entry, idx, all) => ({
      ...entry,
      badges: assignLeaderboardBadges(
        all.map((item) => ({ ...item })),
        { ...entry, rank: idx + 1 },
      ),
    }));
  }, [ranked]);

  const topThree = rankedWithBadges.slice(0, 3);
  const fullList = rankedWithBadges;
  const topScore = rankedWithBadges[0]?.weightedScore ?? 1;

  const medalStyles: Record<number, string> = {
    1: "h-11 w-11 bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 text-amber-950 shadow-[0_0_18px_rgba(251,191,36,0.42),0_8px_20px_rgba(0,0,0,0.35)] ring-1 ring-yellow-100/45",
    2: "h-10 w-10 bg-gradient-to-b from-slate-100 via-slate-300 to-slate-500 text-slate-900 shadow-[0_6px_16px_rgba(0,0,0,0.32)] ring-1 ring-slate-100/30",
    3: "h-10 w-10 bg-gradient-to-b from-amber-200 via-amber-500 to-orange-700 text-orange-950 shadow-[0_6px_16px_rgba(0,0,0,0.32)] ring-1 ring-amber-100/30",
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 pb-10">
      <div className="rounded-2xl border border-indigo-100/10 bg-hero-gradient p-6">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80">Team Performance</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Sales Leaderboard</h2>
        <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
          Rank performers by weighted impact score and spotlight consistent closers. Keep the
          floor competitive with clear goals and transparent performance trends.
        </p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-muted-foreground">
            Active range: {dateRangeLabel}
          </div>
          <p className="mt-3 text-xs text-slate-300">
            How score is calculated: <span className="font-medium text-slate-100">Sold x 25 + Appointments x 8 + Leads x 2 + Close Rate factor</span>. Close Rate factor is dampened for very small lead samples. Scores are recalculated from the active filtered dataset.
          </p>
        </CardContent>
      </Card>

      {fullList.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No leaderboard data for selected filters.
          </CardContent>
        </Card>
      ) : (
        <>
      <section className="grid gap-4 md:grid-cols-3">
        {topThree.map((entry, idx) => (
          <motion.div
            key={entry.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: idx * 0.08 }}
          >
            <Card
              className={
                idx === 0
                  ? "relative overflow-hidden border-yellow-300/20 bg-gradient-to-b from-amber-400/10 to-card/80"
                  : "relative overflow-hidden"
              }
            >
              {idx === 0 && (
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.22),transparent_55%)]" />
              )}
              <CardHeader className="relative flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xs">#{idx + 1} Rank</CardTitle>
                  <p className="mt-1 text-xl font-semibold">{entry.name}</p>
                </div>
                <div
                  className={cn(
                    "inline-flex items-center justify-center rounded-full font-extrabold tracking-tight",
                    medalStyles[idx + 1] ?? medalStyles[3],
                  )}
                  aria-label={`Rank ${idx + 1} medal`}
                >
                  {idx + 1}
                </div>
              </CardHeader>
              <CardContent className="relative space-y-3">
                <div className="flex items-end justify-between">
                  <p className="text-3xl font-semibold">{entry.weightedScore.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground">Weighted Score</p>
                </div>
                <div className="h-2 rounded-full bg-white/10">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400"
                    style={{ width: `${Math.max((entry.weightedScore / topScore) * 100, 8)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <div className="text-muted-foreground">Trend vs prior</div>
                  <div className="inline-flex items-center gap-1">
                    {entry.trendDelta >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-emerald-300" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-rose-300" />
                    )}
                    <span className={entry.trendDelta >= 0 ? "text-emerald-300" : "text-rose-300"}>
                      {entry.trendDelta >= 0 ? "+" : ""}
                      {entry.trendDelta.toFixed(0)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Flame className="h-3.5 w-3.5 text-orange-300" />
                  {entry.streakCount}-period streak
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Full Rankings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {fullList.map((entry, idx) => (
            <motion.div
              key={entry.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/30 hover:bg-white/[0.05]"
            >
              <div className="grid gap-3 lg:grid-cols-[48px_1.2fr_repeat(6,minmax(80px,1fr))] items-center">
                <div className="text-lg font-semibold text-muted-foreground">#{idx + 1}</div>
                <div>
                  <p className="font-semibold">{entry.name}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {entry.badges.map((badge) => {
                      const Icon = badgeIconMap[badge.icon as keyof typeof badgeIconMap] ?? ShieldCheck;
                      return (
                        <Badge key={`${entry.id}-${badge.id}`} className={badgeStyle(badge.color)}>
                          <span className="inline-flex items-center gap-1">
                            <Icon className="h-3 w-3" />
                            {badge.name}
                          </span>
                        </Badge>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Leads</p>
                  <p className="font-medium">{entry.leadsCount}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Appointments</p>
                  <p className="font-medium">{entry.appointmentsCount}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Sold</p>
                  <p className="font-medium">{entry.soldCount}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Close Rate</p>
                  <p className="font-medium">{entry.closeRate.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Score</p>
                  <p className="font-semibold text-cyan-300">{entry.weightedScore.toFixed(0)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">Streak</p>
                  <p className="inline-flex items-center justify-end gap-1 font-medium">
                    <Flame className="h-4 w-4 text-orange-300" />
                    {entry.streakCount}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                <div className="h-1.5 rounded-full bg-white/10">
                  <div
                    className="h-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-violet-400"
                    style={{ width: `${Math.max((entry.weightedScore / topScore) * 100, 6)}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-end">
                  <span
                    className={
                      entry.trendDelta >= 0
                        ? "inline-flex items-center gap-1 text-xs text-emerald-300"
                        : "inline-flex items-center gap-1 text-xs text-rose-300"
                    }
                  >
                    {entry.trendDelta >= 0 ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5" />
                    )}
                    {entry.trendDelta >= 0 ? "+" : ""}
                    {entry.trendDelta.toFixed(0)} vs previous period
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </CardContent>
      </Card>
        </>
      )}
    </div>
  );
}
