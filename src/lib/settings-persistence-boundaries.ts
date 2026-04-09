/**
 * Named save boundaries per settings section. The dashboard calls `saveFullPersistedSettings`
 * on "Save changes"; you can later wire per-tab saves to individual `persist*` calls.
 *
 * All implementations delegate to `settings-repository.ts` stubs until Supabase exists.
 */

import type { SettingsPersistedSnapshot, SettingsSectionId } from "@/lib/settings-domain";
import * as repo from "@/lib/settings-repository";

/** Full save — matches sticky "Save changes" bar. */
export async function saveFullPersistedSettings(snapshot: SettingsPersistedSnapshot): Promise<void> {
  await repo.persistFullDealershipSettings(snapshot);
}

/** Optional granular saves (e.g. per-tab primary button later). */
export async function saveSection(
  section: SettingsSectionId,
  snapshot: SettingsPersistedSnapshot,
): Promise<void> {
  switch (section) {
    case "general":
      await repo.persistGeneralSettings(snapshot.general);
      return;
    case "branding":
      await repo.persistBrandingSettings(snapshot.branding);
      return;
    case "dashboardDefaults":
      await repo.persistDashboardDefaults(snapshot.dashboardDefaults);
      return;
    case "securityPolicy":
      await repo.persistSecurityPolicy(snapshot.securityPolicy);
      return;
    case "crmIntegration":
      await repo.persistCrmIntegrationPublic(snapshot.crmIntegration);
      return;
    case "crmSecretsClientView":
      await repo.persistCrmIntegrationSecretRef(snapshot.crmSecretsClientView);
      return;
    case "users":
      await repo.persistUsers(snapshot.users);
      return;
    case "mappingRows":
      await repo.persistLeadSourceMappings(snapshot.mappingRows);
      return;
    case "costRules":
      await repo.persistCostRules(snapshot.costRules);
      return;
    case "notifications":
      await repo.persistNotificationSettings(
        snapshot.notificationRules,
        snapshot.notificationGlobalDefaults,
      );
      return;
    default: {
      const _exhaustive: never = section;
      return _exhaustive;
    }
  }
}
