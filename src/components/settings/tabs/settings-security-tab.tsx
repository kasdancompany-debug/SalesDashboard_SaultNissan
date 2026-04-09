import { SettingsField } from "@/components/settings/settings-field";
import { SettingsSectionIntro, SettingsToggleRow } from "@/components/settings/settings-form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { SecurityPolicySettings } from "@/lib/settings-domain";
import { SETTINGS_FIELD_INPUT_CLASS } from "@/lib/settings-ui-constants";
import { LogOut, Lock, ScrollText } from "lucide-react";

const passwordOptions: SecurityPolicySettings["passwordComplexity"][] = [
  "Standard (8+ chars)",
  "Strong (12+ chars, mixed case, symbol)",
  "Very Strong (14+ chars, mixed case, symbol, number)",
];

export function SettingsSecurityTab({
  securityPolicy,
  onSecurityPolicyChange,
  confirmForceLogout,
  setConfirmForceLogout,
}: {
  securityPolicy: SecurityPolicySettings;
  onSecurityPolicyChange: (patch: Partial<SecurityPolicySettings>) => void;
  confirmForceLogout: boolean;
  setConfirmForceLogout: (v: boolean) => void;
}) {
  return (
    <div className="space-y-4">
      <SettingsSectionIntro
        title="Access & sessions"
        description="Sign-up policy, allowed domains, session limits, and audit visibility for this workspace. Changes apply on next login where noted."
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5 xl:col-span-2">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-zinc-500" strokeWidth={2} />
            <p className="text-[13px] font-medium text-zinc-100">Access policy</p>
          </div>
          <SettingsToggleRow
            title="Invite-only access"
            subtitle="Only invited users can create accounts for this dashboard."
            checked={securityPolicy.inviteOnly}
            onCheckedChange={(checked) => onSecurityPolicyChange({ inviteOnly: checked })}
          />
          <SettingsToggleRow
            title="Allow public signup"
            subtitle="Let anyone with the URL request access. Recommended to keep off."
            checked={securityPolicy.allowPublicSignup}
            onCheckedChange={(checked) => onSecurityPolicyChange({ allowPublicSignup: checked })}
          />
          <SettingsField
            label="Allowed email domains"
            hint="Only users with these domains can be invited or sign up. Separate with commas."
          >
            <input
              value={securityPolicy.allowedEmailDomains}
              onChange={(e) => onSecurityPolicyChange({ allowedEmailDomains: e.target.value })}
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </SettingsField>
          <SettingsToggleRow
            title="Require password reset on invite"
            subtitle="Invited users must create a new password at first login."
            checked={securityPolicy.requirePasswordResetOnInvite}
            onCheckedChange={(checked) => onSecurityPolicyChange({ requirePasswordResetOnInvite: checked })}
          />
        </div>

        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-zinc-100">Two-factor auth</p>
            <Badge variant="success">Enforced</Badge>
          </div>
          <p className="text-[11px] leading-relaxed text-zinc-500">
            Admin and General Manager roles require 2FA at sign-in.
          </p>
          <div className="rounded-md border border-emerald-500/15 bg-emerald-950/30 p-2 text-[11px] text-emerald-200/90">
            4 of 4 privileged users enrolled
          </div>
          <Button size="sm" variant="ghost" className="h-8 text-[12px]">
            Manage enrollment
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <p className="text-[13px] font-medium text-zinc-100">Session & passwords</p>
          <SettingsField
            label="Session timeout (minutes)"
            hint="Users are signed out after this amount of inactivity."
          >
            <input
              type="number"
              value={securityPolicy.sessionTimeoutMinutes}
              onChange={(e) =>
                onSecurityPolicyChange({ sessionTimeoutMinutes: Number(e.target.value) || 0 })
              }
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </SettingsField>
          <SettingsField label="Password complexity" hint="Choose complexity level for all user passwords.">
            <Select
              options={passwordOptions}
              value={securityPolicy.passwordComplexity}
              onChange={(e) =>
                onSecurityPolicyChange({
                  passwordComplexity: e.target.value as SecurityPolicySettings["passwordComplexity"],
                })
              }
            />
          </SettingsField>
        </div>

        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <p className="text-[13px] font-medium text-zinc-100">Monitoring</p>
          <SettingsToggleRow
            title="Suspicious login alerts"
            subtitle="Notify admins when login behavior appears unusual."
            checked={securityPolicy.suspiciousLoginAlerts}
            onCheckedChange={(checked) => onSecurityPolicyChange({ suspiciousLoginAlerts: checked })}
          />
          <div className="rounded-lg border border-white/[0.06] bg-zinc-950/40 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <ScrollText className="h-3.5 w-3.5 text-zinc-500" />
                <p className="text-[12px] font-medium text-zinc-200">Audit log</p>
              </div>
              <Badge variant="neutral">365 days</Badge>
            </div>
            <p className="mt-1 text-[11px] text-zinc-500">
              Sign-ins, role changes, password resets, and critical settings changes.
            </p>
            <Button size="sm" variant="ghost" className="mt-2 h-8 text-[12px]">
              Open audit log
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-rose-500/18 bg-rose-950/30 px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-rose-100/95">Terminate all sessions</p>
            <p className="mt-1 text-[11px] text-rose-200/65">
              Signs every user out on all devices. Use if credentials may be compromised.
            </p>
          </div>
          {!confirmForceLogout ? (
            <Button variant="danger" size="sm" className="h-8 gap-1.5 text-[12px]" onClick={() => setConfirmForceLogout(true)}>
              <LogOut className="h-3.5 w-3.5" />
              Sign out everyone
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="danger" size="sm" className="h-8 text-[12px]">
                Confirm
              </Button>
              <Button variant="ghost" size="sm" className="h-8 text-[12px]" onClick={() => setConfirmForceLogout(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
