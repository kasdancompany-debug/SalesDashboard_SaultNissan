export type HealthStatus = "Healthy" | "Warning" | "Failed" | "Connected" | "Needs Review";

export type HealthItem = {
  id: string;
  label: string;
  value: string;
  status: HealthStatus;
  detail: string;
};

export type SettingsTabId =
  | "general"
  | "branding"
  | "users"
  | "security"
  | "crm"
  | "sourceMapping"
  | "costRules"
  | "notifications"
  | "dashboardDefaults"
  | "dataTools";

export type SettingsTab = {
  id: SettingsTabId;
  label: string;
  description: string;
};

export type SettingsUser = {
  id: string;
  name: string;
  email: string;
  role:
    | "Admin"
    | "General Manager"
    | "Sales Manager"
    | "Salesperson"
    | "Marketing"
    | "Read-only";
  status: "Active" | "Invited" | "Disabled";
  lastLogin: string;
  accessScope: "All Dealership Data" | "Own Performance Only" | "Sales Team Data" | "Marketing Data";
};

export type SourceMappingItem = {
  id: string;
  rawSource: string;
  mappedSource: string;
  confidence: "High" | "Medium" | "Low";
};

/** How acquisition spend is modeled for ROI and source-level reporting. */
export type CostModelType =
  | "Fixed Monthly"
  | "Variable Spend"
  | "Hybrid"
  | "Organic / No Direct Cost";

export type CostAttributionType = "Last-touch" | "First-touch" | "Campaign" | "Source";

export type CampaignCostRuleStatus = "Active" | "Paused" | "Draft";

/** Admin-defined cost rule: binds a campaign/source to spend assumptions and date bounds. */
export type CampaignCostRule = {
  id: string;
  /** Primary label in the Campaign / Source column */
  campaignLabel: string;
  /** Normalized source or integration this rule applies to (source-to-rule assignment) */
  assignedSource: string;
  costModel: CostModelType;
  /** Fixed monthly component (CAD); null when not applicable */
  monthlyFixedCad: number | null;
  /** Variable spend description (synced totals, MTD, or "—") */
  variableSpendSummary: string;
  /** Inclusive start (YYYY-MM-DD) */
  dateStart: string;
  /** Inclusive end, or null = ongoing */
  dateEnd: string | null;
  attributionType: CostAttributionType;
  status: CampaignCostRuleStatus;
  /** Fallback CPL when actual spend is incomplete (CAD) */
  cplAssumptionCad: number | null;
  /** Fallback cost per booked appointment (CAD) */
  cpaAssumptionCad: number | null;
  notes: string;
};

/** Role-based buckets used as notification recipient shortcuts */
export type NotificationRecipientGroupId =
  | "leadership"
  | "sales_mgmt"
  | "marketing"
  | "ops_crm";

export type NotificationRuleKey =
  | "dailySummary"
  | "weeklyManager"
  | "syncFailure"
  | "lowLeadVolume"
  | "appointmentDrop"
  | "campaignAnomaly"
  | "exportComplete";

export type NotificationRuleState = {
  enabled: boolean;
  recipientGroups: Record<NotificationRecipientGroupId, boolean>;
  /** Additional comma-separated emails for this rule */
  extraEmails: string;
  frequency: string;
};

export type NotificationGlobalDefaults = {
  /** Merged into deliveries for all enabled rules (deduplicated) */
  customEmails: string;
  /** Suggested defaults when applying groups to every rule */
  defaultRecipientGroups: Record<NotificationRecipientGroupId, boolean>;
};

export const notificationRecipientGroups: Array<{
  id: NotificationRecipientGroupId;
  label: string;
  hint: string;
}> = [
  { id: "leadership", label: "Store leadership", hint: "GM, AGM, dealer principal" },
  { id: "sales_mgmt", label: "Sales management", hint: "Sales managers & team leads" },
  { id: "marketing", label: "Marketing", hint: "Digital, CRM, and campaign owners" },
  { id: "ops_crm", label: "Operations & CRM", hint: "Integrations, data quality, IT" },
];

