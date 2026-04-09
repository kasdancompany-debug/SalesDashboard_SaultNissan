import { SettingsField } from "@/components/settings/settings-field";
import { SettingsMetricPill } from "@/components/settings/settings-form-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  costModelBadgeClass,
  formatActiveRange,
  formatCad,
  formatMonthlyColumn,
  type CostRuleFormState,
} from "@/lib/settings-cost-rule-form";
import { costRuleSourceOptions, type CampaignCostRule } from "@/lib/settings-config";
import {
  settingsAttributionOptions,
  settingsCostModelOptions,
  settingsCostRuleStatusOptions,
  SETTINGS_FIELD_INPUT_CLASS,
} from "@/lib/settings-ui-constants";
import type { CampaignCostRuleStatus, CostAttributionType } from "@/lib/settings-config";
import { Calculator, Pencil, Plus, Search } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";

export function SettingsCostRulesTab({
  costRuleSearch,
  setCostRuleSearch,
  costRuleStatusFilter,
  setCostRuleStatusFilter,
  filteredCostRules,
  costRules,
  costRuleEditorOpen,
  costRuleEditingId,
  costRuleForm,
  setCostRuleForm,
  openNewCostRule,
  openEditCostRule,
  saveCostRule,
  cancelCostRuleEditor,
}: {
  costRuleSearch: string;
  setCostRuleSearch: (v: string) => void;
  costRuleStatusFilter: "All" | CampaignCostRuleStatus;
  setCostRuleStatusFilter: (v: "All" | CampaignCostRuleStatus) => void;
  filteredCostRules: CampaignCostRule[];
  costRules: CampaignCostRule[];
  costRuleEditorOpen: boolean;
  costRuleEditingId: string | null;
  costRuleForm: CostRuleFormState;
  setCostRuleForm: Dispatch<SetStateAction<CostRuleFormState>>;
  openNewCostRule: () => void;
  openEditCostRule: (rule: CampaignCostRule) => void;
  saveCostRule: () => void;
  cancelCostRuleEditor: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-white/[0.06] bg-zinc-950/35 px-3.5 py-3">
        <div className="flex gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-zinc-900/60">
            <Calculator className="h-4 w-4 text-zinc-400" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-zinc-100">Campaign cost rules</p>
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-zinc-500">
              Each rule binds a source or program to a <span className="text-zinc-400">cost model</span>, effective dates,
              and optional CPL/CPA fallbacks when invoices or ad totals are delayed. Finance uses the notes field on audit
              exports.
            </p>
          </div>
        </div>
        <Button size="sm" className="h-8 shrink-0 gap-1.5 text-[12px]" onClick={openNewCostRule}>
          <Plus className="h-3.5 w-3.5" />
          New rule
        </Button>
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-zinc-950/25 px-3.5 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Reporting impact</p>
        <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-zinc-500">
          <li>
            <span className="text-zinc-400">Fixed monthly</span> — spread across attributed leads in the active window for CPL views.
          </li>
          <li>
            <span className="text-zinc-400">Variable spend</span> — uses synced or entered totals; assumptions cover gaps until actuals post.
          </li>
          <li>
            <span className="text-zinc-400">Organic / no direct cost</span> — excludes paid media so executive ROI is not skewed by discretionary overhead.
          </li>
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
          <input
            value={costRuleSearch}
            onChange={(e) => setCostRuleSearch(e.target.value)}
            placeholder="Search label, source, notes…"
            className={`${SETTINGS_FIELD_INPUT_CLASS} pl-8`}
          />
        </div>
        <Select
          className="h-10 min-w-[132px]"
          options={["All", "Active", "Paused", "Draft"]}
          value={costRuleStatusFilter}
          onChange={(e) => setCostRuleStatusFilter(e.target.value as typeof costRuleStatusFilter)}
        />
      </div>

      {costRuleEditorOpen && (
        <div className="rounded-lg border border-white/[0.08] bg-zinc-900/35 p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold text-zinc-100">
                {costRuleEditingId ? "Edit rule" : "New rule"}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                Assign a normalized source, set the model and dates, and keep notes aligned with how finance accrues spend.
              </p>
            </div>
            <Button size="sm" variant="ghost" className="h-8 text-[12px] text-zinc-500 hover:text-zinc-200" onClick={cancelCostRuleEditor}>
              Close
            </Button>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <SettingsField
              label="Campaign / label"
              hint="Shown in reports and this table (e.g. Meta — Oil Change Promo)."
            >
              <input
                value={costRuleForm.campaignLabel}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, campaignLabel: e.target.value }))}
                placeholder="Campaign or program name"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </SettingsField>
            <SettingsField label="Assigned source" hint="Maps CRM leads to this rule for attribution.">
              <Select
                options={costRuleSourceOptions}
                value={costRuleForm.assignedSource}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, assignedSource: e.target.value }))}
                className="h-10"
              />
            </SettingsField>
            <SettingsField label="Cost model" hint="Drives how fixed vs variable dollars roll into ROI.">
              <Select
                options={[...settingsCostModelOptions]}
                value={costRuleForm.costModel}
                onChange={(e) =>
                  setCostRuleForm((p) => ({ ...p, costModel: e.target.value as CostRuleFormState["costModel"] }))
                }
                className="h-10"
              />
            </SettingsField>
            <SettingsField
              label="Monthly fixed (CAD)"
              hint="Leave blank for pure variable; ignored when model is Variable Spend."
            >
              <input
                value={costRuleForm.monthlyFixedCad}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, monthlyFixedCad: e.target.value }))}
                placeholder="e.g. 899"
                inputMode="decimal"
                className={SETTINGS_FIELD_INPUT_CLASS}
                disabled={costRuleForm.costModel === "Variable Spend"}
              />
            </SettingsField>
            <SettingsField label="Variable spend summary" hint="API sync, MTD manual entry, or em dash when none.">
              <input
                value={costRuleForm.variableSpendSummary}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, variableSpendSummary: e.target.value }))}
                placeholder="e.g. Synced daily from ad account"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </SettingsField>
            <SettingsField label="Active from" hint="Leads outside this window use the next matching rule if any.">
              <input
                type="date"
                value={costRuleForm.dateStart}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, dateStart: e.target.value }))}
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </SettingsField>
            <SettingsField label="Active to (optional)" hint="Leave blank for ongoing programs.">
              <input
                type="date"
                value={costRuleForm.dateEnd}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, dateEnd: e.target.value }))}
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </SettingsField>
            <SettingsField label="Attribution type" hint="How costs join to leads in the attribution model.">
              <Select
                options={[...settingsAttributionOptions]}
                value={costRuleForm.attributionType}
                onChange={(e) =>
                  setCostRuleForm((p) => ({ ...p, attributionType: e.target.value as CostAttributionType }))
                }
                className="h-10"
              />
            </SettingsField>
            <SettingsField label="Status" hint="Draft rules are visible here but excluded from live ROI until activated.">
              <Select
                options={[...settingsCostRuleStatusOptions]}
                value={costRuleForm.status}
                onChange={(e) =>
                  setCostRuleForm((p) => ({ ...p, status: e.target.value as CampaignCostRuleStatus }))
                }
                className="h-10"
              />
            </SettingsField>
            <SettingsField label="CPL assumption (CAD)" hint="Used when actual spend is incomplete for the period.">
              <input
                value={costRuleForm.cplAssumptionCad}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, cplAssumptionCad: e.target.value }))}
                placeholder="Optional"
                inputMode="decimal"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </SettingsField>
            <SettingsField label="CPA assumption (CAD)" hint="Cost per booked appointment fallback for funnel ROI.">
              <input
                value={costRuleForm.cpaAssumptionCad}
                onChange={(e) => setCostRuleForm((p) => ({ ...p, cpaAssumptionCad: e.target.value }))}
                placeholder="Optional"
                inputMode="decimal"
                className={SETTINGS_FIELD_INPUT_CLASS}
              />
            </SettingsField>
            <div className="md:col-span-2 xl:col-span-3">
              <SettingsField label="Notes" hint="Invoice refs, agency fees, or allocation policy — visible on audit export.">
                <textarea
                  value={costRuleForm.notes}
                  onChange={(e) => setCostRuleForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={3}
                  placeholder="Explain how finance should interpret this rule…"
                  className={`${SETTINGS_FIELD_INPUT_CLASS} min-h-[88px] resize-y py-2`}
                />
              </SettingsField>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={cancelCostRuleEditor}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveCostRule} disabled={!costRuleForm.campaignLabel.trim()}>
              {costRuleEditingId ? "Save changes" : "Create rule"}
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <SettingsMetricPill
          label="Active rules"
          value={String(costRules.filter((r) => r.status === "Active").length)}
          tone="success"
        />
        <SettingsMetricPill
          label="Paused"
          value={String(costRules.filter((r) => r.status === "Paused").length)}
          tone="warning"
        />
        <SettingsMetricPill
          label="Draft"
          value={String(costRules.filter((r) => r.status === "Draft").length)}
          tone="neutral"
        />
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-zinc-950/30">
        <table className="w-full min-w-[960px] border-collapse text-[13px]">
          <thead className="border-b border-white/[0.06] bg-zinc-950/60 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
            <tr>
              <th className="px-3 py-2.5 text-left font-semibold">Campaign / source</th>
              <th className="px-3 py-2.5 text-left font-semibold">Model</th>
              <th className="px-3 py-2.5 text-left font-semibold">Monthly</th>
              <th className="px-3 py-2.5 text-left font-semibold">Variable</th>
              <th className="px-3 py-2.5 text-left font-semibold">Effective</th>
              <th className="px-3 py-2.5 text-left font-semibold">Attribution</th>
              <th className="px-3 py-2.5 text-left font-semibold">Status</th>
              <th className="px-3 py-2.5 text-left font-semibold"></th>
            </tr>
          </thead>
          <tbody>
            {filteredCostRules.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-12 text-center text-[12px] text-zinc-500">
                  No rules match these filters. Adjust search or status, or create a new rule.
                </td>
              </tr>
            ) : (
              filteredCostRules.map((rule) => (
                <tr
                  key={rule.id}
                  className="border-t border-white/[0.04] align-top transition-colors hover:bg-white/[0.02]"
                >
                  <td className="px-3 py-2.5">
                    <p className="text-[13px] font-medium text-zinc-100">{rule.campaignLabel}</p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      Source <span className="text-zinc-400">{rule.assignedSource}</span>
                      {(rule.cplAssumptionCad !== null || rule.cpaAssumptionCad !== null) && (
                        <span className="ml-1.5 text-zinc-600">
                          · CPL {formatCad(rule.cplAssumptionCad)} · CPA {formatCad(rule.cpaAssumptionCad)}
                        </span>
                      )}
                    </p>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-medium ${costModelBadgeClass(rule.costModel)}`}
                    >
                      {rule.costModel}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-[12px] text-zinc-300">{formatMonthlyColumn(rule)}</td>
                  <td className="max-w-[200px] px-3 py-2.5 text-[12px] text-zinc-400" title={rule.variableSpendSummary}>
                    <span className="line-clamp-2">{rule.variableSpendSummary}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-[11px] text-zinc-400">
                    {formatActiveRange(rule.dateStart, rule.dateEnd)}
                  </td>
                  <td className="px-3 py-2.5 text-[12px] text-zinc-400">{rule.attributionType}</td>
                  <td className="px-3 py-2.5">
                    <Badge
                      variant={rule.status === "Active" ? "success" : rule.status === "Paused" ? "warning" : "neutral"}
                    >
                      {rule.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-[11px] text-zinc-400 hover:text-zinc-100"
                      onClick={() => openEditCostRule(rule)}
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
