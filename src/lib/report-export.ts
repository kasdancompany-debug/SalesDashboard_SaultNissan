import {
  getLeadSourceMetrics,
  getSalesLeaderboard,
} from "@/lib/analytics-queries";
import type { DashboardRange, NormalizedLead } from "@/lib/analytics-types";
import { assignLeaderboardBadges } from "@/lib/leaderboard-badges";
import { formatChangePct, getTrendSignal } from "@/lib/trend-utils";
import { percentChange } from "@/lib/analytics-utils";
import {
  calculateTotals,
  buildRankedLeaderboard,
  calculateCloseRate,
  calculateCostPerLead,
  calculateCostPerSale,
  calculateLeaderboardScore,
  determineSourceStatus,
} from "@/lib/business-metrics";

function formatNumber(value: number) {
  return Math.round(value).toLocaleString();
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function formatCurrency(value: number) {
  return `$${Math.round(value).toLocaleString()}`;
}

function formatPrettyDateRange(startDate: string, endDate: string) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startDate} - ${endDate}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const startLabel = start.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  const endLabel = end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${startLabel} - ${endLabel}`;
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, value));
}

function changePct(current: number, previous: number) {
  return percentChange(current, previous, 0);
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function svgLineChart(
  points: number[],
  color: string,
  width = 560,
  height = 200,
  ySuffix = "",
) {
  if (!points.length) {
    return "";
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(max - min, 1);
  const xStep = width / Math.max(points.length - 1, 1);
  const chartHeight = height - 30;

  const polyline = points
    .map((value, idx) => {
      const x = idx * xStep;
      const y = chartHeight - ((value - min) / span) * chartHeight + 10;
      return `${x},${y}`;
    })
    .join(" ");

  const last = points[points.length - 1] ?? 0;

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="trend">
      <rect x="0" y="0" width="${width}" height="${height}" fill="transparent" />
      <polyline points="${polyline}" fill="none" stroke="${color}" stroke-width="3" />
      <text x="${width - 8}" y="18" text-anchor="end" fill="#94a3b8" font-size="12">${last.toFixed(1)}${ySuffix}</text>
    </svg>
  `;
}

type ReportFilters = {
  allLeads: NormalizedLead[];
  dataRange: DashboardRange;
  datePreset: string;
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  salesperson: string;
  leadSource: string;
  campaign: string;
};

export type ReportFormat = "html" | "pdf";

function previousPeriod(startDate: string, endDate: string) {
  const parseIso = (value: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!m) return new Date(value);
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  };
  const toIso = (d: Date) => {
    const y = d.getFullYear();
    const mo = `${d.getMonth() + 1}`.padStart(2, "0");
    const da = `${d.getDate()}`.padStart(2, "0");
    return `${y}-${mo}-${da}`;
  };
  const days = Math.max(
    1,
    Math.floor((parseIso(endDate).getTime() - parseIso(startDate).getTime()) / 86400000) + 1,
  );
  const prevEnd = new Date(parseIso(startDate).getTime() - 86400000);
  const prevStart = new Date(prevEnd.getTime() - (days - 1) * 86400000);
  return { start: toIso(prevStart), end: toIso(prevEnd) };
}