export const notificationCatalog: Array<{
  key: NotificationRuleKey;
  title: string;
  description: string;
  category: "reports" | "system" | "performance" | "data";
  frequencyOptions: string[];
}> = [
  {
    key: "dailySummary",
    title: "Daily summary email",
    description:
      "KPI snapshot: leads, appointments, close rate, and top sources vs. prior day. Ideal for opening the day aligned.",
    category: "reports",
    frequencyOptions: [
      "Weekdays · 8:00 AM (America/Toronto)",
      "Every day · 8:00 AM (America/Toronto)",
      "Weekdays · 7:30 AM (America/Toronto)",
    ],
  },
  {
    key: "weeklyManager",
    title: "Weekly manager report",
    description:
      "Pipeline health, team leaderboard deltas, and campaign ROI highlights for leadership review.",
    category: "reports",
    frequencyOptions: [
      "Every Monday · 7:00 AM (America/Toronto)",
      "Every Monday · 8:00 AM (America/Toronto)",
      "Every Sunday · 6:00 PM (America/Toronto)",
    ],
  },
  {
    key: "syncFailure",
    title: "Failed sync alerts",
    description:
      "Immediate notice when Activix or CRM sync fails, batch errors spike, or credentials need renewal.",
    category: "system",
    frequencyOptions: ["Immediate · as failures occur"],
  },
  {
    key: "lowLeadVolume",
    title: "Low lead volume alerts",
    description:
      "Triggers when inbound leads fall below your rolling threshold vs. same weekday average (noise-filtered).",
    category: "performance",
    frequencyOptions: [
      "Evaluated daily · 9:00 AM digest",
      "Evaluated daily · 12:00 PM digest",
      "Real-time (max 1 per 4 hours)",
    ],
  },
  {
    key: "appointmentDrop",
    title: "Appointment drop alerts",
    description:
      "Flags a sustained drop in booked appointments vs. trailing baseline so the floor can respond quickly.",
    category: "performance",
    frequencyOptions: [
      "Daily summary + breach immediate",
      "Daily summary only",
      "Immediate when threshold crossed",
    ],
  },
  {
    key: "campaignAnomaly",
    title: "Campaign anomaly alerts",
    description:
      "Notifies when CPL, conversion, or source mix deviates sharply from the campaign’s expected band.",
    category: "performance",
    frequencyOptions: [
      "Once daily · after nightly scoring",
      "Twice daily · noon & midnight",
      "Weekly · Monday summary",
    ],
  },
  {
    key: "exportComplete",
    title: "Export completion alerts",
    description:
      "Email when large CSV/Excel exports finish so you can download securely before link expiry.",
    category: "data",
    frequencyOptions: ["When export job completes"],
  },
];

const rg = (
  partial: Partial<Record<NotificationRecipientGroupId, boolean>>,
): Record<NotificationRecipientGroupId, boolean> => ({
  leadership: false,
  sales_mgmt: false,
  marketing: false,
  ops_crm: false,
  ...partial,
});

export const initialNotificationRules: Record<NotificationRuleKey, NotificationRuleState> = {
  dailySummary: {
    enabled: true,
    recipientGroups: rg({ leadership: true, marketing: true }),
    extraEmails: "",
    frequency: "Weekdays · 8:00 AM (America/Toronto)",
  },
  weeklyManager: {
    enabled: true,
    recipientGroups: rg({ leadership: true, sales_mgmt: true }),
    extraEmails: "",
    frequency: "Every Monday · 7:00 AM (America/Toronto)",
  },
  syncFailure: {
    enabled: true,
    recipientGroups: rg({ ops_crm: true, leadership: true }),
    extraEmails: "integrations@saultnissan.ca",
    frequency: "Immediate · as failures occur",
  },
  lowLeadVolume: {
    enabled: true,
    recipientGroups: rg({ leadership: true, marketing: true, sales_mgmt: true }),
    extraEmails: "",
    frequency: "Evaluated daily · 9:00 AM digest",
  },
  appointmentDrop: {
    enabled: true,
    recipientGroups: rg({ sales_mgmt: true, leadership: true }),
    extraEmails: "",
    frequency: "Daily summary + breach immediate",
  },
  campaignAnomaly: {
    enabled: true,
    recipientGroups: rg({ marketing: true, leadership: true }),
    extraEmails: "",
    frequency: "Once daily · after nightly scoring",
  },
  exportComplete: {
    enabled: true,
    recipientGroups: rg({ ops_crm: true, marketing: true }),
    extraEmails: "",
    frequency: "When export job completes",
  },
};

export const initialNotificationGlobalDefaults: NotificationGlobalDefaults = {
  customEmails: "gm@saultnissan.ca, marketing@saultnissan.ca",
  defaultRecipientGroups: rg({ leadership: true, sales_mgmt: true, marketing: true, ops_crm: false }),
};

