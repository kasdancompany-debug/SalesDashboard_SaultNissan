"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import { getLeadSourceMetrics } from "@/lib/analytics-queries";
import type { LeadSourceMetric } from "@/lib/analytics-types";
import { Badge } from "@/components/ui/badge";
import { SparklineChartContainer } from "@/components/ui/chart-container";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useDashboardFilters } from "@/components/dashboard-filters-context";
import { useUploadedData } from "@/components/uploaded-data-context";
import { formatChangePct, getTrendSignal } from "@/lib/trend-utils";
import {
  calculateCloseRate,
  calculateCostPerAppointment,
  calculateCostPerLead,
  calculateCostPerSale,
  determineSourceStatus,
} from "@/lib/business-metrics";

type SortableColumn =
  | "source"
  | "leads"
  | "appointments"
  | "sold"
  | "closeRate"
  | "spend"
  | "cpl"
  | "cpa"
  | "cps"
  | "monthlyAverage90d"
  | "trendVsPriorPct";

function computeMetrics(row: LeadSourceMetric) {
  const closeRate = calculateCloseRate(row.sold, row.leads);
  const cpl = calculateCostPerLead(row.spend, row.leads);
  const cpa = calculateCostPerAppointment(row.spend, row.appointments);
  const cps = calculateCostPerSale(row.spend, row.sold);
  return { closeRate, cpl, cpa, cps };
}

