/**
 * Validation + re-exports for Settings persisted state.
 * Initial rows live in `settings-mock-state.ts`; types in `settings-domain.ts`.
 */

import type { SettingsPersistedSnapshot } from "@/lib/settings-domain";

export type { SettingsPersistedSnapshot } from "@/lib/settings-domain";
export {
  SETTINGS_INITIAL_MAPPING_ROWS,
  SETTINGS_INITIAL_SNAPSHOT,
  getInitialPersistedSettings,
} from "@/lib/settings-mock-state";

export function validateSettingsSnapshot(s: SettingsPersistedSnapshot): string | null {
  const web = s.general.website.trim();
  if (!web) return "Website is required.";
  try {
    const u = new URL(web.includes("://") ? web : `https://${web}`);
    if (!u.hostname || u.hostname.length < 3) throw new Error();
  } catch {
    return "Enter a valid website URL (e.g. https://dealership.ca).";
  }

  const support = s.branding.supportEmail.trim();
  if (!support) return "Support email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support)) {
    return "Support email must be a valid address.";
  }

  const hex = s.branding.accentColor.trim();
  if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) {
    return "Accent color must be a hex value like #22d3ee.";
  }

  return null;
}
