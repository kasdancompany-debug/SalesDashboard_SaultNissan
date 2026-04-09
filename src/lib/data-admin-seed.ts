/** Canonical lead sources for admin dropdowns and mapping targets. */
export const adminNormalizedSources = [
  { id: "ns-google", name: "Google Ads" },
  { id: "ns-meta", name: "Meta" },
  { id: "ns-cargurus", name: "CarGurus" },
  { id: "ns-organic", name: "Organic" },
  { id: "ns-vendor", name: "3rd Party - Generic" },
  { id: "ns-autotrader", name: "AutoTrader" },
] as const;

export type AdminSpendRow = {
  id: string;
  sourceId: string;
  platform: string;
  campaign: string;
  spend: number;
  periodStart: string;
  periodEnd: string;
  notes: string;
};

export const initialSpendRows: AdminSpendRow[] = [
  {
    id: "sp-1",
    sourceId: "ns-google",
    platform: "Desktop",
    campaign: "SUV Push Q1",
    spend: 24850,
    periodStart: "2026-01-01",
    periodEnd: "2026-03-31",
    notes: "Primary paid search",
  },
  {
    id: "sp-2",
    sourceId: "ns-meta",
    platform: "Mobile",
    campaign: "New Arrivals Meta",
    spend: 18420,
    periodStart: "2026-01-01",
    periodEnd: "2026-03-31",
    notes: "Lead forms",
  },
];

export type SourceMappingRow = {
  id: string;
  rawName: string;
  normalizedSourceId: string;
};

export const initialSourceMappings: SourceMappingRow[] = [
  { id: "map-1", rawName: "google_paid_search", normalizedSourceId: "ns-google" },
  { id: "map-2", rawName: "FB_InstantForm", normalizedSourceId: "ns-meta" },
  { id: "map-3", rawName: "cg_feed", normalizedSourceId: "ns-cargurus" },
  { id: "map-4", rawName: "dealer_site_contact", normalizedSourceId: "ns-organic" },
];

export type ActivixSyncLogEntry = {
  id: string;
  timestamp: string;
  status: "success" | "syncing" | "failed";
  message: string;
  recordsAffected: number;
};

/** Manual attribution or close-rate credit tweaks for reporting. */
export type PerformanceAdjustmentRow = {
  id: string;
  sourceId: string;
  label: string;
  percentAdjustment: number;
  effectiveDate: string;
  notes: string;
};

export const initialPerformanceAdjustments: PerformanceAdjustmentRow[] = [
  {
    id: "adj-1",
    sourceId: "ns-meta",
    label: "Form quality uplift",
    percentAdjustment: 4.5,
    effectiveDate: "2026-02-01",
    notes: "Applied after lead scrubbing rule v2",
  },
];

export const activixSyncLogMock: ActivixSyncLogEntry[] = [
  {
    id: "log-1",
    timestamp: "2026-03-30T14:22:00Z",
    status: "success",
    message: "Spend and mapping rules pushed to Activix",
    recordsAffected: 12,
  },
  {
    id: "log-2",
    timestamp: "2026-03-30T11:05:00Z",
    status: "success",
    message: "Incremental source_spend delta sync",
    recordsAffected: 3,
  },
  {
    id: "log-3",
    timestamp: "2026-03-29T09:40:00Z",
    status: "failed",
    message: "API timeout during batch commit — retry scheduled",
    recordsAffected: 0,
  },
  {
    id: "log-4",
    timestamp: "2026-03-28T16:15:00Z",
    status: "syncing",
    message: "Queued sync (preview environment)",
    recordsAffected: 0,
  },
];