function getStatusVariant(status: LeadSourceMetric["status"]) {
  if (status === "Scale") return "success";
  if (status === "Watch") return "warning";
  return "danger";
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

export function LeadSourcesDashboard() {
  const { dataRange, startDate, endDate, salesperson, leadSource, campaign, setSalesperson } =
    useDashboardFilters();
  const { leads } = useUploadedData();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortableColumn>("closeRate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const rows = useMemo(() => {
    const lowerSearch = search.toLowerCase();

    const filtered = getLeadSourceMetrics(
      leads,
      dataRange,
      startDate,
      endDate,
      salesperson,
      leadSource,
      campaign,
    ).filter(
      (item) => {
      const searchPass = item.source.toLowerCase().includes(lowerSearch);
      return searchPass;
    },
    );

    return filtered.sort((a, b) => {
      const aMetrics = computeMetrics(a);
      const bMetrics = computeMetrics(b);

      const valueFor = (row: LeadSourceMetric, metrics: ReturnType<typeof computeMetrics>) => {
        switch (sortBy) {
          case "source":
            return row.source.toLowerCase();
          case "leads":
            return row.leads;
          case "appointments":
            return row.appointments;
          case "sold":
            return row.sold;
          case "closeRate":
            return metrics.closeRate;
          case "spend":
            return row.spend;
          case "cpl":
            return metrics.cpl;
          case "cpa":
            return metrics.cpa;
          case "cps":
            return metrics.cps;
          case "monthlyAverage90d":
            return row.monthlyAverage90d;
          case "trendVsPriorPct":
            return row.trendVsPriorPct;
          default:
            return row.source.toLowerCase();
        }
      };

      const aValue = valueFor(a, aMetrics);
      const bValue = valueFor(b, bMetrics);
      const modifier = sortDirection === "asc" ? 1 : -1;

      if (typeof aValue === "string" && typeof bValue === "string") {
        return aValue.localeCompare(bValue) * modifier;
      }
      return (((aValue as number) - (bValue as number)) as number) * modifier;
    });
  }, [leads, dataRange, startDate, endDate, salesperson, leadSource, campaign, search, sortBy, sortDirection]);

  const summary = useMemo(() => {
    if (!rows.length) return null;

    const withMetrics = rows.map((row) => ({ row, metrics: computeMetrics(row) }));
    const bestClose = withMetrics.reduce((best, current) =>
      current.metrics.closeRate > best.metrics.closeRate ? current : best,
    );
    const bestCps = withMetrics.reduce((best, current) =>
      current.metrics.cps < best.metrics.cps ? current : best,
    );
    const worstEfficiency = withMetrics.reduce((worst, current) =>
      current.metrics.cpl > worst.metrics.cpl ? current : worst,
    );
    const highestVolume = withMetrics.reduce((top, current) =>
      current.row.leads > top.row.leads ? current : top,
    );

    return { bestClose, bestCps, worstEfficiency, highestVolume };
  }, [rows]);

  const rangeRows = useMemo(
    () =>
      getLeadSourceMetrics(
        leads,
        dataRange,
        startDate,
        endDate,
        "All Salespeople",
        "All Lead Sources",
        "All Campaigns",
      ),
    [leads, dataRange, startDate, endDate],
  );
  const uniqueSalespeople = useMemo(() => {
    const names = new Set(rangeRows.map((x) => x.salesperson));
    if (salesperson && salesperson !== "All Salespeople") {
      names.add(salesperson);
    }
    const rest = [...names].sort();
    return ["All Salespeople", ...rest];
  }, [rangeRows, salesperson]);

  const onSort = (col: SortableColumn) => {
    if (sortBy === col) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }
    setSortBy(col);
    setSortDirection("desc");
  };

  const headerButton = (label: string, col: SortableColumn) => (
    <button
      className="inline-flex items-center gap-1 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-white"
      onClick={() => onSort(col)}
      type="button"
    >
      {label}
      {sortBy === col ? (
        sortDirection === "asc" ? (
          <ArrowUp className="h-3.5 w-3.5" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
      )}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 pb-10">
      <div className="rounded-2xl border border-cyan-100/10 bg-hero-gradient p-6">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80">Source Intelligence</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Lead Sources</h2>
        <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
          Identify where to scale budget, what to monitor, and which channels to cut based on
          conversion quality and spend efficiency.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search source..."
            className="h-10 rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none transition focus:border-primary/70"
          />
          <Select
            options={uniqueSalespeople}
            value={uniqueSalespeople.includes(salesperson) ? salesperson : "All Salespeople"}
            onChange={(e) => setSalesperson(e.target.value)}
          />
        </CardContent>
      </Card>

      {summary && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle>Best by Close Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{summary.bestClose.row.source}</p>
              <p className="text-sm text-emerald-300">{formatPercent(summary.bestClose.metrics.closeRate)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Best by Cost Per Sale</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{summary.bestCps.row.source}</p>
              <p className="text-sm text-emerald-300">{formatCurrency(summary.bestCps.metrics.cps)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Worst Spend Efficiency</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{summary.worstEfficiency.row.source}</p>
              <p className="text-sm text-rose-300">{formatCurrency(summary.worstEfficiency.metrics.cpl)} CPL</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Highest Volume Source</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-lg font-semibold">{summary.highestVolume.row.source}</p>
              <p className="text-sm text-cyan-300">{summary.highestVolume.row.leads.toLocaleString()} leads</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        {rows.length === 0 ? (
          <Card className="xl:col-span-3">
            <CardContent className="pt-6 text-sm text-muted-foreground">
              No source data matches this filter combination. Try widening date range or clearing one of salesperson/source/campaign filters.
            </CardContent>
          </Card>
        ) : rows.map((row) => {
          const metrics = computeMetrics(row);
          const sourceStatus = determineSourceStatus(metrics.closeRate, metrics.cpl);
          const signal = getTrendSignal(row.trendVsPriorPct);
          return (
            <Card key={row.id} className="transition hover:-translate-y-0.5">
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-xs">Source</CardTitle>
                  <p className="mt-1 text-base font-semibold">{row.source}</p>
                </div>
                <Badge variant={getStatusVariant(sourceStatus)}>
                  {sourceStatus}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p className="text-muted-foreground">Leads</p>
                  <p className="text-right">{row.leads.toLocaleString()}</p>
                  <p className="text-muted-foreground">Close Rate</p>
                  <p className={cn("text-right", metrics.closeRate >= 7 ? "text-emerald-300" : "text-rose-300")}>
                    {formatPercent(metrics.closeRate)}
                  </p>
                  <p className="text-muted-foreground">Cost / Sale</p>
                  <p className={cn("text-right", metrics.cps <= 1400 ? "text-emerald-300" : "text-amber-300")}>
                    {formatCurrency(metrics.cps)}
                  </p>
                </div>
                <SparklineChartContainer>
                  {mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={row.sparkline.map((v, i) => ({ i, v }))} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                        <Line
                          type="monotone"
                          dataKey="v"
                          stroke={
                            signal.direction === "up"
                              ? "#34d399"
                              : signal.direction === "down"
                                ? "#fb7185"
                                : "#94a3b8"
                          }
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full w-full animate-pulse rounded-md bg-white/5" />
                  )}
                </SparklineChartContainer>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Trend vs previous</span>
                  <span className={cn("inline-flex items-center gap-1", signal.textClass)}>
                    {signal.direction === "up" ? (
                      <TrendingUp className="h-3.5 w-3.5" />
                    ) : signal.direction === "down" ? (
                      <TrendingDown className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    )}
                    {formatChangePct(row.trendVsPriorPct)} {signal.label}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lead Source Performance Table</CardTitle>
        </CardHeader>
        <CardContent className="w-full min-w-0">
          <table className="w-full min-w-[1300px] text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="py-3 text-left">{headerButton("Source", "source")}</th>
                <th className="py-3 text-right">{headerButton("Leads", "leads")}</th>
                <th className="py-3 text-right">{headerButton("Appointments", "appointments")}</th>
                <th className="py-3 text-right">{headerButton("Sold", "sold")}</th>
                <th className="py-3 text-right">{headerButton("Close Rate", "closeRate")}</th>
                <th className="py-3 text-right">{headerButton("Spend", "spend")}</th>
                <th className="py-3 text-right">{headerButton("Cost/Lead", "cpl")}</th>
                <th className="py-3 text-right">{headerButton("Cost/Appt", "cpa")}</th>
                <th className="py-3 text-right">{headerButton("Cost/Sale", "cps")}</th>
                <th className="py-3 text-right">{headerButton("90d Avg", "monthlyAverage90d")}</th>
                <th className="py-3 text-right">{headerButton("Trend", "trendVsPriorPct")}</th>
                <th className="py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const m = computeMetrics(row);
                const sourceStatus = determineSourceStatus(m.closeRate, m.cpl);
                const signal = getTrendSignal(row.trendVsPriorPct);
                return (
                  <tr key={`${row.id}-row`} className="border-b border-white/5 hover:bg-white/[0.03]">
                    <td className="py-3">
                      <div className="font-medium">{row.source}</div>
                      <div className="text-xs text-muted-foreground">
                        {row.salesperson}
                      </div>
                    </td>
                    <td className="py-3 text-right">{row.leads.toLocaleString()}</td>
                    <td className="py-3 text-right">{row.appointments.toLocaleString()}</td>
                    <td className="py-3 text-right">{row.sold.toLocaleString()}</td>
                    <td className={cn("py-3 text-right", m.closeRate >= 7 ? "text-emerald-300" : "text-rose-300")}>
                      {formatPercent(m.closeRate)}
                    </td>
                    <td className="py-3 text-right">{formatCurrency(row.spend)}</td>
                    <td className={cn("py-3 text-right", m.cpl <= 100 ? "text-emerald-300" : "text-amber-300")}>
                      {formatCurrency(m.cpl)}
                    </td>
                    <td className={cn("py-3 text-right", m.cpa <= 300 ? "text-emerald-300" : "text-amber-300")}>
                      {formatCurrency(m.cpa)}
                    </td>
                    <td className={cn("py-3 text-right", m.cps <= 1500 ? "text-emerald-300" : "text-rose-300")}>
                      {formatCurrency(m.cps)}
                    </td>
                    <td className="py-3 text-right">{row.monthlyAverage90d.toFixed(1)}</td>
                    <td
                      className={cn(
                        "py-3 text-right inline-flex w-full justify-end items-center gap-1",
                        signal.textClass,
                      )}
                    >
                      {signal.direction === "up" ? (
                        <TrendingUp className="h-4 w-4" />
                      ) : signal.direction === "down" ? (
                        <TrendingDown className="h-4 w-4" />
                      ) : (
                        <ArrowUpDown className="h-4 w-4" />
                      )}
                      {formatChangePct(row.trendVsPriorPct)} {signal.label}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end">
                        <Badge variant={getStatusVariant(sourceStatus)}>
                          {sourceStatus}
                        </Badge>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
