import {
  SettingsInlineEmpty,
  SettingsInlineError,
} from "@/components/settings/settings-inline-feedback";
import { SettingsTableHeadRow, SettingsTableShell } from "@/components/settings/settings-table-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { SETTINGS_FIELD_INPUT_CLASS, settingsMappingNormalizedSourceOptions } from "@/lib/settings-ui-constants";
import { GitMerge, Plus, Search } from "lucide-react";
import type { LeadSourceMappingRow } from "@/lib/settings-domain";
import type { Dispatch, SetStateAction } from "react";

export type MappingRow = LeadSourceMappingRow;

export function SettingsSourceMappingTab({
  sourceMappingsError,
  onRetry,
  filteredMappings,
  mappingSearch,
  setMappingSearch,
  mappingStatusFilter,
  setMappingStatusFilter,
  showNewRule,
  setShowNewRule,
  newRule,
  setNewRule,
  addNewMappingRule,
  selectedMergeIds,
  setSelectedMergeIds,
  mergeSelectedMappings,
  editingMapId,
  setEditingMapId,
  saveMappingEdit,
}: {
  sourceMappingsError: boolean;
  onRetry: () => void;
  filteredMappings: MappingRow[];
  mappingSearch: string;
  setMappingSearch: (v: string) => void;
  mappingStatusFilter: "All" | "Mapped" | "Unmapped" | "Needs Review";
  setMappingStatusFilter: (v: "All" | "Mapped" | "Unmapped" | "Needs Review") => void;
  showNewRule: boolean;
  setShowNewRule: Dispatch<SetStateAction<boolean>>;
  newRule: {
    rawSource: string;
    normalizedSource: string;
    campaignBucket: string;
    channelType: string;
  };
  setNewRule: Dispatch<
    SetStateAction<{
      rawSource: string;
      normalizedSource: string;
      campaignBucket: string;
      channelType: string;
    }>
  >;
  addNewMappingRule: () => void;
  selectedMergeIds: string[];
  setSelectedMergeIds: Dispatch<SetStateAction<string[]>>;
  mergeSelectedMappings: () => void;
  editingMapId: string | null;
  setEditingMapId: Dispatch<SetStateAction<string | null>>;
  saveMappingEdit: (
    id: string,
    updates: Partial<{
      normalizedSource: string;
      campaignBucket: string;
      channelType: string;
      status: "Mapped" | "Unmapped" | "Needs Review";
    }>,
  ) => void;
}) {
  if (sourceMappingsError) {
    return <SettingsInlineError onRetry={onRetry} />;
  }
  if (filteredMappings.length === 0) {
    return <SettingsInlineEmpty text="No lead source mappings found for this account." />;
  }

  const normOptions = [...settingsMappingNormalizedSourceOptions];

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-white/[0.06] bg-zinc-950/30 px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-zinc-100">Source mapping</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
              Map CRM raw strings to normalized labels used in attribution, cost rules, and executive rollups.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button variant="ghost" size="sm" className="h-8 gap-1 text-[12px]" onClick={mergeSelectedMappings}>
              <GitMerge className="h-3.5 w-3.5" />
              Merge
            </Button>
            <Button size="sm" className="h-8 gap-1 text-[12px]" onClick={() => setShowNewRule((prev) => !prev)}>
              <Plus className="h-3.5 w-3.5" />
              Add rule
            </Button>
          </div>
        </div>

        <div className="mt-3 grid gap-2 md:grid-cols-[1.4fr_minmax(200px,1fr)_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-600" />
            <input
              value={mappingSearch}
              onChange={(e) => setMappingSearch(e.target.value)}
              placeholder="Raw value, normalized label, bucket…"
              className={`${SETTINGS_FIELD_INPUT_CLASS} pl-8`}
            />
          </div>
          <Select
            className="h-10"
            options={["All", "Mapped", "Unmapped", "Needs Review"]}
            value={mappingStatusFilter}
            onChange={(e) =>
              setMappingStatusFilter(e.target.value as "All" | "Mapped" | "Unmapped" | "Needs Review")
            }
          />
          <div className="flex h-10 items-center justify-center rounded-lg border border-white/[0.06] bg-zinc-950/40 px-3 text-[11px] tabular-nums text-zinc-500">
            {filteredMappings.length} rows
          </div>
        </div>
      </div>

      {showNewRule && (
        <div className="rounded-lg border border-white/[0.08] bg-zinc-900/35 p-3.5">
          <p className="text-[13px] font-semibold text-zinc-100">New mapping</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Enter the exact CRM string, then assign the canonical source and channel metadata.
          </p>
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
            <input
              value={newRule.rawSource}
              onChange={(e) => setNewRule((prev) => ({ ...prev, rawSource: e.target.value }))}
              placeholder="Raw CRM value"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
            <Select
              className="h-10"
              options={normOptions}
              value={newRule.normalizedSource}
              onChange={(e) => setNewRule((prev) => ({ ...prev, normalizedSource: e.target.value }))}
            />
            <input
              value={newRule.campaignBucket}
              onChange={(e) => setNewRule((prev) => ({ ...prev, campaignBucket: e.target.value }))}
              placeholder="Campaign bucket"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
            <input
              value={newRule.channelType}
              onChange={(e) => setNewRule((prev) => ({ ...prev, channelType: e.target.value }))}
              placeholder="Channel (e.g. Paid Social)"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button size="sm" variant="ghost" className="h-8 text-[12px]" onClick={() => setShowNewRule(false)}>
              Cancel
            </Button>
            <Button size="sm" className="h-8 text-[12px]" onClick={addNewMappingRule}>
              Save
            </Button>
          </div>
        </div>
      )}

      <SettingsTableShell>
        <SettingsTableHeadRow>
          <tr>
            <th className="px-3 py-2.5 text-left font-semibold"></th>
            <th className="px-3 py-2.5 text-left font-semibold">Raw value</th>
            <th className="px-3 py-2.5 text-left font-semibold">Normalized</th>
            <th className="px-3 py-2.5 text-left font-semibold">Campaign</th>
            <th className="px-3 py-2.5 text-left font-semibold">Channel</th>
            <th className="px-3 py-2.5 text-left font-semibold">Status</th>
            <th className="px-3 py-2.5 text-left font-semibold">Last seen</th>
            <th className="px-3 py-2.5 text-left font-semibold"></th>
          </tr>
        </SettingsTableHeadRow>
        <tbody>
          {filteredMappings.map((row) => {
            const rowBadgeVariant =
              row.status === "Mapped" ? "success" : row.status === "Needs Review" ? "warning" : "danger";
            const rowHighlight =
              row.status === "Unmapped"
                ? "bg-rose-950/25"
                : row.status === "Needs Review"
                  ? "bg-amber-950/20"
                  : "";
            return (
              <tr
                key={row.id}
                className={`border-t border-white/[0.04] align-top transition-colors hover:bg-white/[0.02] ${rowHighlight}`}
              >
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selectedMergeIds.includes(row.id)}
                    onChange={(e) =>
                      setSelectedMergeIds((prev) =>
                        e.target.checked ? [...prev, row.id] : prev.filter((id) => id !== row.id),
                      )
                    }
                    className="h-3.5 w-3.5 rounded border-zinc-600 bg-zinc-950 accent-zinc-400"
                  />
                </td>
                <td className="px-3 py-2.5 text-[13px] font-medium text-zinc-100">{row.rawSource}</td>
                <td className="px-3 py-2.5">
                  {editingMapId === row.id ? (
                    <Select
                      className="h-9 min-w-[140px]"
                      options={normOptions}
                      value={row.normalizedSource}
                      onChange={(e) =>
                        saveMappingEdit(row.id, {
                          normalizedSource: e.target.value,
                          status: e.target.value === "Unknown" ? "Unmapped" : "Mapped",
                        })
                      }
                    />
                  ) : (
                    <span className="text-[12px] text-zinc-300">{row.normalizedSource}</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[12px] text-zinc-400">{row.campaignBucket}</td>
                <td className="px-3 py-2.5 text-[12px] text-zinc-400">{row.channelType}</td>
                <td className="px-3 py-2.5">
                  <Badge variant={rowBadgeVariant as "success" | "warning" | "danger"}>{row.status}</Badge>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-zinc-500">{row.lastSeen}</td>
                <td className="px-3 py-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11px] text-zinc-400 hover:text-zinc-100"
                    onClick={() => setEditingMapId((prev) => (prev === row.id ? null : row.id))}
                  >
                    {editingMapId === row.id ? "Done" : "Edit"}
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </SettingsTableShell>

      <div className="rounded-lg border border-white/[0.06] bg-zinc-950/25 px-3.5 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Coverage</p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-500">
          Normalized labels cover <span className="font-medium text-zinc-400">96.8%</span> of inbound leads (rolling 30d).
          Remaining volume is attributed under &quot;Unmapped&quot; until rules are added — visible in source reports and
          Data tools.
        </p>
      </div>
    </div>
  );
}
