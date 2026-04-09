/**
 * Centralized mock / seed state for Settings until Supabase loads replace this module.
 *
 * Replace `getInitialPersistedSettings()` call site with repository load (see `settings-repository.ts`).
 */

import {
  initialCostRules,
  initialNotificationGlobalDefaults,
  initialNotificationRules,
  initialUsers,
} from "@/lib/settings-config";
import type {
  CrmIntegrationPublic,
  CrmIntegrationSecretsClient,
  DashboardUiDefaults,
  GeneralSettings,
  BrandingSettings,
  LeadSourceMappingRow,
  SecurityPolicySettings,
  SettingsPersistedSnapshot,
} from "@/lib/settings-domain";

export const SETTINGS_INITIAL_MAPPING_ROWS: LeadSourceMappingRow[] = [
  {
    id: "lm1",
    rawSource: "FB Lead Form - SUV Push",
    normalizedSource: "Meta",
    campaignBucket: "SUV Push",
    channelType: "Paid Social",
    status: "Mapped",
    lastSeen: "Today, 12:14 PM",
  },
  {
    id: "lm2",
    rawSource: "Google Organic - Nissan SSM",
    normalizedSource: "Organic Search",
    campaignBucket: "Evergreen",
    channelType: "Organic",
    status: "Mapped",
    lastSeen: "Today, 10:09 AM",
  },
  {
    id: "lm3",
    rawSource: "AT Listing Form",
    normalizedSource: "AutoTrader",
    campaignBucket: "Q2 Lease",
    channelType: "Marketplace",
    status: "Mapped",
    lastSeen: "Yesterday, 4:48 PM",
  },
  {
    id: "lm4",
    rawSource: "LeadBridge-WebHook-12",
    normalizedSource: "LeadsBridge",
    campaignBucket: "Retargeting",
    channelType: "Integration",
    status: "Needs Review",
    lastSeen: "Today, 9:02 AM",
  },
  {
    id: "lm5",
    rawSource: "Walkin Showroom",
    normalizedSource: "Walk-in",
    campaignBucket: "In-store",
    channelType: "Offline",
    status: "Mapped",
    lastSeen: "Today, 1:19 PM",
  },
  {
    id: "lm6",
    rawSource: "Unknown Source - CRM",
    normalizedSource: "Unknown",
    campaignBucket: "Unassigned",
    channelType: "Unknown",
    status: "Unmapped",
    lastSeen: "Today, 11:36 AM",
  },
];

const general: GeneralSettings = {
  dealershipName: "Sault Nissan",
  platformName: "iLead Command Centre",
  storeAddress: "476 Great Northern Rd, Sault Ste. Marie, ON P6B 4Z9",
  phoneNumber: "(705) 949-4550",
  website: "https://www.saultnissan.ca",
  timezone: "America/Toronto",
  currency: "CAD",
  weekStartDay: "Monday",
  defaultDateRange: "Last 90 days",
};

const branding: BrandingSettings = {
  primaryBrandLabel: "iLead Command Centre",
  emailSenderName: "Sault Nissan Performance Team",
  supportEmail: "support@saultnissan.ca",
  accentColor: "#22d3ee",
  lightLogoName: "sault-nissan-light.png",
  darkLogoName: "sault-nissan-dark.png",
};

const dashboardDefaults: DashboardUiDefaults = {
  defaultDatePreset: "Last 90 days",
  defaultLandingPage: "Overview",
  persistFiltersPerBrowser: true,
  showExecutiveTipsPanel: false,
};

const securityPolicy: SecurityPolicySettings = {
  inviteOnly: true,
  allowPublicSignup: false,
  allowedEmailDomains: "saultnissan.ca, nissancanada.com",
  requirePasswordResetOnInvite: true,
  sessionTimeoutMinutes: 45,
  passwordComplexity: "Strong (12+ chars, mixed case, symbol)",
  suspiciousLoginAlerts: true,
};

const crmIntegration: CrmIntegrationPublic = {
  provider: "Activix",
  apiBaseUrl: "https://crm.activix.ca/api/v2",
  syncFrequency: "Hourly",
  webhookStatusLabel: "Pending",
};

/** Mock only — real secrets never ship to the client in production. */
export const MOCK_CRM_SECRETS_CLIENT_VIEW: CrmIntegrationSecretsClient = {
  apiKeyMasked: "••••••••••••••••••••••••7f2a",
  secretRef: null,
};

/** Full persisted snapshot shape used for dirty detection and future save payload. */
export function getInitialPersistedSettings(): SettingsPersistedSnapshot {
  return {
    general,
    branding,
    dashboardDefaults,
    securityPolicy,
    crmIntegration,
    crmSecretsClientView: { ...MOCK_CRM_SECRETS_CLIENT_VIEW },
    users: initialUsers,
    mappingRows: SETTINGS_INITIAL_MAPPING_ROWS,
    costRules: initialCostRules,
    notificationRules: initialNotificationRules,
    notificationGlobalDefaults: initialNotificationGlobalDefaults,
  };
}

/** Alias for backward compatibility with previous module name. */
export const SETTINGS_INITIAL_SNAPSHOT = getInitialPersistedSettings();