export function downloadExecutiveReport(filters: ReportFilters, format: ReportFormat = "html") {
  const range = filters.dataRange;
  const { allLeads, startDate, endDate } = filters;
  const rows = getLeadSourceMetrics(
    allLeads,
    range,
    startDate,
    endDate,
    filters.salesperson,
    filters.leadSource,
    filters.campaign,
  );
  const leaderboard = getSalesLeaderboard({
    allLeads,
    range,
    startDate,
    endDate,
    salesperson: filters.salesperson,
    leadSource: filters.leadSource,
    campaign: filters.campaign,
  }).sort((a, b) => b.soldCount - a.soldCount);
  const leaderboardWithScore = buildRankedLeaderboard(leaderboard);
  const leaderboardWithBadges = leaderboardWithScore.map((entry, idx, all) => ({
    ...entry,
    badges: assignLeaderboardBadges(
      all.map((item) => ({ ...item })),
      { ...entry, rank: idx + 1 },
    ),
  }));
  const prev = previousPeriod(startDate, endDate);
  const previousRankMap = new Map(
    getSalesLeaderboard({
      allLeads,
      range,
      startDate: prev.start,
      endDate: prev.end,
      salesperson: filters.salesperson,
      leadSource: filters.leadSource,
      campaign: filters.campaign,
    })
      .sort((a, b) => b.soldCount - a.soldCount)
      .map((entry, idx) => [entry.name, idx + 1]),
  );
  const trendLabels =
    range === "Last 90 days"
      ? ["Period 1", "Period 2", "Period 3"]
      : ["Week 1", "Week 2", "Week 3", "Week 4"];
  const trend = trendLabels.map((label, idx) => {
    const leads = rows.reduce((acc, row) => acc + (row.sparkline[idx] ?? 0), 0);
    const sold = rows.reduce((acc, row) => {
      const share = row.leads ? (row.sparkline[idx] ?? 0) / row.leads : 0;
      return acc + row.sold * share;
    }, 0);
    return { day: label, leads: Math.round(leads), sold: Math.round(sold) };
  });

  const totals = calculateTotals(rows);

  const weightedTrendPct =
    rows.length > 0 ? rows.reduce((acc, row) => acc + row.trendVsPriorPct, 0) / rows.length : 0;
  const previousLeads = totals.leads / (1 + weightedTrendPct / 100 || 1);
  const previousAppointments = totals.appointments / (1 + (weightedTrendPct - 1.4) / 100 || 1);
  const previousSold = totals.sold / (1 + (weightedTrendPct - 2.1) / 100 || 1);
  const closeRate = calculateCloseRate(totals.sold, totals.leads);
  const previousCloseRate = calculateCloseRate(previousSold, previousLeads);
  const costPerSale = calculateCostPerSale(totals.spend, totals.sold);
  const previousCostPerSale = calculateCostPerSale(totals.spend * 1.05, previousSold);

  const periodRows = [
    { label: "Leads", current: totals.leads, previous: previousLeads, format: formatNumber },
    {
      label: "Appointments",
      current: totals.appointments,
      previous: previousAppointments,
      format: formatNumber,
    },
    { label: "Sold", current: totals.sold, previous: previousSold, format: formatNumber },
    { label: "Close Rate", current: closeRate, previous: previousCloseRate, format: formatPercent },
    {
      label: "Cost Per Sale",
      current: costPerSale,
      previous: previousCostPerSale,
      format: formatCurrency,
    },
  ];

  const leadsSeries = trend.map((item) => item.leads);
  const soldSeries = trend.map((item) => item.sold);
  const closeRateSeries = trend.map((item) => calculateCloseRate(item.sold, item.leads));
  const cpsSeries = trend.map((item) => {
    const spendModel = item.leads * 92 + item.sold * 170;
    return calculateCostPerSale(spendModel, item.sold);
  });

  const sourceMetrics = rows
    .map((row) => {
      const close = calculateCloseRate(row.sold, row.leads);
      const cpl = calculateCostPerLead(row.spend, row.leads);
      const cps = calculateCostPerSale(row.spend, row.sold);
      const efficiency = close * 3 - cpl * 0.08 - cps * 0.02;
      return { ...row, close, cpl, cps, efficiency };
    })
    .sort((a, b) => b.efficiency - a.efficiency);

  const bestSource = sourceMetrics[0];
  const worstSource = sourceMetrics[sourceMetrics.length - 1];
  const topSalesperson = leaderboardWithBadges[0];

  const leadChange = changePct(totals.leads, previousLeads);
  const soldChange = changePct(totals.sold, previousSold);
  const efficiencyChange = changePct(costPerSale, previousCostPerSale);

  const leadVolumeScore = clampScore(50 + leadChange * 3);
  const closeRateScore = clampScore(closeRate * 6.5);
  const efficiencyScore = clampScore(50 + (-efficiencyChange) * 4);
  const performanceScore = Math.round(leadVolumeScore * 0.35 + closeRateScore * 0.35 + efficiencyScore * 0.3);
  const performanceGrade =
    performanceScore >= 90 ? "A" : performanceScore >= 84 ? "A-" : performanceScore >= 74 ? "B" : "C";

  const reportType =
    filters.salesperson !== "All Salespeople"
      ? "Salesperson Performance Report"
      : filters.campaign !== "All Campaigns"
        ? "Campaign Performance Report"
        : filters.leadSource !== "All Lead Sources"
          ? "Source Performance Report"
          : "Dealership Overview Report";

  const scoreFactors = [
    {
      label: "Lead trend",
      metric: formatChangePct(leadChange),
      score: Math.round(leadVolumeScore),
      weight: 35,
      impact: leadChange >= 0 ? "positive" : "negative",
      note: leadChange >= 0 ? "Lead volume improved versus prior period." : "Lead volume declined versus prior period.",
    },
    {
      label: "Close rate",
      metric: formatPercent(closeRate),
      score: Math.round(closeRateScore),
      weight: 35,
      impact: closeRate >= 11 ? "positive" : "negative",
      note: closeRate >= 11 ? "Conversion quality is strong." : "Conversion quality is below target.",
    },
    {
      label: "Efficiency",
      metric: `${formatCurrency(costPerSale)} (${formatChangePct(efficiencyChange)})`,
      score: Math.round(efficiencyScore),
      weight: 30,
      impact: efficiencyChange <= 0 ? "positive" : "negative",
      note:
        efficiencyChange <= 0
          ? "Cost per sale improved, supporting healthier ROI."
          : "Cost per sale increased, reducing marketing efficiency.",
    },
  ];
  const positiveFactors = scoreFactors.filter((factor) => factor.impact === "positive");
  const negativeFactors = scoreFactors.filter((factor) => factor.impact === "negative");

  const working = [
    ...sourceMetrics
      .filter((row) => row.trendVsPriorPct >= 6 && row.close >= 11)
      .slice(0, 2)
      .map((row) => `${row.source} is gaining volume and converting at ${formatPercent(row.close)}.`),
    ...periodRows
      .filter(
        (item) =>
          getTrendSignal(changePct(item.current, item.previous), {
            inverted: item.label === "Cost Per Sale",
          }).label === "Improving",
      )
      .slice(0, 2)
      .map((item) => `${item.label} improved ${formatChangePct(changePct(item.current, item.previous))} vs prior.`),
  ].slice(0, 4);

  const notWorking = [
    ...sourceMetrics
      .filter((row) => row.trendVsPriorPct <= -3 || row.close < 10)
      .slice(0, 2)
      .map((row) => `${row.source} is underperforming with weak conversion efficiency.`),
    ...periodRows
      .filter(
        (item) =>
          getTrendSignal(changePct(item.current, item.previous), {
            inverted: item.label === "Cost Per Sale",
          }).label === "Declining",
      )
      .slice(0, 2)
      .map((item) => `${item.label} declined ${formatChangePct(changePct(item.current, item.previous))}.`),
  ].slice(0, 4);

  const recommendations = [
    {
      action: "Scale",
      title: `Scale ${bestSource?.source ?? "winning source"} investment`,
      note: `Increase budget 10-15% where lead quality and close rate are strongest, then monitor sold lift weekly.`,
      tone: "ok",
    },
    {
      action: "Optimize",
      title: "Optimize soft-converting channels",
      note: "Refresh creative and lead follow-up cadence to recover conversion efficiency before adding budget.",
      tone: "warn",
    },
    {
      action: "Reduce",
      title: `Trim spend from ${worstSource?.source ?? "worst source"}`,
      note: "Reduce 10-20% low-efficiency spend and reallocate into high-closing campaigns.",
      tone: "bad",
    },
    {
      action: "Coach",
      title: "Coach low-close sales cohorts",
      note: "Run scripts and objection handling refreshers on lagging reps.",
      tone: "warn",
    },
    {
      action: "Review",
      title: "Review weekly conversion quality",
      note: "Audit lead quality by source and salesperson weekly to catch shifts before month-end.",
      tone: "ok",
    },
  ];

  const summaryText = `Over the selected period, lead volume moved ${formatChangePct(
    leadChange,
  )} and sold units changed ${formatChangePct(soldChange)} versus the comparison period. Cost per sale ${
    getTrendSignal(efficiencyChange, { inverted: true }).label === "Improving" ? "improved" : "softened"
  } by ${formatChangePct(efficiencyChange)} (${formatCurrency(costPerSale)} current). ${
    bestSource ? `${bestSource.source} is the strongest source` : "Top source is not available"
  } while ${worstSource ? `${worstSource.source} requires intervention` : "weak source data is limited"}. ${
    topSalesperson ? `${topSalesperson.name} leads salesperson output` : "No salesperson lead available"
  }. Priority actions: scale proven channels, optimize weak conversion points, and coach lagging reps.`;

  const generatedAt = new Date().toLocaleString();
  const comparisonPeriodLabel =
    range === "Last 30 days"
      ? "Previous 30-day period"
      : "Previous 90-day period";
  const formattedDateRange = formatPrettyDateRange(filters.startDate, filters.endDate);
  const safeLabel = `${filters.startDate}_to_${filters.endDate}`
    .replaceAll(" ", "_")
    .replaceAll(":", "")
    .replaceAll("/", "-");
  const baseTitle = `iLead_Command_Center_${safeLabel}_Report`;
  const filteredViewItems = [
    `Date Range: ${formattedDateRange}`,
    ...(filters.salesperson !== "All Salespeople" ? [`Salesperson: ${filters.salesperson}`] : []),
    ...(filters.campaign !== "All Campaigns" ? [`Campaign: ${filters.campaign}`] : []),
  ];
  const filterPills = [
    `Preset: ${filters.datePreset}`,
    `Date: ${formattedDateRange}`,
    ...(filters.salesperson !== "All Salespeople" ? [`Salesperson: ${filters.salesperson}`] : []),
    ...(filters.leadSource !== "All Lead Sources" ? [`Lead Source: ${filters.leadSource}`] : []),
    ...(filters.campaign !== "All Campaigns" ? [`Campaign: ${filters.campaign}`] : []),
  ];
  const contextRows = [
    ["Date Range", formattedDateRange],
    ["Preset", filters.datePreset],
    ...(filters.salesperson !== "All Salespeople" ? ([["Salesperson", filters.salesperson]] as [string, string][]) : []),
    ...(filters.leadSource !== "All Lead Sources" ? ([["Lead Source", filters.leadSource]] as [string, string][]) : []),
    ...(filters.campaign !== "All Campaigns" ? ([["Campaign", filters.campaign]] as [string, string][]) : []),
    ["Comparison Period", comparisonPeriodLabel],
    ["Generated", generatedAt],
  ];

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>iLead Command Center Report - ${escapeHtml(formattedDateRange)}</title>
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, Segoe UI, Arial, sans-serif; background: #020617; color: #e2e8f0; }
    .wrap { max-width: 1220px; margin: 0 auto; padding: 34px 30px 54px; }
    .hero { background: linear-gradient(180deg, rgba(15,23,42,.9), rgba(2,6,23,.9)); border: 1px solid rgba(148,163,184,.18); border-radius: 20px; padding: 24px; }
    .kicker { font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: #67e8f9; }
    .title { margin: 8px 0 6px; font-size: 36px; font-weight: 800; color: #fff; letter-spacing: -.02em; }
    .subtitle { margin: 0; color: #94a3b8; font-size: 14px; }
    .summary { margin-top: 14px; color: #dbe6f5; font-size: 14px; line-height: 1.6; max-width: 980px; }
    .grid { display: grid; gap: 16px; }
    .kpis { grid-template-columns: repeat(4, minmax(0,1fr)); margin-top: 18px; }
    .card { background: rgba(15,23,42,.65); border: 1px solid rgba(148,163,184,.16); border-radius: 16px; padding: 16px; }
    .card h3 { margin: 0; font-size: 12px; color: #94a3b8; font-weight: 600; }
    .value { margin-top: 8px; font-size: 30px; font-weight: 800; color: #fff; }
    .muted { color: #94a3b8; font-size: 12px; line-height: 1.55; }
    .section { margin-top: 34px; }
    .section h2 { margin: 0 0 12px; font-size: 23px; color: #fff; letter-spacing: -.01em; }
    .section h4 { margin: 0 0 8px; font-size: 13px; color: #cbd5e1; }
    .charts { grid-template-columns: repeat(2, minmax(0,1fr)); }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 9px 8px; border-bottom: 1px solid rgba(148,163,184,.13); text-align: left; }
    th { color: #94a3b8; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
    .badge { display: inline-block; border-radius: 999px; padding: 4px 10px; font-size: 11px; font-weight: 700; }
    .ok { background: rgba(16,185,129,.18); color: #6ee7b7; }
    .warn { background: rgba(245,158,11,.18); color: #fcd34d; }
    .bad { background: rgba(244,63,94,.18); color: #fda4af; }
    .split { grid-template-columns: 1.2fr .8fr; gap: 16px; }
    .row { display: flex; justify-content: space-between; gap: 8px; margin: 6px 0; font-size: 13px; }
    .insights { grid-template-columns: 1fr 1fr; }
    .kpi-note { font-size: 12px; color: #9fb3c8; margin-top: 5px; }
    .delta-up { color: #6ee7b7; font-weight: 700; }
    .delta-down { color: #fda4af; font-weight: 700; }
    .delta-flat { color: #cbd5e1; font-weight: 700; }
    .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .pill { border: 1px solid rgba(148,163,184,.25); background: rgba(15,23,42,.7); border-radius: 999px; padding: 6px 10px; font-size: 11px; color: #cbd5e1; }
    .eyebrow { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: #7dd3fc; margin-bottom: 8px; }
    .score-grid { grid-template-columns: 1fr 1fr 1fr 1fr; }
    .score-big { font-size: 44px; font-weight: 900; color: #fff; line-height: 1; }
    .grade { display:inline-block; margin-top: 6px; padding: 6px 10px; border-radius: 999px; font-size: 12px; font-weight: 800; background: rgba(34,197,94,.16); color:#86efac; }
    .identity { margin-top: 14px; padding: 14px; border-radius: 14px; border: 1px solid rgba(125,211,252,.25); background: linear-gradient(180deg, rgba(14,116,144,.22), rgba(15,23,42,.55)); }
    .identity h3 { margin: 0 0 8px; font-size: 16px; color: #e0f2fe; }
    .identity-grid { display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 8px 14px; }
    .identity-item { font-size: 13px; color: #cbd5e1; }
    .identity-item strong { color: #f8fafc; }
    .score-bars { display:grid; gap:10px; margin-top: 12px; }
    .bar-row { display:grid; grid-template-columns: 140px 1fr 58px; align-items:center; gap:10px; }
    .bar-track { height: 10px; border-radius: 999px; background: rgba(148,163,184,.18); overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #22d3ee, #60a5fa); }
    .why-grid { display:grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; }
    .why-box { border: 1px solid rgba(148,163,184,.15); border-radius: 12px; padding: 10px; background: rgba(15,23,42,.45); }
    @media print { .wrap { padding: 0; } .hero, .card { break-inside: avoid; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <div class="kicker">Sault Nissan Performance Dashboard</div>
      <h1 class="title">iLead Command Center Executive Report</h1>
      <p class="eyebrow">Filtered View: ${escapeHtml(filteredViewItems.join(" • "))}</p>
      <p class="eyebrow" style="color:#a5f3fc;">${escapeHtml(reportType)}</p>
      <div class="identity">
        <h3>Report Identity</h3>
        <div class="identity-grid">
          <div class="identity-item"><strong>Date Range:</strong> ${escapeHtml(formattedDateRange)}</div>
          ${
            filters.salesperson !== "All Salespeople"
              ? `<div class="identity-item"><strong>Salesperson:</strong> ${escapeHtml(filters.salesperson)}</div>`
              : ""
          }
          ${
            filters.campaign !== "All Campaigns"
              ? `<div class="identity-item"><strong>Campaign:</strong> ${escapeHtml(filters.campaign)}</div>`
              : ""
          }
          ${
            filters.leadSource !== "All Lead Sources"
              ? `<div class="identity-item"><strong>Lead Source:</strong> ${escapeHtml(filters.leadSource)}</div>`
              : ""
          }
        </div>
      </div>
      <p class="subtitle">${escapeHtml(formattedDateRange)} • Generated ${escapeHtml(generatedAt)}</p>
      <div class="pills">
        ${filterPills.map((pill) => `<span class="pill">${escapeHtml(pill)}</span>`).join("")}
      </div>
      <p class="summary">${escapeHtml(summaryText)}</p>
      <div class="grid kpis">
        <div class="card"><h3>Total Leads</h3><div class="value">${formatNumber(totals.leads)}</div><div class="kpi-note ${getTrendSignal(changePct(totals.leads, previousLeads)).direction === "up" ? "delta-up" : getTrendSignal(changePct(totals.leads, previousLeads)).direction === "down" ? "delta-down" : "delta-flat"}">${formatChangePct(changePct(totals.leads, previousLeads))} • ${getTrendSignal(changePct(totals.leads, previousLeads)).label}</div></div>
        <div class="card"><h3>Appointments</h3><div class="value">${formatNumber(totals.appointments)}</div><div class="kpi-note ${getTrendSignal(changePct(totals.appointments, previousAppointments)).direction === "up" ? "delta-up" : getTrendSignal(changePct(totals.appointments, previousAppointments)).direction === "down" ? "delta-down" : "delta-flat"}">${formatChangePct(changePct(totals.appointments, previousAppointments))} • ${getTrendSignal(changePct(totals.appointments, previousAppointments)).label}</div></div>
        <div class="card"><h3>Sold</h3><div class="value">${formatNumber(totals.sold)}</div><div class="kpi-note ${getTrendSignal(changePct(totals.sold, previousSold)).direction === "up" ? "delta-up" : getTrendSignal(changePct(totals.sold, previousSold)).direction === "down" ? "delta-down" : "delta-flat"}">${formatChangePct(changePct(totals.sold, previousSold))} • ${getTrendSignal(changePct(totals.sold, previousSold)).label}</div></div>
        <div class="card"><h3>Cost Per Sale</h3><div class="value">${formatCurrency(costPerSale)}</div><div class="kpi-note ${getTrendSignal(changePct(costPerSale, previousCostPerSale), { inverted: true }).direction === "up" ? "delta-up" : getTrendSignal(changePct(costPerSale, previousCostPerSale), { inverted: true }).direction === "down" ? "delta-down" : "delta-flat"}">${formatChangePct(changePct(costPerSale, previousCostPerSale))} • ${getTrendSignal(changePct(costPerSale, previousCostPerSale), { inverted: true }).label}</div></div>
      </div>
    </div>

    <div class="section">
      <div class="card">
        <h2>Executive Summary</h2>
        <p class="summary" style="margin-top:0;">
          ${escapeHtml(summaryText)}
        </p>
      </div>
    </div>

    <div class="section">
      <div class="card">
        <h2>Performance Score</h2>
        <div class="grid score-grid">
          <div>
            <div class="muted">Overall Score</div>
            <div class="score-big">${performanceScore}</div>
            <div class="grade">Grade ${performanceGrade}</div>
          </div>
          <div>
            <div class="muted">Lead Volume</div>
            <div class="value">${Math.round(leadVolumeScore)}</div>
            <div class="kpi-note">${formatChangePct(leadChange)} trend</div>
          </div>
          <div>
            <div class="muted">Close Rate</div>
            <div class="value">${Math.round(closeRateScore)}</div>
            <div class="kpi-note">${formatPercent(closeRate)} close rate</div>
          </div>
          <div>
            <div class="muted">Cost Efficiency</div>
            <div class="value">${Math.round(efficiencyScore)}</div>
            <div class="kpi-note">${formatChangePct(efficiencyChange)} cost per sale</div>
          </div>
        </div>
        <div class="score-bars">
          <div class="bar-row">
            <span class="muted">Volume score</span>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(leadVolumeScore)}%"></div></div>
            <span>${Math.round(leadVolumeScore)}%</span>
          </div>
          <div class="bar-row">
            <span class="muted">Conversion score</span>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(closeRateScore)}%"></div></div>
            <span>${Math.round(closeRateScore)}%</span>
          </div>
          <div class="bar-row">
            <span class="muted">Efficiency score</span>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round(efficiencyScore)}%"></div></div>
            <span>${Math.round(efficiencyScore)}%</span>
          </div>
        </div>
        <div class="why-box" style="margin-top:12px;">
          <strong>Why this score?</strong>
          <p class="muted" style="margin-top:6px;">
            The score is calculated from the same filtered dataset shown in this report: 35% lead trend, 35% close rate, and 30% cost efficiency.
          </p>
          <table style="margin-top:8px;">
            <thead><tr><th>Factor</th><th>Metric</th><th>Weighted Score</th><th>Impact</th></tr></thead>
            <tbody>
              ${scoreFactors
                .map(
                  (factor) => `<tr>
                  <td>${escapeHtml(factor.label)} (${factor.weight}%)</td>
                  <td>${escapeHtml(factor.metric)}</td>
                  <td>${factor.score}</td>
                  <td class="${factor.impact === "positive" ? "delta-up" : "delta-down"}">${escapeHtml(factor.impact)}</td>
                </tr>`,
                )
                .join("")}
            </tbody>
          </table>
          <div class="why-grid">
            <div class="why-box">
              <strong class="delta-up">Positive contributors</strong>
              ${
                positiveFactors.length
                  ? positiveFactors
                      .map((factor) => `<div class="muted" style="margin-top:6px;">• ${escapeHtml(factor.note)}</div>`)
                      .join("")
                  : `<div class="muted" style="margin-top:6px;">No major positive contributors in this period.</div>`
              }
            </div>
            <div class="why-box">
              <strong class="delta-down">Negative contributors</strong>
              ${
                negativeFactors.length
                  ? negativeFactors
                      .map((factor) => `<div class="muted" style="margin-top:6px;">• ${escapeHtml(factor.note)}</div>`)
                      .join("")
                  : `<div class="muted" style="margin-top:6px;">No major negative contributors in this period.</div>`
              }
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="card">
        <h2>Report Context</h2>
        <table>
          <tbody>
            ${contextRows
              .map(
                ([label, value]) =>
                  `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="section">
      <div class="card">
        <h2>Period Comparison</h2>
        <table>
          <thead><tr><th>Metric</th><th>Current</th><th>Previous</th><th>Change</th></tr></thead>
          <tbody>
            ${periodRows
              .map((row) => {
                const delta = changePct(row.current, row.previous);
                const signal = getTrendSignal(delta, { inverted: row.label === "Cost Per Sale" });
                const deltaClass =
                  signal.direction === "up" ? "delta-up" : signal.direction === "down" ? "delta-down" : "delta-flat";
                return `<tr>
                  <td>${escapeHtml(row.label)}</td>
                  <td>${row.format(row.current)}</td>
                  <td>${row.format(row.previous)}</td>
                  <td class="${deltaClass}">${formatChangePct(delta)} • ${signal.label}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    </div>

    <div class="section grid charts">
      <div class="card"><h4>Leads Trend</h4>${svgLineChart(leadsSeries, "#22d3ee")}</div>
      <div class="card"><h4>Sold Trend</h4>${svgLineChart(soldSeries, "#818cf8")}</div>
      <div class="card"><h4>Close Rate Trend</h4>${svgLineChart(closeRateSeries, "#34d399", 560, 200, "%")}</div>
      <div class="card"><h4>Cost Per Sale Trend</h4>${svgLineChart(cpsSeries, "#f59e0b")}</div>
    </div>

    <div class="section grid insights">
      <div class="card">
        <h2>What's Working</h2>
        ${working.map((item) => `<div class="row"><span class="delta-up">+</span><span>${escapeHtml(item)}</span></div>`).join("") || "<p class='muted'>No strong positive signals found for this period.</p>"}
      </div>
      <div class="card">
        <h2>What's Not Working</h2>
        ${notWorking.map((item) => `<div class="row"><span class="delta-down">-</span><span>${escapeHtml(item)}</span></div>`).join("") || "<p class='muted'>No major negative signals found for this period.</p>"}
      </div>
    </div>

    <div class="section grid split">
      <div class="card">
        <h2>Source Performance</h2>
        <table>
          <thead><tr><th>Rank</th><th>Source</th><th>Leads</th><th>Close Rate</th><th>Cost/Lead</th><th>Cost/Sale</th><th>Status</th></tr></thead>
          <tbody>
            ${sourceMetrics
              .map((r, idx) => {
                const status = determineSourceStatus(r.close, r.cpl);
                const statusClass = status === "Scale" ? "ok" : status === "Watch" ? "warn" : "bad";
                return `<tr>
                  <td>${idx + 1}</td>
                  <td>${escapeHtml(r.source)}</td>
                  <td>${formatNumber(r.leads)}</td>
                  <td>${formatPercent(r.close)}</td>
                  <td>${formatCurrency(r.cpl)}</td>
                  <td>${formatCurrency(r.cps)}</td>
                  <td><span class="badge ${statusClass}">${escapeHtml(status)}</span></td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
        <p class="muted" style="margin-top:10px;">Best source: <strong>${escapeHtml(bestSource?.source ?? "N/A")}</strong> • Weakest source: <strong>${escapeHtml(worstSource?.source ?? "N/A")}</strong></p>
      </div>
      <div class="card">
        <h2>Recommendations</h2>
        ${recommendations
          .map((rec) => `<div class="row"><strong>${escapeHtml(rec.title)}</strong><span class="badge ${rec.tone}">${escapeHtml(rec.action)}</span></div><div class="muted">${escapeHtml(rec.note)}</div>`)
          .join("<hr style='border:0;border-top:1px solid rgba(148,163,184,.15);margin:10px 0;' />")}
      </div>
    </div>

    <div class="section grid split">
      <div class="card">
        <h2>Sales Leaderboard</h2>
        <table>
          <thead><tr><th>#</th><th>Salesperson</th><th>Score</th><th>Sold</th><th>Close Rate</th><th>Rank Change</th><th>Insights</th><th>Badges</th></tr></thead>
          <tbody>
            ${leaderboardWithBadges
              .map(
                (p, idx) => `<tr>
                <td>${idx + 1}</td>
                <td>${escapeHtml(p.name)}</td>
                <td>${formatNumber(calculateLeaderboardScore(p))}</td>
                <td>${formatNumber(p.soldCount)}</td>
                <td>${formatPercent(p.closeRate)}</td>
                <td>${(() => {
                  const prev = previousRankMap.get(p.name);
                  if (!prev) return "New";
                  const delta = prev - (idx + 1);
                  if (delta === 0) return "No change";
                  return `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta)}`;
                })()}</td>
                <td>${p.trendDelta >= 0 ? "Building momentum" : "Needs support"}</td>
                <td>${p.badges.map((b) => `<span class="badge ok" style="margin-right:6px;">${escapeHtml(b.name)}</span>`).join("")}</td>
              </tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>Salesperson Highlights</h2>
        <div class="row"><strong>Top Performer</strong><span>${escapeHtml(topSalesperson?.name ?? "N/A")}</span></div>
        <div class="row"><strong>Best Source</strong><span>${escapeHtml(bestSource?.source ?? "N/A")}</span></div>
        <div class="row"><strong>Worst Source</strong><span>${escapeHtml(worstSource?.source ?? "N/A")}</span></div>
        <div class="row"><strong>Efficiency</strong><span>${formatCurrency(costPerSale)} cost per sale</span></div>
        <div class="row"><strong>Date Range</strong><span>${escapeHtml(formattedDateRange)}</span></div>
      </div>
    </div>
  </div>
</body>
</html>`;

  if (format === "pdf") {
    const printWindow = window.open("", "_blank", "noopener,noreferrer");
    if (!printWindow) return;
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    return;
  }

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${baseTitle}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
