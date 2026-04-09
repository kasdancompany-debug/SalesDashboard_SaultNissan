import { SettingsField } from "@/components/settings/settings-field";
import { SettingsSectionIntro, SettingsToggleRow } from "@/components/settings/settings-form-controls";
import { Select } from "@/components/ui/select";
import type { DashboardUiDefaults } from "@/lib/settings-domain";

const datePresets = ["Last 30 days", "Last 90 days", "Current month", "Custom range"] as const;
const landingPages = ["Overview", "Sales Leaderboard", "Lead Sources", "Trends"] as const;

export function SettingsDashboardDefaultsTab({
  dashboardDefaults,
  onDashboardDefaultsChange,
}: {
  dashboardDefaults: DashboardUiDefaults;
  onDashboardDefaultsChange: (patch: Partial<DashboardUiDefaults>) => void;
}) {
  return (
    <div className="space-y-4">
      <SettingsSectionIntro
        title="Dashboard defaults"
        description="Initial date range, landing view, and UI preferences for new sessions. Individual users can still override in their browser."
      />
      <div className="grid gap-4 md:grid-cols-2">
      <SettingsField label="Default Date Preset" hint="Applied for new sessions and resets.">
        <Select
          options={[...datePresets]}
          value={dashboardDefaults.defaultDatePreset}
          onChange={(e) => onDashboardDefaultsChange({ defaultDatePreset: e.target.value })}
        />
      </SettingsField>
      <SettingsField label="Default Landing Page" hint="Where users land after login.">
        <Select
          options={[...landingPages]}
          value={dashboardDefaults.defaultLandingPage}
          onChange={(e) => onDashboardDefaultsChange({ defaultLandingPage: e.target.value })}
        />
      </SettingsField>
      <SettingsToggleRow
        title="Persist user filters per browser"
        subtitle="Keeps last-used filters for each user."
        checked={dashboardDefaults.persistFiltersPerBrowser}
        onCheckedChange={(checked) => onDashboardDefaultsChange({ persistFiltersPerBrowser: checked })}
      />
      <SettingsToggleRow
        title="Show executive tips panel by default"
        subtitle="Displays recommendations card on Overview."
        checked={dashboardDefaults.showExecutiveTipsPanel}
        onCheckedChange={(checked) => onDashboardDefaultsChange({ showExecutiveTipsPanel: checked })}
      />
      </div>
    </div>
  );
}