export const settingsTabs: SettingsTab[] = [
  { id: "general", label: "General", description: "Dealership identity, locale, and defaults used in reports and exports." },
  { id: "branding", label: "Branding", description: "Logos, accent color, and how the product appears in email and PDFs." },
  { id: "users", label: "Users & Permissions", description: "Who can sign in, their role, and what data they can see." },
  { id: "security", label: "Authentication & Security", description: "Session policy, password rules, and access guardrails." },
  { id: "crm", label: "CRM Connection", description: "CRM vendor, endpoints, and sync cadence for lead and appointment data." },
  { id: "sourceMapping", label: "Lead Source Mapping", description: "Map raw CRM source strings to normalized channels for reporting." },
  { id: "costRules", label: "Campaign Cost Rules", description: "Spend assumptions and date ranges behind source-level ROI." },
  { id: "notifications", label: "Notifications", description: "Operational email alerts, digests, and who receives them." },
  { id: "dashboardDefaults", label: "Dashboard Defaults", description: "Landing experience and UI defaults for new sessions." },
  { id: "dataTools", label: "Data Tools", description: "Imports, exports, warehouse jobs, and cache maintenance." },
];

export const healthItems: HealthItem[] = [
  {
    id: "crm",
    label: "CRM link",
    value: "Connected",
    status: "Connected",
    detail: "Activix API credentials valid; last handshake succeeded.",
  },
  {
    id: "sync",
    label: "Last sync",
    value: "7m ago",
    status: "Healthy",
    detail: "Incremental sync finished with no blocking errors.",
  },
  {
    id: "users",
    label: "Seats in use",
    value: "14 / 17",
    status: "Healthy",
    detail: "Active logins in the last 24 hours vs. licensed seats.",
  },
  {
    id: "unmapped",
    label: "Unmapped sources",
    value: "3",
    status: "Needs Review",
    detail: "Raw CRM labels not yet tied to a normalized source.",
  },
  {
    id: "imports",
    label: "Failed imports",
    value: "1",
    status: "Failed",
    detail: "One staged import failed validation in the last 24 hours.",
  },
  {
    id: "freshness",
    label: "Warehouse lag",
    value: "2h 09m",
    status: "Warning",
    detail: "Oldest rollup is inside SLA but nearing the 4h review threshold.",
  },
];

export const initialUsers: SettingsUser[] = [
  {
    id: "u1",
    name: "Marina Chen",
    email: "marina@saultnissan.ca",
    role: "General Manager",
    status: "Active",
    lastLogin: "Today, 11:42 AM",
    accessScope: "All Dealership Data",
  },
  {
    id: "u2",
    name: "Dhruvin Patel",
    email: "dhruvin@saultnissan.ca",
    role: "Salesperson",
    status: "Active",
    lastLogin: "Today, 9:15 AM",
    accessScope: "Own Performance Only",
  },
  {
    id: "u3",
    name: "Jessica Smith",
    email: "jess@saultnissan.ca",
    role: "Salesperson",
    status: "Invited",
    lastLogin: "Pending first login",
    accessScope: "Own Performance Only",
  },
  {
    id: "u4",
    name: "Maddy Larson",
    email: "maddy@saultnissan.ca",
    role: "Sales Manager",
    status: "Active",
    lastLogin: "Today, 8:27 AM",
    accessScope: "Sales Team Data",
  },
  {
    id: "u5",
    name: "Alex Rivera",
    email: "alex.marketing@saultnissan.ca",
    role: "Marketing",
    status: "Active",
    lastLogin: "Yesterday, 4:13 PM",
    accessScope: "Marketing Data",
  },
  {
    id: "u6",
    name: "Jan Tobas",
    email: "jan@saultnissan.ca",
    role: "Read-only",
    status: "Disabled",
    lastLogin: "Mar 26, 3:08 PM",
    accessScope: "Own Performance Only",
  },
];

export const initialSourceMappings: SourceMappingItem[] = [
  { id: "m1", rawSource: "FB Lead Form", mappedSource: "Meta", confidence: "High" },
  { id: "m2", rawSource: "Google - PMax", mappedSource: "Google Ads", confidence: "High" },
  { id: "m3", rawSource: "Auto Trader Organic", mappedSource: "AutoTrader", confidence: "Medium" },
];

