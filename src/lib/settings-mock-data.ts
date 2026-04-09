/**
 * Demo / seed content for the Settings UI. Replace with Supabase (or API) loaders
 * and keep the same shapes via mappers in `lib/settings-repository.ts` (future).
 */
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Database, PlugZap, ScrollText } from "lucide-react";
import type { SettingsUser } from "@/lib/settings-config";

export const rolePermissionSummary: Array<{
  role: SettingsUser["role"];
  permissions: string[];
}> = [
  {
    role: "Admin",
    permissions: [
      "View all data",
      "Manage users",
      "Manage integrations",
      "Edit source mappings",
      "Export reports",
    ],
  },
  {
    role: "General Manager",
    permissions: [
      "View all data",
      "Manage users",
      "Edit source mappings",
      "Export reports",
    ],
  },
  {
    role: "Sales Manager",
    permissions: ["View sales team data", "Edit source mappings", "Export reports"],
  },
  {
    role: "Salesperson",
    permissions: ["View own data only", "Export reports"],
  },
  {
    role: "Marketing",
    permissions: ["View marketing data", "Manage integrations", "Edit source mappings", "Export reports"],
  },
  {
    role: "Read-only",
    permissions: ["View assigned scope only"],
  },
];

export const crmSyncHistory = [
  {
    id: "h1",
    timestamp: "Today, 1:08 PM",
    result: "Success",
    rowsProcessed: 184,
    failures: 0,
    duration: "23s",
    triggerType: "Scheduled",
  },
  {
    id: "h2",
    timestamp: "Today, 12:08 PM",
    result: "Warning",
    rowsProcessed: 172,
    failures: 3,
    duration: "27s",
    triggerType: "Scheduled",
  },
  {
    id: "h3",
    timestamp: "Today, 11:03 AM",
    result: "Success",
    rowsProcessed: 195,
    failures: 0,
    duration: "21s",
    triggerType: "Manual",
  },
  {
    id: "h4",
    timestamp: "Today, 10:08 AM",
    result: "Failed",
    rowsProcessed: 41,
    failures: 18,
    duration: "9s",
    triggerType: "Scheduled",
  },
] as const;

export const crmErrorLog = [
  "[10:08 AM] Invalid campaign code in source payload: Q1-LEASE-LEGACY.",
  "[10:08 AM] Missing salesperson mapping for external id: REP_229.",
  "[9:02 AM] API rate limit warning recovered after retry.",
];

export type NotificationCategoryKey = "reports" | "system" | "performance" | "data";

export const NOTIFICATION_CATEGORY_META: Record<
  NotificationCategoryKey,
  { title: string; subtitle: string; Icon: LucideIcon }
> = {
  reports: {
    title: "Reports & digests",
    subtitle: "Scheduled summaries aligned with leadership rhythm and weekly reviews.",
    Icon: ScrollText,
  },
  system: {
    title: "System health",
    subtitle: "CRM sync, integrations, and jobs that must not fail quietly.",
    Icon: PlugZap,
  },
  performance: {
    title: "Performance & thresholds",
    subtitle: "Volume, funnel, and campaign signals when metrics leave the expected band.",
    Icon: AlertTriangle,
  },
  data: {
    title: "Data & exports",
    subtitle: "Artifacts and jobs that finish outside the browser session.",
    Icon: Database,
  },
};

export const DATA_TOOLS_PROCESSING_LOG: Array<{
  id: string;
  time: string;
  level: "ok" | "warn" | "err";
  message: string;
}> = [
  {
    id: "l1",
    time: "Today, 2:14:32 PM",
    level: "ok",
    message: "Nightly rollup completed · 18,420 lead rows · 1.2s · cache warm",
  },
  {
    id: "l2",
    time: "Today, 2:08:01 PM",
    level: "ok",
    message: "Export job exp-2044 finalized · signed URL TTL 24h",
  },
  {
    id: "l3",
    time: "Today, 10:08:44 AM",
    level: "err",
    message: "Import imp-8821 · 12 rows rejected · validation: campaign code",
  },
  {
    id: "l4",
    time: "Today, 9:02:11 AM",
    level: "warn",
    message: "CRM API rate limit · backoff 2.4s · sync continued",
  },
  {
    id: "l5",
    time: "Yesterday, 11:58 PM",
    level: "ok",
    message: "Historical resync job rsync-441 · range 2024-10-01→2024-12-31 · 6m 12s",
  },
];

export const DATA_TOOLS_FAILED_IMPORTS = [
  {
    id: "imp-8821",
    file: "leads_mar_partial.csv",
    rows: 184,
    failed: 12,
    at: "Today, 10:08 AM",
  },
  {
    id: "imp-8799",
    file: "legacy_crm_dump.csv",
    rows: 902,
    failed: 3,
    at: "Yesterday, 4:22 PM",
  },
];

export const DATA_TOOLS_UNMAPPED = [
  { raw: "FB-SUV-LEGACY", hits: 42, lastSeen: "Today, 11:36 AM" },
  { raw: "LeadBridge-WebHook-12", hits: 18, lastSeen: "Today, 9:02 AM" },
  { raw: "Unknown Source - CRM", hits: 7, lastSeen: "Yesterday, 3:40 PM" },
];

/** Used only for notification grouped section ordering / iteration */
export const NOTIFICATION_CATEGORY_ORDER: NotificationCategoryKey[] = ["reports", "system", "performance", "data"];
