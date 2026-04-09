import { SettingsField } from "@/components/settings/settings-field";
import { SettingsSectionIntro } from "@/components/settings/settings-form-controls";
import { Select } from "@/components/ui/select";
import { SETTINGS_FIELD_INPUT_CLASS } from "@/lib/settings-ui-constants";
import type { GeneralSettings } from "@/lib/settings-domain";

export function SettingsGeneralTab({
  generalSettings,
  onGeneralChange,
  inlineFieldErrors,
  onClearWebsiteError,
}: {
  generalSettings: GeneralSettings;
  onGeneralChange: (patch: Partial<GeneralSettings>) => void;
  inlineFieldErrors: { website?: string };
  onClearWebsiteError: () => void;
}) {
  return (
    <div className="space-y-4">
      <SettingsSectionIntro
        title="Organization profile"
        description="Legal name, contact points, and time boundaries used for dashboards, scheduled reports, and exported files across this workspace."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <SettingsField label="Dealership Name" hint="Shown on reports and exported files.">
          <input
            value={generalSettings.dealershipName}
            onChange={(e) => onGeneralChange({ dealershipName: e.target.value })}
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
        </SettingsField>
        <SettingsField label="Platform Name" hint="Primary product name shown in navigation and headings.">
          <input
            value={generalSettings.platformName}
            onChange={(e) => onGeneralChange({ platformName: e.target.value })}
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
        </SettingsField>
        <SettingsField label="Store Address" hint="Used in reports and account metadata.">
          <input
            value={generalSettings.storeAddress}
            onChange={(e) => onGeneralChange({ storeAddress: e.target.value })}
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
        </SettingsField>
        <SettingsField label="Phone Number" hint="Displayed in contact and support references.">
          <input
            value={generalSettings.phoneNumber}
            onChange={(e) => onGeneralChange({ phoneNumber: e.target.value })}
            className={SETTINGS_FIELD_INPUT_CLASS}
          />
        </SettingsField>
        <SettingsField
          label="Website"
          hint="Clickable destination in reports and profile details."
          error={inlineFieldErrors.website}
        >
          <input
            value={generalSettings.website}
            onChange={(e) => {
              onClearWebsiteError();
              onGeneralChange({ website: e.target.value });
            }}
            className={`${SETTINGS_FIELD_INPUT_CLASS} ${inlineFieldErrors.website ? "border-rose-400/40" : ""}`}
            aria-invalid={inlineFieldErrors.website ? true : undefined}
          />
        </SettingsField>
        <SettingsField label="Timezone" hint="Defines day/week boundaries for analytics.">
          <Select
            options={["America/Toronto", "America/Vancouver", "America/New_York"]}
            value={generalSettings.timezone}
            onChange={(e) => onGeneralChange({ timezone: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="Currency" hint="Applies to CPL, CPS, and financial KPIs.">
          <Select
            options={["CAD", "USD"]}
            value={generalSettings.currency}
            onChange={(e) => onGeneralChange({ currency: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="Reporting Week Start Day" hint="Used in weekly trend and leaderboard reporting.">
          <Select
            options={["Monday", "Sunday"]}
            value={generalSettings.weekStartDay}
            onChange={(e) => onGeneralChange({ weekStartDay: e.target.value })}
          />
        </SettingsField>
        <SettingsField label="Default Dashboard Date Range" hint="Default preset on load and reset actions.">
          <Select
            options={["Last 30 days", "Last 90 days", "Current month", "Custom range"]}
            value={generalSettings.defaultDateRange}
            onChange={(e) => onGeneralChange({ defaultDateRange: e.target.value })}
          />
        </SettingsField>
      </div>
    </div>
  );
}