export const initialCostRules: CampaignCostRule[] = [
  {
    id: "c1",
    campaignLabel: "CarGurus — Featured Inventory",
    assignedSource: "CarGurus",
    costModel: "Fixed Monthly",
    monthlyFixedCad: 899,
    variableSpendSummary: "—",
    dateStart: "2024-01-01",
    dateEnd: null,
    attributionType: "Source",
    status: "Active",
    cplAssumptionCad: 42,
    cpaAssumptionCad: 315,
    notes: "National listing package; invoice ref CG-2024-Q4.",
  },
  {
    id: "c2",
    campaignLabel: "Meta — Oil Change Service Promo",
    assignedSource: "Meta",
    costModel: "Variable Spend",
    monthlyFixedCad: null,
    variableSpendSummary: "Synced daily from ad account (API)",
    dateStart: "2025-03-01",
    dateEnd: null,
    attributionType: "Campaign",
    status: "Active",
    cplAssumptionCad: 38,
    cpaAssumptionCad: 285,
    notes: "Seasonal creative; CPL used when daily spend sync lags.",
  },
  {
    id: "c3",
    campaignLabel: "Website — Organic Search",
    assignedSource: "Organic Search",
    costModel: "Organic / No Direct Cost",
    monthlyFixedCad: 0,
    variableSpendSummary: "No paid media attributed",
    dateStart: "2023-06-01",
    dateEnd: null,
    attributionType: "Last-touch",
    status: "Active",
    cplAssumptionCad: null,
    cpaAssumptionCad: null,
    notes: "SEO and brand traffic; ROI shown as efficiency vs. baseline only.",
  },
  {
    id: "c4",
    campaignLabel: "Google Ads — PMax Spring Event",
    assignedSource: "Google Ads",
    costModel: "Hybrid",
    monthlyFixedCad: 500,
    variableSpendSummary: "+ variable from Google Ads (tCPA)",
    dateStart: "2025-02-15",
    dateEnd: "2025-05-31",
    attributionType: "Campaign",
    status: "Active",
    cplAssumptionCad: 125,
    cpaAssumptionCad: 980,
    notes: "Agency retainer counted as fixed; media spend is variable.",
  },
  {
    id: "c5",
    campaignLabel: "AutoTrader — Premium Listings",
    assignedSource: "AutoTrader",
    costModel: "Fixed Monthly",
    monthlyFixedCad: 1240,
    variableSpendSummary: "—",
    dateStart: "2024-09-01",
    dateEnd: null,
    attributionType: "Source",
    status: "Active",
    cplAssumptionCad: 55,
    cpaAssumptionCad: 410,
    notes: "Renews annually; confirm invoice in April.",
  },
  {
    id: "c6",
    campaignLabel: "Meta — SUV Push (Lookalike)",
    assignedSource: "Meta",
    costModel: "Variable Spend",
    monthlyFixedCad: null,
    variableSpendSummary: "$3,842 MTD (manual)",
    dateStart: "2025-01-01",
    dateEnd: null,
    attributionType: "Campaign",
    status: "Paused",
    cplAssumptionCad: 140,
    cpaAssumptionCad: 1100,
    notes: "Paused Mar 18; historical spend retained for trend charts.",
  },
  {
    id: "c7",
    campaignLabel: "TrueCar — Trade-in Partner",
    assignedSource: "TrueCar",
    costModel: "Fixed Monthly",
    monthlyFixedCad: 675,
    variableSpendSummary: "—",
    dateStart: "2025-01-01",
    dateEnd: null,
    attributionType: "Source",
    status: "Active",
    cplAssumptionCad: 48,
    cpaAssumptionCad: 360,
    notes: "Fixed partner fee; leads attributed at source level.",
  },
  {
    id: "c8",
    campaignLabel: "CRM — Newsletter & Owner Clinic",
    assignedSource: "CRM Email",
    costModel: "Organic / No Direct Cost",
    monthlyFixedCad: 0,
    variableSpendSummary: "Internal send / no media buy",
    dateStart: "2025-04-01",
    dateEnd: null,
    attributionType: "First-touch",
    status: "Draft",
    cplAssumptionCad: 12,
    cpaAssumptionCad: 95,
    notes: "Draft: confirm whether clinic room cost should be allocated.",
  },
];

/** Picklist for assigning a rule to a normalized source label */
export const costRuleSourceOptions: string[] = [
  "CarGurus",
  "Meta",
  "Google Ads",
  "AutoTrader",
  "Organic Search",
  "TrueCar",
  "CRM Email",
  "LeadsBridge",
  "Walk-in",
  "Unknown",
];
