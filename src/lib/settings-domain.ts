/**
 * Canonical settings shapes for the UI and future Supabase persistence.
 *
 * Table mapping (suggested — adjust when you design schema):
 * - `dealership_settings` (jsonb columns or normalized): general, branding, dashboard_defaults, security_policy
 * - `dealership_users` / `profiles` + `user_roles`: users[] — see DealershipUserRow
 * - `lead_source_mappings`: mapping_rows[]
 * - `campaign_cost_rules`: cost_rules[]
 * - `notification_rules` + `notification_defaults`: notification_rules, notification_global_defaults
 * - `crm_integrations` (non-secret columns): crm_integration_public
 * - Vault / Edge / `crm_integration_secrets`: never store raw API keys in public jsonb; use secret_ref only
 */

import type {
  CampaignCostRule,
  NotificationGlobalDefaults,
  NotificationRuleKey,
  NotificationRuleState,
  SettingsUser,
} from "@/lib/settings-config";

/** Dealership profile & locale — safe to expose to all authenticated staff. */
export type GeneralSettings = {
  dealershipName: string;
  platformName: string;
  storeAddress: string;
  phoneNumber: string;
  website: string;
  timezone: string;
  currency: string;
  weekStartDay: string;
  defaultDateRange: string;
};

/** Branding & outbound identity — public. */
export type BrandingSettings = {
  primaryBrandLabel: string;
  emailSenderName: string;
  supportEmail: string;
  accentColor: string;
  lightLogoName: string;
  darkLogoName: string;
};

/** Default dashboard UX — typically `dealership_settings.dashboard_defaults` jsonb. */
export type DashboardUiDefaults = {
  defaultDatePreset: string;
  defaultLandingPage: string;
  persistFiltersPerBrowser: boolean;
  showExecutiveTipsPanel: boolean;
};

/**
 * Auth / session policy — maps to RLS-adjacent config + `security_policy` jsonb.
 * Role enforcement still lives in Supabase Auth + `user_roles` / JWT claims.
 */
export type SecurityPolicySettings = {
  inviteOnly: boolean;
  allowPublicSignup: boolean;
  allowedEmailDomains: string;
  requirePasswordResetOnInvite: boolean;
  sessionTimeoutMinutes: number;
  passwordComplexity:
    | "Standard (8+ chars)"
    | "Strong (12+ chars, mixed case, symbol)"
    | "Very Strong (14+ chars, mixed case, symbol, number)";
  suspiciousLoginAlerts: boolean;
};

/**
 * CRM integration fields safe to load in the browser and store in non-secret columns.
 * @see CrmIntegrationSecretsClient — never mix raw secrets into this object for persistence.
 */
export type CrmIntegrationPublic = {
  provider: string;
  apiBaseUrl: string;
  syncFrequency: string;
  webhookStatusLabel: string;
};

/**
 * Secrets are not part of `SettingsPersistedSnapshot`.
 * Future: load via server component / Edge function; store only `vault_secret_id` in DB.
 * Display layer uses masked value only.
 */
export type CrmIntegrationSecretsClient = {
  /** Masked representation for inputs (e.g. ••••7f2a). Never the raw key. */
  apiKeyMasked: string;
  /** Future: `vault.secrets` or Supabase secret name reference */
  secretRef: string | null;
};

export type LeadSourceMappingRow = {
  id: string;
  rawSource: string;
  normalizedSource: string;
  campaignBucket: string;
  channelType: string;
  status: "Mapped" | "Unmapped" | "Needs Review";
  lastSeen: string;
};

/**
 * Mirrors `SettingsUser` — document future columns:
 * - `id` → profiles.id / auth user id
 * - `role` → `user_roles.role` (FK to roles table) or enum
 * - `accessScope` → scope enum or JSON capability flags for RLS policies
 */
export type DealershipUserRow = SettingsUser;

export type NotificationRulesState = Record<NotificationRuleKey, NotificationRuleState>;

/**
 * Full client-side persisted bundle for "Save changes" / dirty detection.
 * `crmSecretsClientView` holds **masked placeholders and vault refs only** — never persist raw API keys from the browser.
 */
export type SettingsPersistedSnapshot = {
  general: GeneralSettings;
  branding: BrandingSettings;
  dashboardDefaults: DashboardUiDefaults;
  securityPolicy: SecurityPolicySettings;
  crmIntegration: CrmIntegrationPublic;
  /** Masked / metadata only; real keys live in Vault/Edge. */
  crmSecretsClientView: CrmIntegrationSecretsClient;
  users: DealershipUserRow[];
  mappingRows: LeadSourceMappingRow[];
  costRules: CampaignCostRule[];
  notificationRules: NotificationRulesState;
  notificationGlobalDefaults: NotificationGlobalDefaults;
};

export type SettingsSectionId =
  | "general"
  | "branding"
  | "dashboardDefaults"
  | "securityPolicy"
  | "crmIntegration"
  | "crmSecretsClientView"
  | "users"
  | "mappingRows"
  | "costRules"
  | "notifications";
