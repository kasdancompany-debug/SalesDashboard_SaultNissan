"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChartColumn,
  ChartLine,
  X,
  Database,
  Gauge,
  Settings,
  Trophy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Select } from "@/components/ui/select";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import {
  DashboardFiltersProvider,
  useDashboardFilters,
} from "@/components/dashboard-filters-context";
import { ClientErrorBoundary } from "@/components/client-error-boundary";
import { UploadedDataProvider, useUploadedData } from "@/components/uploaded-data-context";
import { CsvUploadPanel } from "@/components/csv-upload-panel";

const navItems = [
  { label: "Overview", href: "/", icon: Gauge },
  { label: "Lead Sources", href: "/lead-sources", icon: ChartColumn },
  { label: "Sales Leaderboard", href: "/sales-leaderboard", icon: Trophy },
  { label: "Trends", href: "/trends", icon: ChartLine },
  { label: "Data Admin", href: "/data-admin", icon: Database },
  { label: "Settings", href: "/settings", icon: Settings },
];

function formatDateChipLabel(startDate: string, endDate: string) {
  return `${startDate} to ${endDate}`;
}

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    datePreset,
    startDate,
    endDate,
    salesperson,
    leadSource,
    campaign,
    setDatePreset,
    setStartDate,
    setEndDate,
    setSalesperson,
    setLeadSource,
    setCampaign,
    clearAllFilters,
  } = useDashboardFilters();

  const { filterOptions, rowCount } = useUploadedData();

  const salespersonOptions = useMemo(
    () => ["All Salespeople", ...filterOptions.salespeople],
    [filterOptions.salespeople],
  );
  const leadSourceOptions = useMemo(
    () => ["All Lead Sources", ...filterOptions.sources],
    [filterOptions.sources],
  );
  const campaignOptions = useMemo(
    () => ["All Campaigns", ...filterOptions.campaigns],
    [filterOptions.campaigns],
  );

  useEffect(() => {
    if (rowCount === 0) return;
    if (salesperson !== "All Salespeople" && !filterOptions.salespeople.includes(salesperson)) {
      setSalesperson("All Salespeople");
    }
  }, [rowCount, filterOptions.salespeople, salesperson, setSalesperson]);

  useEffect(() => {
    if (rowCount === 0) return;
    if (leadSource !== "All Lead Sources" && !filterOptions.sources.includes(leadSource)) {
      setLeadSource("All Lead Sources");
    }
  }, [rowCount, filterOptions.sources, leadSource, setLeadSource]);

  useEffect(() => {
    if (rowCount === 0) return;
    if (campaign !== "All Campaigns" && !filterOptions.campaigns.includes(campaign)) {
      setCampaign("All Campaigns");
    }
  }, [rowCount, filterOptions.campaigns, campaign, setCampaign]);

  const activeTags = [
    {
      key: "date",
      label: formatDateChipLabel(startDate, endDate),
      onRemove: () => setDatePreset("Last 90 days"),
      removable: datePreset !== "Last 90 days",
    },
    {
      key: "salesperson",
      label: salesperson,
      onRemove: () => setSalesperson("All Salespeople"),
      removable: salesperson !== "All Salespeople",
    },
    {
      key: "leadSource",
      label: leadSource,
      onRemove: () => setLeadSource("All Lead Sources"),
      removable: leadSource !== "All Lead Sources",
    },
    {
      key: "campaign",
      label: campaign,
      onRemove: () => setCampaign("All Campaigns"),
      removable: campaign !== "All Campaigns",
    },
  ];
  const hasActiveFilters = activeTags.some((tag) => tag.removable);

  return (
    <div className="flex min-h-dvh min-w-0">
      <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-black/20 px-5 py-6 lg:block">
        <div className="mb-5 rounded-2xl border border-white/15 bg-gradient-to-b from-zinc-900/95 to-black/85 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_12px_28px_rgba(0,0,0,0.36)]">
          <div className="flex flex-col items-center text-center">
            <div className="rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 shadow-[inset_0_0_18px_rgba(255,255,255,0.06)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/Brand/sault-nissan-logo.svg.png"
                alt="Sault Nissan"
                width={118}
                height={118}
                decoding="async"
                className="h-auto w-[118px] object-contain object-center"
              />
            </div>
            <p className="mt-1 text-[22px] font-extrabold leading-[1.05] tracking-tight text-white">
              iLead Command Centre
            </p>
            <p className="mt-1 text-[11px] font-semibold tracking-[0.02em] text-zinc-300">
              Sault Nissan <span className="text-red-400/90">Performance Dashboard</span>
            </p>
          </div>
        </div>
        <div className="mb-5 h-px w-full bg-gradient-to-r from-transparent via-red-400/25 to-transparent" />
        <div className="mb-2">
          <p className="px-3 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Navigation
          </p>
        </div>
        <nav className="space-y-1">
          {navItems.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                  active
                    ? "bg-white/10 text-white"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="active-nav"
                    className="absolute inset-0 rounded-xl border border-cyan-200/20 bg-cyan-400/10"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-4 lg:p-7">
        <nav
          aria-label="Primary"
          className="mb-4 flex flex-wrap gap-1 rounded-2xl border border-white/10 bg-black/25 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] lg:hidden"
        >
          {navItems.map(({ label, href, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition",
                  active
                    ? "bg-cyan-400/15 text-white ring-1 ring-cyan-300/25"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className="h-3.5 w-3.5 opacity-90" />
                {label}
              </Link>
            );
          })}
        </nav>

        <section className="mb-6 rounded-2xl border border-white/10 bg-black/20 p-3 backdrop-blur-md">
          <div className="grid gap-3 md:grid-cols-4">
            <Select
              options={[
                "Today",
                "Yesterday",
                "Last 7 days",
                "Last 30 days",
                "Last 90 days",
                "Current month",
                "Last month",
                "Current quarter",
                "Last quarter",
                "Year to date",
                "Custom range",
              ]}
              value={datePreset}
              onChange={(e) =>
                setDatePreset(
                  e.target.value as
                    | "Today"
                    | "Yesterday"
                    | "Last 7 days"
                    | "Last 30 days"
                    | "Last 90 days"
                    | "Current month"
                    | "Last month"
                    | "Current quarter"
                    | "Last quarter"
                    | "Year to date"
                    | "Custom range",
                )
              }
            />
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
            <Select
              options={salespersonOptions}
              value={salespersonOptions.includes(salesperson) ? salesperson : "All Salespeople"}
              onChange={(e) => setSalesperson(e.target.value)}
            />
            <Select
              options={leadSourceOptions}
              value={leadSourceOptions.includes(leadSource) ? leadSource : "All Lead Sources"}
              onChange={(e) => setLeadSource(e.target.value)}
            />
            <Select
              options={campaignOptions}
              value={campaignOptions.includes(campaign) ? campaign : "All Campaigns"}
              onChange={(e) => setCampaign(e.target.value)}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Active
              </span>
              {activeTags.map((tag) => (
                <div
                  key={tag.key}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-xs text-slate-200"
                >
                  <span>{tag.label}</span>
                  {tag.removable && (
                    <button
                      type="button"
                      onClick={tag.onRemove}
                      className="rounded-full p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                      aria-label={`Remove ${tag.label} filter`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              disabled={!hasActiveFilters}
              className="rounded-lg border border-white/15 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear All Filters
            </button>
          </div>
        </section>
        <CsvUploadPanel />
        {children}
      </main>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <UploadedDataProvider>
      <DashboardFiltersProvider>
        <ClientErrorBoundary>
          <AppShellContent>{children}</AppShellContent>
        </ClientErrorBoundary>
      </DashboardFiltersProvider>
    </UploadedDataProvider>
  );
}
