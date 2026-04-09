"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Download, FileText } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDashboardFilters } from "@/components/dashboard-filters-context";
import { useUploadedData } from "@/components/uploaded-data-context";
import { Badge } from "@/components/ui/badge";
import { ChartContainer } from "@/components/ui/chart-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getLeadSourceMetrics, getSalesLeaderboard } from "@/lib/analytics-queries";
import { Button } from "@/components/ui/button";
import { downloadExecutiveReport } from "@/lib/report-export";
import { formatChangePct, getTrendSignal, type TrendLabel } from "@/lib/trend-utils";
import { percentChange } from "@/lib/analytics-utils";
import {
  calculateTotals,
  buildRankedLeaderboard,
  calculateCloseRate,
  calculateCostPerSale,
  calculateLeaderboardScore,
} from "@/lib/business-metrics";

type MetricKey = "leads" | "appointments" | "sold" | "closeRate" | "costPerSale";

type MomentumRow = {
  metric: string;
  current: number;
  previous: number;
  changePct: number;
  status: TrendLabel;
  inverted?: boolean;
};

type RecommendationAction = "Scale" | "Watch" | "Review" | "Coach" | "Double down";

function toChangePct(current: number, previous: number) {
  return percentChange(current, previous, 0);
}

function recommendationVariant(action: RecommendationAction) {
  if (action === "Scale" || action === "Double down") {
    return "success" as const;
  }
  if (action === "Watch") {
    return "warning" as const;
  }
  return "danger" as const;
}

function formatMetricValue(metric: MetricKey, value: number) {
  if (metric === "closeRate") {
    return `${value.toFixed(1)}%`;
  }
  if (metric === "costPerSale") {
    return `$${Math.round(value).toLocaleString()}`;
  }
  return Math.round(value).toLocaleString();
}

