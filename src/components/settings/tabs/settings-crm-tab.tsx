import { SettingsField } from "@/components/settings/settings-field";
import { SettingsSectionIntro, SettingsMetricPill } from "@/components/settings/settings-form-controls";
import { SettingsTableHeadRow, SettingsTableShell } from "@/components/settings/settings-table-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { CrmIntegrationPublic, CrmIntegrationSecretsClient } from "@/lib/settings-domain";
import { crmErrorLog, crmSyncHistory } from "@/lib/settings-mock-data";
import { SETTINGS_FIELD_INPUT_CLASS } from "@/lib/settings-ui-constants";
import { CheckCircle2, Database, PlugZap } from "lucide-react";

const providers = ["Activix", "VinSolutions", "DealerSocket"] as const;
const syncOptions = ["Every 15 minutes", "Every 30 minutes", "Hourly", "Every 4 hours"] as const;

export function SettingsCrmTab({
  crmIntegration,
  onCrmIntegrationChange,
  crmSecretsClientView,
  onCrmSecretsClientChange,
}: {
  crmIntegration: CrmIntegrationPublic;
  onCrmIntegrationChange: (patch: Partial<CrmIntegrationPublic>) => void;
  /** Masked / placeholder only — real rotation via server + Vault (see settings-repository). */
  crmSecretsClientView: CrmIntegrationSecretsClient;
  onCrmSecretsClientChange: (patch: Partial<CrmIntegrationSecretsClient>) => void;
}) {
  return (
    <div className="space-y-4">
      <SettingsSectionIntro
        title="CRM integration"
        description="Connection target, credentials, and sync cadence for lead and appointment facts. Changes here affect nightly jobs and manual sync actions."
      />

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-emerald-500/15 bg-emerald-950/25 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-200/80">Connection</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400/90" />
            <p className="text-[15px] font-semibold tabular-nums text-emerald-100/95">Connected</p>
          </div>
          <p className="mt-1 text-[11px] text-emerald-200/70">API reachable · last health check OK</p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/30 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Last sync</p>
          <p className="mt-1.5 text-[15px] font-semibold text-zinc-100">Today, 1:08 PM</p>
          <p className="mt-1 text-[11px] text-zinc-500">Scheduled incremental</p>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/30 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Imported today</p>
          <p className="mt-1.5 text-[15px] font-semibold tabular-nums text-zinc-100">1,241</p>
          <p className="mt-1 text-[11px] text-zinc-500">8 job runs</p>
        </div>
        <div className="rounded-lg border border-amber-500/15 bg-amber-950/25 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-200/80">Quarantine</p>
          <p className="mt-1.5 text-[15px] font-semibold tabular-nums text-amber-100/95">21</p>
          <p className="mt-1 text-[11px] text-amber-200/65">Rows held for mapping / validation</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <p className="text-[13px] font-medium text-zinc-100">Endpoint</p>
          <SettingsField label="CRM Provider" hint="Current source for lead and sales sync.">
            <Select
              options={[...providers]}
              value={crmIntegration.provider}
              onChange={(e) => onCrmIntegrationChange({ provider: e.target.value })}
            />
          </SettingsField>
          <SettingsField label="API Base URL" hint="Connection endpoint used by backend sync jobs.">
            <input
              value={crmIntegration.apiBaseUrl}
              onChange={(e) => onCrmIntegrationChange({ apiBaseUrl: e.target.value })}
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </SettingsField>
          <SettingsField
            label="API Key / Token"
            hint="Masked for security. Rotations should use a server action — never persist raw secrets from this field to public jsonb."
          >
            <input
              value={crmSecretsClientView.apiKeyMasked}
              onChange={(e) => onCrmSecretsClientChange({ apiKeyMasked: e.target.value })}
              className={SETTINGS_FIELD_INPUT_CLASS}
              autoComplete="off"
            />
          </SettingsField>
          <SettingsField label="Webhook status" hint="Inbound events — optional for most Activix deployments.">
            <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-zinc-950/40 px-2.5 py-2">
              <Badge variant="warning">{crmIntegration.webhookStatusLabel}</Badge>
              <span className="text-[11px] text-zinc-500">Relay provisioning in progress</span>
            </div>
          </SettingsField>
        </div>

        <div className="space-y-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <p className="text-[13px] font-medium text-zinc-100">Sync</p>
          <SettingsField label="Sync Frequency" hint="How often automated sync runs occur.">
            <Select
              options={[...syncOptions]}
              value={crmIntegration.syncFrequency}
              onChange={(e) => onCrmIntegrationChange({ syncFrequency: e.target.value })}
            />
          </SettingsField>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-[12px]">
              <PlugZap className="h-3.5 w-3.5" />
              Test connection
            </Button>
            <Button size="sm" className="h-8 gap-1.5 text-[12px]">
              <Database className="h-3.5 w-3.5" />
              Run sync
            </Button>
            <Button variant="ghost" size="sm" className="h-8 text-[12px]">
              Retry failed
            </Button>
          </div>
          <div className="rounded-lg border border-white/[0.06] bg-zinc-950/35 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">Field mapping</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <SettingsMetricPill label="Mapped Fields" value="42 / 45" tone="success" />
              <SettingsMetricPill label="Needs Review" value="3" tone="warning" />
              <SettingsMetricPill label="Critical Gaps" value="0" tone="neutral" />
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">
              Review the three pending fields before the vendor&apos;s next schema push.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/25 p-3.5">
          <p className="text-[13px] font-medium text-zinc-100">Recent sync jobs</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">Scheduled and on-demand runs · same log stream as Data tools</p>
          <div className="mt-3">
            <SettingsTableShell tableClassName="min-w-[720px]">
              <SettingsTableHeadRow>
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">Time</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Result</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Rows</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Fail</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Duration</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Trigger</th>
                </tr>
              </SettingsTableHeadRow>
              <tbody>
                {crmSyncHistory.map((row) => (
                  <tr key={row.id} className="border-t border-white/[0.04] hover:bg-white/[0.02]">
                    <td className="px-3 py-2 text-[12px] text-zinc-400">{row.timestamp}</td>
                    <td className="px-3 py-2">
                      <Badge
                        variant={
                          row.result === "Success" ? "success" : row.result === "Warning" ? "warning" : "danger"
                        }
                      >
                        {row.result}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 tabular-nums text-[12px] text-zinc-400">{row.rowsProcessed}</td>
                    <td className="px-3 py-2 tabular-nums text-[12px] text-zinc-400">{row.failures}</td>
                    <td className="px-3 py-2 text-[12px] text-zinc-500">{row.duration}</td>
                    <td className="px-3 py-2 text-[12px] text-zinc-500">{row.triggerType}</td>
                  </tr>
                ))}
              </tbody>
            </SettingsTableShell>
          </div>
        </div>

        <div className="rounded-lg border border-rose-500/18 bg-rose-950/25 p-3.5">
          <p className="text-[13px] font-medium text-rose-100/95">Sync errors</p>
          <p className="mt-0.5 text-[11px] text-rose-200/65">Requires resolution before rows can promote from quarantine</p>
          <div className="mt-3 space-y-1.5">
            {crmErrorLog.map((entry) => (
              <div
                key={entry}
                className="rounded-md border border-rose-500/15 bg-zinc-950/40 px-2.5 py-1.5 text-[11px] text-rose-100/90"
              >
                {entry}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
