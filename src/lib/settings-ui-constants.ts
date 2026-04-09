import type {
  CampaignCostRuleStatus,
  CostAttributionType,
  CostModelType,
  SettingsUser,
} from "@/lib/settings-config";

/** Shared input styling — aligned with admin-density forms (not marketing hero UI). */
export const SETTINGS_FIELD_INPUT_CLASS =
  "h-10 w-full rounded-lg border border-white/[0.08] bg-zinc-950/40 px-3 text-[13px] leading-snug text-zinc-100 outline-none transition-colors duration-150 placeholder:text-zinc-600 focus:border-zinc-500/45 focus:bg-zinc-950/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-500/35";

export const settingsRoleOptions: SettingsUser["role"][] = [
  "Admin",
  "General Manager",
  "Sales Manager",
  "Salesperson",
  "Marketing",
  "Read-only",
];

export const settingsAccessScopeOptions: SettingsUser["accessScope"][] = [
  "All Dealership Data",
  "Sales Team Data",
  "Own Performance Only",
  "Marketing Data",
];

export const settingsCostModelOptions: CostModelType[] = [
  "Fixed Monthly",
  "Variable Spend",
  "Hybrid",
  "Organic / No Direct Cost",
];

export const settingsAttributionOptions: CostAttributionType[] = [
  "Last-touch",
  "First-touch",
  "Campaign",
  "Source",
];

export const settingsCostRuleStatusOptions: CampaignCostRuleStatus[] = ["Active", "Paused", "Draft"];

/** Normalized lead source labels for mapping rules (UI picklists). */
export const settingsMappingNormalizedSourceOptions = [
  "Meta",
  "Website",
  "CarGurus",
  "AutoTrader",
  "Referral",
  "Organic Search",
  "Walk-in",
  "Driving It",
  "LeadsBridge",
  "Unknown",
] as const;