export function TrendsDashboard() {
  const [mounted, setMounted] = useState(false);
  const {
    dataRange,
    datePreset,
    startDate,
    endDate,
    dateRangeLabel,
    salesperson,
    leadSource,
    campaign,
  } = useDashboardFilters();
  const { leads } = useUploadedData();

  useEffect(() => {
    setMounted(true);
  }, []);

  const data = useMemo(() => {
    const sourceRows = getLeadSourceMetrics(leads, dataRange, startDate, endDate, salesperson, leadSource, campaign);
    const leaderboard = getSalesLeaderboard({
      allLeads: leads,
      range: dataRange,
      startDate,
      endDate,
      salesperson,
      leadSource,
      campaign,
    });
    const rankedLeaderboard = buildRankedLeaderboard(leaderboard);

    const totals = calculateTotals(sourceRows);

    const weightedTrendPct =
      sourceRows.length > 0
        ? sourceRows.reduce((acc, row) => acc + row.trendVsPriorPct, 0) / sourceRows.length
        : 0;

    const currentCloseRate = calculateCloseRate(totals.sold, totals.leads);
    const currentCostPerSale = calculateCostPerSale(totals.spend, totals.sold);

    const previousLeads = totals.leads / (1 + weightedTrendPct / 100 || 1);
    const previousAppointments = totals.appointments / (1 + (weightedTrendPct - 1.4) / 100 || 1);
    const previousSold = totals.sold / (1 + (weightedTrendPct - 2.1) / 100 || 1);
    const previousCloseRate = calculateCloseRate(previousSold, previousLeads);
    const previousCostPerSale = calculateCostPerSale(totals.spend * 1.05, previousSold);

    const momentumRows: MomentumRow[] = [
      {
        metric: "Leads",
        current: totals.leads,
        previous: previousLeads,
        changePct: toChangePct(totals.leads, previousLeads),
        status: getTrendSignal(toChangePct(totals.leads, previousLeads)).label,
      },
      {
        metric: "Appointments",
        current: totals.appointments,
        previous: previousAppointments,
        changePct: toChangePct(totals.appointments, previousAppointments),
        status: getTrendSignal(toChangePct(totals.appointments, previousAppointments)).label,
      },
      {
        metric: "Sold",
        current: totals.sold,
        previous: previousSold,
        changePct: toChangePct(totals.sold, previousSold),
        status: getTrendSignal(toChangePct(totals.sold, previousSold)).label,
      },
      {
        metric: "Close Rate",
        current: currentCloseRate,
        previous: previousCloseRate,
        changePct: toChangePct(currentCloseRate, previousCloseRate),
        status: getTrendSignal(toChangePct(currentCloseRate, previousCloseRate)).label,
      },
      {
        metric: "Cost Per Sale",
        current: currentCostPerSale,
        previous: previousCostPerSale,
        changePct: toChangePct(currentCostPerSale, previousCostPerSale),
        status: getTrendSignal(toChangePct(currentCostPerSale, previousCostPerSale), { inverted: true }).label,
        inverted: true,
      },
    ];

    const labels = dataRange === "Last 90 days" ? ["Month 1", "Month 2", "Month 3"] : ["Week 1", "Week 2", "Week 3"];
    const trendBase = labels.map((label, idx) => {
      const leads = sourceRows.reduce((acc, row) => acc + (row.sparkline[idx] ?? 0), 0);
      const sold = sourceRows.reduce((acc, row) => {
        const share = row.leads ? (row.sparkline[idx] ?? 0) / row.leads : 0;
        return acc + row.sold * share;
      }, 0);
      return { day: label, leads: Math.round(leads), sold: Math.round(sold) };
    });
    const trendSeries = trendBase.map((point, idx, all) => {
      const sold = point.sold;
      const leads = point.leads;
      const closeRate = calculateCloseRate(sold, leads);
      const spendModel = leads * 92 + sold * 170;
      const costPerSale = calculateCostPerSale(spendModel, sold);
      const previousPoint = idx > 0 ? all[idx - 1] : undefined;
      const periodChange = previousPoint
        ? percentChange(leads, previousPoint.leads, 0)
        : 0;

      return {
        period: point.day,
        leads,
        sold,
        closeRate: Number(closeRate.toFixed(1)),
        costPerSale: Number(costPerSale.toFixed(0)),
        periodChange: Number(periodChange.toFixed(1)),
      };
    });

    const comparisonPeriods = dataRange === "Last 90 days" ? ["Month 1", "Month 2", "Month 3"] : ["Week 1", "Week 2", "Week 3"];

    const sourceComparison = sourceRows.slice(0, 3).map((row) => ({
      name: row.source,
      values: row.sparkline.slice(0, 3),
    }));

    const sourceComparisonTrend = comparisonPeriods.map((period, index) => {
      const row: Record<string, string | number> = { period };
      sourceComparison.forEach((source) => {
        row[source.name] = source.values[index] ?? source.values[source.values.length - 1] ?? 0;
      });
      return row;
    });

    const salespersonComparison = rankedLeaderboard.slice(0, 3).map((person) => ({
      name: person.name,
      values: [
        Math.round(person.soldCount * 0.72),
        Math.round(person.soldCount * 0.88),
        person.soldCount,
      ],
    }));

    const salespersonComparisonTrend = comparisonPeriods.map((period, index) => {
      const row: Record<string, string | number> = { period };
      salespersonComparison.forEach((person) => {
        row[person.name] = person.values[index] ?? person.values[person.values.length - 1] ?? 0;
      });
      return row;
    });

    const topImprovingSource = [...sourceRows].sort((a, b) => b.trendVsPriorPct - a.trendVsPriorPct)[0];

    const topImprovingSalesperson = [...rankedLeaderboard]
      .map((entry) => {
        const currentScore = calculateLeaderboardScore(entry);
        const deltaPct = toChangePct(currentScore, entry.previousScore);
        return { name: entry.name, deltaPct };
      })
      .sort((a, b) => b.deltaPct - a.deltaPct)[0];

    const working = [
      ...sourceRows
        .filter((row) => row.trendVsPriorPct >= 6 && calculateCloseRate(row.sold, row.leads) >= 11)
        .slice(0, 2)
        .map((row) => `${row.source} is gaining momentum with stronger conversion quality.`),
      ...momentumRows
        .filter((row) => row.status === "Improving")
        .slice(0, 2)
        .map((row) => `${row.metric} is up ${row.changePct.toFixed(1)}% vs previous period.`),
    ].slice(0, 4);

    const notWorking = [
      ...sourceRows
        .filter((row) => row.trendVsPriorPct <= -3 || calculateCloseRate(row.sold, row.leads) < 10)
        .slice(0, 2)
        .map((row) => `${row.source} efficiency is weakening and needs channel review.`),
      ...momentumRows
        .filter((row) => row.status === "Declining")
        .slice(0, 2)
        .map((row) => `${row.metric} is trending down by ${Math.abs(row.changePct).toFixed(1)}%.`),
    ].slice(0, 4);

    const recommendations = [
      {
        title: "Increase spend to winning source segments",
        action: "Double down" as RecommendationAction,
        note: `Reallocate budget toward ${topImprovingSource?.source ?? "top source"} while momentum is positive.`,
      },
      {
        title: "Protect conversion quality",
        action: "Scale" as RecommendationAction,
        note: "Keep high-performing appointment pipelines active with fast follow-up windows.",
      },
      {
        title: "Monitor soft channels weekly",
        action: "Watch" as RecommendationAction,
        note: "Track declining sources for two cycles before larger budget cuts.",
      },
      {
        title: "Diagnose weak close-rate contributors",
        action: "Review" as RecommendationAction,
        note: "Audit lead quality, appointment set rate, and handoff speed by source.",
      },
      {
        title: "Coaching focus for under-trending reps",
        action: "Coach" as RecommendationAction,
        note: "Run focused scripting and objection handling sessions on low-close cohorts.",
      },
    ];

    return {
      totals,
      currentCloseRate,
      currentCostPerSale,
      momentumRows,
      trendSeries,
      sourceComparisonTrend,
      salespersonComparisonTrend,
      topImprovingSource,
      topImprovingSalesperson,
      working,
      notWorking,
      recommendations,
    };
  }, [leads, dataRange, startDate, endDate, salesperson, leadSource, campaign]);

  const executiveCards = [
    {
      label: "Leads Trend",
      value: data.momentumRows[0] ? formatMetricValue("leads", data.momentumRows[0].current) : "0",
      change: data.momentumRows[0]?.changePct ?? 0,
      isCurrency: false,
    },
    {
      label: "Appointments Trend",
      value: data.momentumRows[1] ? formatMetricValue("appointments", data.momentumRows[1].current) : "0",
      change: data.momentumRows[1]?.changePct ?? 0,
      isCurrency: false,
    },
    {
      label: "Sold Trend",
      value: data.momentumRows[2] ? formatMetricValue("sold", data.momentumRows[2].current) : "0",
      change: data.momentumRows[2]?.changePct ?? 0,
      isCurrency: false,
    },
    {
      label: "Close Rate Trend",
      value: `${data.currentCloseRate.toFixed(1)}%`,
      change: data.momentumRows[3]?.changePct ?? 0,
      isCurrency: false,
    },
    {
      label: "Cost Per Sale Trend",
      value: `$${Math.round(data.currentCostPerSale).toLocaleString()}`,
      change: data.momentumRows[4]?.changePct ?? 0,
      isCurrency: true,
      inverted: true,
    },
    {
      label: "Top Improving Source",
      value: data.topImprovingSource?.source ?? "N/A",
      change: data.topImprovingSource?.trendVsPriorPct ?? 0,
      isCurrency: false,
    },
    {
      label: "Top Improving Salesperson",
      value: data.topImprovingSalesperson?.name ?? "N/A",
      change: data.topImprovingSalesperson?.deltaPct ?? 0,
      isCurrency: false,
    },
  ];

  return (
    <div className="space-y-6">
      <section>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Trends</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Executive performance momentum across lead generation, conversion, and efficiency.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="gap-2"
              onClick={() =>
                downloadExecutiveReport({
                  allLeads: leads,
                  dataRange,
                  datePreset,
                  startDate,
                  endDate,
                  dateRangeLabel,
                  salesperson,
                  leadSource,
                  campaign,
                })
              }
            >
              <Download className="h-4 w-4" />
              Export Current Report
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="gap-2 border border-white/15"
              onClick={() =>
                downloadExecutiveReport(
                  {
                    allLeads: leads,
                    dataRange,
                    datePreset,
                    startDate,
                    endDate,
                    dateRangeLabel,
                    salesperson,
                    leadSource,
                    campaign,
                  },
                  "pdf",
                )
              }
            >
              <FileText className="h-4 w-4" />
              PDF
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {executiveCards.map((card) => {
          const signal = getTrendSignal(card.change, { inverted: card.inverted });
          const trendIcon =
            signal.direction === "neutral" ? (
              <ArrowRight className="h-4 w-4 text-slate-300" />
            ) : signal.direction === "up" ? (
              <ArrowUpRight className="h-4 w-4 text-emerald-300" />
            ) : (
              <ArrowDownRight className="h-4 w-4 text-rose-300" />
            );

          return (
            <Card key={card.label} className="bg-gradient-to-b from-white/[0.06] to-transparent">
              <CardHeader className="pb-1">
                <CardTitle>{card.label}</CardTitle>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <div>
                  <p className="text-xl font-semibold tracking-tight text-white">{card.value}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatChangePct(card.change)} vs previous period
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  {trendIcon}
                  <Badge variant={signal.badgeVariant}>
                    {signal.label}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      {data.totals.leads === 0 && (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            No trend data available for the current filters and date range. Clear one or more filters to restore analytics.
          </CardContent>
        </Card>
      )}

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Leads Over Time</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer>
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(15,23,42,0.95)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="leads" stroke="#22d3ee" strokeWidth={2.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            )}
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sold Over Time</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer>
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(15,23,42,0.95)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="sold" stroke="#818cf8" strokeWidth={2.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            )}
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Close Rate Over Time</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer>
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value) => `${Number(value ?? 0)}%`}
                    contentStyle={{
                      background: "rgba(15,23,42,0.95)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="closeRate" stroke="#34d399" strokeWidth={2.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            )}
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cost Per Sale Over Time</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer>
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value) => `$${Math.round(Number(value ?? 0)).toLocaleString()}`}
                    contentStyle={{
                      background: "rgba(15,23,42,0.95)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: 12,
                    }}
                  />
                  <Line type="monotone" dataKey="costPerSale" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 2 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            )}
            </ChartContainer>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Source Comparison Trend</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer variant="tall">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.sourceComparisonTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(15,23,42,0.95)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: 12,
                    }}
                  />
                  <Legend />
                  {Object.keys(data.sourceComparisonTrend[0] ?? {})
                    .filter((key) => key !== "period")
                    .map((key, idx) => (
                      <Line
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={["#22d3ee", "#34d399", "#a78bfa"][idx % 3]}
                        strokeWidth={2.2}
                        dot={{ r: 2 }}
                      />
                    ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            )}
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Salesperson Comparison Trend</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer variant="tall">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.salespersonComparisonTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="period" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(15,23,42,0.95)",
                      border: "1px solid rgba(148,163,184,0.2)",
                      borderRadius: 12,
                    }}
                  />
                  <Legend />
                  {Object.keys(data.salespersonComparisonTrend[0] ?? {})
                    .filter((key) => key !== "period")
                    .map((key, idx) => (
                      <Line
                        key={key}
                        type="monotone"
                        dataKey={key}
                        stroke={["#818cf8", "#f472b6", "#22d3ee"][idx % 3]}
                        strokeWidth={2.2}
                        dot={{ r: 2 }}
                      />
                    ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/5" />
            )}
            </ChartContainer>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>What&apos;s Working</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.working.length > 0 ? (
              data.working.map((item) => (
                <div key={item} className="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-100">
                  {item}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No clear positive signals yet for this filter set.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What&apos;s Not Working</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.notWorking.length > 0 ? (
              data.notWorking.map((item) => (
                <div key={item} className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">
                  {item}
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No major negative signals for this filter set.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Momentum Table</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Metric</th>
                    <th className="py-2 pr-3 font-medium">Current</th>
                    <th className="py-2 pr-3 font-medium">Previous</th>
                    <th className="py-2 pr-3 font-medium">% Change</th>
                    <th className="py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.momentumRows.map((row) => {
                    const metricKey =
                      row.metric === "Close Rate"
                        ? "closeRate"
                        : row.metric === "Cost Per Sale"
                          ? "costPerSale"
                          : (row.metric.toLowerCase() as MetricKey);
                    const signal = getTrendSignal(row.changePct, { inverted: row.inverted });

                    return (
                      <tr key={row.metric} className="border-b border-white/5">
                        <td className="py-3 pr-3 text-white">{row.metric}</td>
                        <td className="py-3 pr-3 text-slate-200">
                          {formatMetricValue(metricKey, row.current)}
                        </td>
                        <td className="py-3 pr-3 text-slate-300">
                          {formatMetricValue(metricKey, row.previous)}
                        </td>
                        <td
                          className={`py-3 pr-3 ${
                            signal.textClass
                          }`}
                        >
                          {formatChangePct(row.changePct)}
                        </td>
                        <td className="py-3">
                          <Badge variant={signal.badgeVariant}>{signal.label}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recommendations.map((rec) => (
              <div key={rec.title} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">{rec.title}</p>
                  <Badge variant={recommendationVariant(rec.action)}>{rec.action}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{rec.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
