/**
 * Supabase (or API) boundary — **not implemented**. All functions are stubs.
 *
 * Suggested implementation map:
 * | Function | Suggested target |
 * |----------|------------------|
 * | `loadDealershipSettings` | `select * from dealership_settings where dealership_id = $1` |
 * | `persistFullDealershipSettings` | Single jsonb upsert or transactional multi-table write |
 * | `persistGeneralSettings` | `update dealership_settings set general = $2` |
 * | `persistUsers` | `profiles` + `user_roles`; invites via Auth admin API |
 * | `persistCrmIntegrationPublic` | `crm_integrations` non-secret columns |
 * | `rotateCrmApiSecret` | Edge Function + Vault; **never** pass raw key through this file from client |
 */

import type {
  BrandingSettings,
  CrmIntegrationPublic,
  CrmIntegrationSecretsClient,
  DashboardUiDefaults,
  DealershipUserRow,
  GeneralSettings,
  LeadSourceMappingRow,
  NotificationRulesState,
  SecurityPolicySettings,
  SettingsPersistedSnapshot,
} from "@/lib/settings-domain";
import type { CampaignCostRule, NotificationGlobalDefaults } from "@/lib/settings-config";
import { getInitialPersistedSettings } from "@/lib/settings-mock-state";

export async function loadDealershipSettings(dealershipId: string): Promise<SettingsPersistedSnapshot> {
  void dealershipId;
  // SUPABASE READ: `select` dealership_settings + related rows; assemble SettingsPersistedSnapshot
  return getInitialPersistedSettings();
}

export async function persistFullDealershipSettings(snapshot: SettingsPersistedSnapshot): Promise<void> {
  // SUPABASE WRITE: transactional save — orchestrate section writers or single jsonb upsert
  await persistGeneralSettings(snapshot.general);
  await persistBrandingSettings(snapshot.branding);
  await persistDashboardDefaults(snapshot.dashboardDefaults);
  await persistSecurityPolicy(snapshot.securityPolicy);
  await persistCrmIntegrationPublic(snapshot.crmIntegration);
  await persistCrmIntegrationSecretRef(snapshot.crmSecretsClientView);
  await persistUsers(snapshot.users);
  await persistLeadSourceMappings(snapshot.mappingRows);
  await persistCostRules(snapshot.costRules);
  await persistNotificationSettings(snapshot.notificationRules, snapshot.notificationGlobalDefaults);
}

export async function persistGeneralSettings(general: GeneralSettings): Promise<void> {
  void general;
  // SUPABASE WRITE: `dealership_settings.general` jsonb (or column set)
  await Promise.resolve();
}

export async function persistBrandingSettings(branding: BrandingSettings): Promise<void> {
  void branding;
  // SUPABASE WRITE: `dealership_settings.branding` jsonb
  await Promise.resolve();
}

export async function persistDashboardDefaults(defaults: DashboardUiDefaults): Promise<void> {
  void defaults;
  // SUPABASE WRITE: `dealership_settings.dashboard_defaults` jsonb
  await Promise.resolve();
}

export async function persistSecurityPolicy(policy: SecurityPolicySettings): Promise<void> {
  void policy;
  // SUPABASE WRITE: `dealership_settings.security_policy` jsonb + align Auth provider settings if needed
  await Promise.resolve();
}

export async function persistCrmIntegrationPublic(crm: CrmIntegrationPublic): Promise<void> {
  void crm;
  // SUPABASE WRITE: `crm_integrations` public columns (provider, api_base_url, sync_frequency, …)
  await Promise.resolve();
}

/**
 * Secrets: call from **server action** or Edge only. Client passes rotation intent, not raw keys.
 */
export async function persistCrmIntegrationSecretRef(secret: CrmIntegrationSecretsClient): Promise<void> {
  void secret;
  // SUPABASE WRITE: store `vault_secret_id` / encrypted ref only — not the key body from browser
  await Promise.resolve();
}

export async function persistUsers(users: DealershipUserRow[]): Promise<void> {
  void users;
  // SUPABASE WRITE: `profiles`, `user_roles`; use RLS + service role for admin mutations
  await Promise.resolve();
}

export async function persistLeadSourceMappings(rows: LeadSourceMappingRow[]): Promise<void> {
  void rows;
  // SUPABASE WRITE: `lead_source_mappings` table
  await Promise.resolve();
}

export async function persistCostRules(rules: CampaignCostRule[]): Promise<void> {
  void rules;
  // SUPABASE WRITE: `campaign_cost_rules` table
  await Promise.resolve();
}

export async function persistNotificationSettings(
  rules: NotificationRulesState,
  defaults: NotificationGlobalDefaults,
): Promise<void> {
  void rules;
  void defaults;
  // SUPABASE WRITE: `notification_rules` + `notification_global_defaults`
  await Promise.resolve();
}
