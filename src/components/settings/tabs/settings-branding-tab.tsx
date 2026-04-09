import { SettingsField } from "@/components/settings/settings-field";
import { SettingsLogoUploadCard, SettingsSectionIntro } from "@/components/settings/settings-form-controls";
import { SETTINGS_FIELD_INPUT_CLASS } from "@/lib/settings-ui-constants";
import type { BrandingSettings } from "@/lib/settings-domain";

export function SettingsBrandingTab({
  brandingSettings,
  onBrandingChange,
  inlineFieldErrors,
  onClearSupportEmailError,
  onClearAccentError,
}: {
  brandingSettings: BrandingSettings;
  onBrandingChange: (patch: Partial<BrandingSettings>) => void;
  inlineFieldErrors: { supportEmail?: string; accentColor?: string };
  onClearSupportEmailError: () => void;
  onClearAccentError: () => void;
}) {
  return (
    <div className="space-y-4">
      <SettingsSectionIntro
        title="Brand & communications"
        description="Logos and sender identity for the in-app shell, PDF exports, and notification email (from / reply-to)."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <p className="text-[13px] font-medium text-zinc-100">Logos</p>
          <p className="text-[11px] text-zinc-500">
            Light and dark variants for reports on both white and tinted backgrounds.
          </p>
          <SettingsLogoUploadCard
            label="Light Logo"
            fileName={brandingSettings.lightLogoName}
            onUpload={() => onBrandingChange({ lightLogoName: "sault-nissan-light-v2.png" })}
          />
          <SettingsLogoUploadCard
            label="Dark Logo"
            fileName={brandingSettings.darkLogoName}
            onUpload={() => onBrandingChange({ darkLogoName: "sault-nissan-dark-v2.png" })}
          />
        </div>

        <div className="space-y-4">
          <SettingsField label="Primary Brand Label" hint="Shown in the app shell and report cover.">
            <input
              value={brandingSettings.primaryBrandLabel}
              onChange={(e) => onBrandingChange({ primaryBrandLabel: e.target.value })}
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </SettingsField>
          <SettingsField label="Email Sender Name" hint="Displayed as sender in notification emails.">
            <input
              value={brandingSettings.emailSenderName}
              onChange={(e) => onBrandingChange({ emailSenderName: e.target.value })}
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </SettingsField>
          <SettingsField
            label="Support Email Address"
            hint="Used in user-facing support links and alerts."
            error={inlineFieldErrors.supportEmail}
          >
            <input
              value={brandingSettings.supportEmail}
              onChange={(e) => {
                onClearSupportEmailError();
                onBrandingChange({ supportEmail: e.target.value });
              }}
              className={`${SETTINGS_FIELD_INPUT_CLASS} ${inlineFieldErrors.supportEmail ? "border-rose-400/40" : ""}`}
              aria-invalid={inlineFieldErrors.supportEmail ? true : undefined}
            />
          </SettingsField>
          <SettingsField
            label="Accent Color"
            hint="Optional: influences chips, highlights, and action accents."
            error={inlineFieldErrors.accentColor}
          >
            <div className="flex items-center gap-2">
              <input
                value={brandingSettings.accentColor}
                onChange={(e) => {
                  onClearAccentError();
                  onBrandingChange({ accentColor: e.target.value });
                }}
                className={`${SETTINGS_FIELD_INPUT_CLASS} ${inlineFieldErrors.accentColor ? "border-rose-400/40" : ""}`}
                aria-invalid={inlineFieldErrors.accentColor ? true : undefined}
              />
              <div
                className="h-10 w-10 rounded-md border border-white/[0.12]"
                style={{ backgroundColor: brandingSettings.accentColor }}
                aria-label="Accent color preview"
              />
            </div>
          </SettingsField>
        </div>
      </div>
    </div>
  );
}
