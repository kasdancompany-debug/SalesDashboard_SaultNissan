"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getOverviewData } from "@/lib/analytics-queries";
import { Badge } from "@/components/ui/badge";
import { ChartContainer } from "@/components/ui/chart-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardFilters } from "@/components/dashboard-filters-context";
import { useUploadedData } from "@/components/uploaded-data-context";
import { formatChangePct, getTrendSignal } from "@/lib/trend-utils";
import { calculateCloseRate, calculateCostPerLead } from "@/lib/business-metrics";

export function OverviewDashboard() {
  const { dataRange, startDate, endDate, salesperson, leadSource, campaign } = useDashboardFilters();
  const { leads, hydrated } = useUploadedData();
  const data = useMemo(
    () =>
      getOverviewData(leads, dataRange, startDate, endDate, salesperson, leadSource, campaign),
    [leads, dataRange, startDate, endDate, salesperson, leadSource, campaign],
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="space-y-6">
      {hydrated && leads.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Upload a CSV above to populate the overview. All metrics come from your file and the selected date range.
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.kpis.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.04 }}
          >
            <Card className="hover:-translate-y-0.5 transition-transform duration-300">
              <CardHeader className="flex flex-row items-center justify-between pb-0">
                <CardTitle>{kpi.label}</CardTitle>
                <Badge variant={getTrendSignal(kpi.changePct, { inverted: kpi.inverted }).badgeVariant}>
                  {formatChangePct(kpi.changePct)}
                </Badge>
              </CardHeader>
              <CardContent className="flex items-end justify-between">
                <p className="text-3xl font-semibold tracking-tight">{kpi.value}</p>
                {(() => {
                  const trend = getTrendSignal(kpi.changePct, { inverted: kpi.inverted });
                  if (trend.direction === "up") {
                    return <ArrowUpRight className="h-4 w-4 text-emerald-300" />;
                  }
                  if (trend.direction === "down") {
                    return <ArrowDownRight className="h-4 w-4 text-rose-300" />;
                  }
                  return <ArrowRight className="h-4 w-4 text-slate-300" />;
                })()}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Top Source</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{data.topSource?.source ?? "N/A"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.topSource?.leads ?? 0} leads |{" "}
              {data.topSource
                ? calculateCloseRate(data.topSource.sold, data.topSource.leads).toFixed(1)
                : "0.0"}
              % close rate
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Weakest Source</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{data.weakestSource?.source ?? "N/A"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              High CPL ($
              {data.weakestSource
                ? Math.round(calculateCostPerLead(data.weakestSource.spend, data.weakestSource.leads))
                : 0}
              )
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Top Salesperson</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-semibold">{data.leaderboard[0]?.name ?? "N/A"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.leaderboard[0]?.soldCount ?? 0} sold |{" "}
              {data.leaderboard[0]?.closeRate?.toFixed(1) ?? "0.0"}% close rate
            </p>
          </CardContent>
        </Card>
      </div>

      {data.kpis.every((kpi) => kpi.value === "0" || kpi.value === "$0" || kpi.value === "0.0%") && (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">
            No overview data for this filter combination. Try clearing salesperson, source, or campaign filters.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>90-Day Trend</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer>
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.trend} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(15,23,42,0.95)",
                        border: "1px solid rgba(148,163,184,0.2)",
                        borderRadius: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="leads"
                      stroke="#22d3ee"
                      strokeWidth={2.5}
                      dot={false}
                      isAnimationActive={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="sold"
                      stroke="#818cf8"
                      strokeWidth={2.5}
                      dot={false}
                      isAnimationActive={false}
                    />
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
            <CardTitle>Recommendations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recommendationItems.map((item) => (
              <div key={item.source} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">{item.source}</p>
                  <Badge
                    variant={
                      item.status === "Scale"
                        ? "success"
                        : item.status === "Watch"
                          ? "warning"
                          : "danger"
                    }
                  >
                    {item.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{item.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Lead Source Performance</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0 pt-0">
            <ChartContainer>
              {mounted ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.sourcePerformance} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(15,23,42,0.95)",
                        border: "1px solid rgba(148,163,184,0.2)",
                        borderRadius: 12,
                      }}
                    />
                    <Bar dataKey="leads" radius={[8, 8, 0, 0]} fill="#06b6d4" isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full animate-pulse rounded-xl bg-white/5" />
              )}
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader>
            <CardTitle>Leaderboard Preview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.leaderboard.map((person, idx) => (
              <div
                key={person.name}
                className="grid grid-cols-[40px_1fr_90px_90px] items-center rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm"
              >
                <span className="text-muted-foreground">#{idx + 1}</span>
                <span>{person.name}</span>
                <span className="text-right">{person.soldCount} sold</span>
                <span className="text-right text-muted-foreground">
                  {person.closeRate.toFixed(1)}%
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
