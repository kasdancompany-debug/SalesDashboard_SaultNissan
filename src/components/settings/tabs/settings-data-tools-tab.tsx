import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DATA_TOOLS_FAILED_IMPORTS,
  DATA_TOOLS_PROCESSING_LOG,
  DATA_TOOLS_UNMAPPED,
} from "@/lib/settings-mock-data";
import type { SettingsTabId } from "@/lib/settings-config";
import { SETTINGS_FIELD_INPUT_CLASS } from "@/lib/settings-ui-constants";
import type { ToastItem } from "@/components/ui/toast-stack";
import {
  Database,
  Download,
  ExternalLink,
  FileWarning,
  History,
  Loader2,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  Terminal,
  Trash2,
  Upload,
} from "lucide-react";
import type { RefObject } from "react";

type ConfirmState = {
  title: string;
  description: string;
  confirmLabel: string;
  variant?: "danger" | "default";
  onConfirm: () => void;
};

export function SettingsDataToolsTab({
  dataToolsBusy,
  csvImportRef,
  dataToolsResyncStart,
  setDataToolsResyncStart,
  dataToolsResyncEnd,
  setDataToolsResyncEnd,
  dataToolsLastRebuild,
  setDataToolsLastRebuild,
  dataToolsLastResync,
  setDataToolsLastResync,
  dataToolsLastCacheClear,
  setDataToolsLastCacheClear,
  runDataToolJob,
  setConfirmDialog,
  pushToast,
  onNavigateTab,
}: {
  dataToolsBusy: string | null;
  csvImportRef: RefObject<HTMLInputElement>;
  dataToolsResyncStart: string;
  setDataToolsResyncStart: (v: string) => void;
  dataToolsResyncEnd: string;
  setDataToolsResyncEnd: (v: string) => void;
  dataToolsLastRebuild: string;
  setDataToolsLastRebuild: (v: string) => void;
  dataToolsLastResync: string;
  setDataToolsLastResync: (v: string) => void;
  dataToolsLastCacheClear: string;
  setDataToolsLastCacheClear: (v: string) => void;
  runDataToolJob: (label: string, durationMs?: number) => void;
  setConfirmDialog: (v: ConfirmState | null) => void;
  pushToast: (type: ToastItem["type"], message: string) => void;
  onNavigateTab: (id: SettingsTabId) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-white/[0.06] bg-zinc-950/35 px-3.5 py-3">
        <div className="flex gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-zinc-900/60">
            <Database className="h-4 w-4 text-zinc-400" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-zinc-100">Data operations</p>
            <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-zinc-500">
              Ingestion, exports, and warehouse jobs for administrators. Low-risk actions run immediately; write-heavy
              pipeline steps and destructive options require confirmation below.
            </p>
          </div>
        </div>
        {dataToolsBusy && (
          <div className="flex items-center gap-2 rounded-md border border-zinc-600/40 bg-zinc-900/60 px-2.5 py-1.5 text-[11px] text-zinc-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-zinc-400" />
            {dataToolsBusy}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-emerald-500/15 bg-emerald-950/20 p-px">
        <div className="flex items-center gap-2 border-b border-emerald-500/10 px-3.5 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-200/85">
            Safe · ingest & export
          </span>
          <Badge variant="success" className="text-[9px]">
            Read-mostly
          </Badge>
        </div>
        <div className="space-y-0 divide-y divide-white/10 p-2">
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex gap-3">
                <Upload className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200/80" />
                <div>
                  <p className="text-sm font-medium text-white">Import CSV</p>
                  <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">
                    Stage leads or appointments from a CSV into the import pipeline. Rows are validated, deduped against CRM
                    keys, and surfaced in Data Admin before promotion.
                  </p>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Last staging batch: <span className="text-slate-400">imp-8821</span> · 172 accepted · 12 quarantined
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={csvImportRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={() => {
                    runDataToolJob("Uploading & validating CSV…", 2200);
                    if (csvImportRef.current) csvImportRef.current.value = "";
                  }}
                />
                <Button size="sm" className="gap-1.5" onClick={() => csvImportRef.current?.click()}>
                  <Upload className="h-3.5 w-3.5" />
                  Choose CSV
                </Button>
              </div>
            </div>
          </div>
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex gap-3">
                <Download className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200/80" />
                <div>
                  <p className="text-sm font-medium text-white">Export data</p>
                  <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground">
                    Download frozen extracts for audit, finance, or offline analysis. Large jobs run async — you will receive
                    an email when the signed URL is ready (see Notifications).
                  </p>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Recent: <span className="text-slate-400">exp-2044</span> · leads · 18k rows · ready
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1.5"
                  onClick={() => runDataToolJob("Preparing leads export…")}
                >
                  <Download className="h-3.5 w-3.5" />
                  Leads CSV
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1.5"
                  onClick={() => runDataToolJob("Preparing appointments export…")}
                >
                  <Download className="h-3.5 w-3.5" />
                  Appointments CSV
                </Button>
                <Button size="sm" className="gap-1.5" onClick={() => runDataToolJob("Building snapshot archive…", 2600)}>
                  <Database className="h-3.5 w-3.5" />
                  Full snapshot JSON
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-amber-500/18 bg-amber-950/25 p-px">
        <div className="flex flex-wrap items-center gap-2 border-b border-amber-500/12 px-3.5 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-200/85">
            Caution · pipeline jobs
          </span>
          <Badge variant="warning" className="text-[9px]">
            Writes
          </Badge>
        </div>
        <div className="space-y-0 divide-y divide-white/10 p-2">
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start gap-3">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-amber-200/80" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">Rebuild metrics</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Recomputes dashboard aggregates, leaderboard scores, and source KPIs from raw fact tables. Use after bulk
                  corrections or definition changes. Brief read load increase expected.
                </p>
                <p className="mt-2 text-[11px] text-amber-100/70">
                  Last run: <span className="text-slate-300">{dataToolsLastRebuild}</span>
                </p>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5 text-amber-100 focus-visible:ring-2 focus-visible:ring-amber-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]"
                    onClick={() =>
                      setConfirmDialog({
                        title: "Rebuild metrics warehouse?",
                        description:
                          "Recomputes dashboard aggregates, leaderboard scores, and source KPIs from raw facts. Expect a short period of elevated read load.",
                        confirmLabel: "Queue rebuild",
                        variant: "default",
                        onConfirm: () => {
                          runDataToolJob("Rebuilding metrics warehouse…", 3200);
                          setDataToolsLastRebuild(`Just now · queued · ref ${Math.random().toString(36).slice(2, 8)}`);
                          pushToast("success", "Metrics rebuild queued.");
                        },
                      })
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Queue rebuild
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start gap-3">
              <History className="mt-0.5 h-4 w-4 shrink-0 text-amber-200/80" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">Resync historical range</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Pull Activix / CRM facts for a bounded date window and merge idempotently. Use after credential rotation or
                  vendor backfill. Avoid overlapping with an in-flight nightly sync.
                </p>
                <p className="mt-2 text-[11px] text-amber-100/70">
                  Last job: <span className="text-slate-300">{dataToolsLastResync}</span>
                </p>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div className="space-y-2">
                    <p className="text-sm font-medium tracking-tight text-white">From</p>
                    <input
                      type="date"
                      value={dataToolsResyncStart}
                      onChange={(e) => setDataToolsResyncStart(e.target.value)}
                      className={SETTINGS_FIELD_INPUT_CLASS}
                      aria-label="Resync start date"
                    />
                    <p className="text-xs text-muted-foreground">Inclusive · America/Toronto</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-medium tracking-tight text-white">To</p>
                    <input
                      type="date"
                      value={dataToolsResyncEnd}
                      onChange={(e) => setDataToolsResyncEnd(e.target.value)}
                      className={SETTINGS_FIELD_INPUT_CLASS}
                      aria-label="Resync end date"
                    />
                    <p className="text-xs text-muted-foreground">Inclusive · same timezone</p>
                  </div>
                </div>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5 text-amber-100 focus-visible:ring-2 focus-visible:ring-amber-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]"
                    onClick={() =>
                      setConfirmDialog({
                        title: "Resync historical CRM range?",
                        description: `Pull and merge Activix facts for ${dataToolsResyncStart} through ${dataToolsResyncEnd} (inclusive). This may run several minutes and should not overlap a nightly sync.`,
                        confirmLabel: "Queue resync",
                        variant: "default",
                        onConfirm: () => {
                          runDataToolJob("Resyncing historical range…", 4000);
                          setDataToolsLastResync(`Just now · ${dataToolsResyncStart} → ${dataToolsResyncEnd}`);
                          pushToast("success", "Historical resync queued.");
                        },
                      })
                    }
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Queue resync
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start gap-3">
              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-amber-200/80" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">Retry failed imports</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Reprocess quarantined rows from validation failures. Invalid rows stay blocked until mappings or source
                  data are fixed.
                </p>
                <div className="mt-3 rounded-lg border border-white/[0.06] bg-zinc-950/40">
                  <table className="w-full min-w-[520px] border-collapse text-left text-[12px]">
                    <thead className="border-b border-white/[0.06] bg-zinc-950/60 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Batch</th>
                        <th className="px-3 py-2 font-semibold">File</th>
                        <th className="px-3 py-2 font-semibold">Rows</th>
                        <th className="px-3 py-2 font-semibold">Failed</th>
                        <th className="px-3 py-2 font-semibold">At</th>
                        <th className="px-3 py-2 font-semibold"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {DATA_TOOLS_FAILED_IMPORTS.map((row) => (
                        <tr key={row.id} className="border-t border-white/[0.04]">
                          <td className="px-3 py-2 font-mono text-[11px] text-zinc-400">{row.id}</td>
                          <td className="px-3 py-2 text-slate-300">{row.file}</td>
                          <td className="px-3 py-2 tabular-nums text-slate-400">{row.rows}</td>
                          <td className="px-3 py-2 tabular-nums text-amber-200/90">{row.failed}</td>
                          <td className="px-3 py-2 text-slate-500">{row.at}</td>
                          <td className="px-3 py-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 text-[11px]"
                              onClick={() => runDataToolJob(`Retry ${row.id}…`, 1600)}
                            >
                              Retry
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-1.5 text-amber-100 focus-visible:ring-2 focus-visible:ring-amber-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]"
                    onClick={() =>
                      setConfirmDialog({
                        title: "Retry all failed import batches?",
                        description:
                          "Requeues every batch in the table above. Rows that still fail validation will remain quarantined.",
                        confirmLabel: "Retry all",
                        variant: "default",
                        onConfirm: () => {
                          runDataToolJob("Retrying all failed import batches…", 3500);
                          pushToast("success", "Import retries queued.");
                        },
                      })
                    }
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retry all failed batches
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-zinc-950/25 p-px">
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-3.5 py-2">
          <Terminal className="h-3.5 w-3.5 text-zinc-500" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-500">Observability</span>
        </div>
        <div className="grid gap-4 p-4 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-slate-400" />
              <p className="text-sm font-medium text-white">Processing logs</p>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Last 200 lines from the job runner · retained 14 days · PII redacted in exports.
            </p>
            <pre className="mt-3 rounded-lg border border-white/[0.06] bg-zinc-950/50 p-3 font-mono text-[10px] leading-relaxed text-zinc-400">
              {DATA_TOOLS_PROCESSING_LOG.map((line) => (
                <div key={line.id} className="flex gap-2 border-b border-white/5 py-1 last:border-0">
                  <span className="shrink-0 text-slate-500">{line.time}</span>
                  <span
                    className={
                      line.level === "ok"
                        ? "text-emerald-300/90"
                        : line.level === "warn"
                          ? "text-amber-200/90"
                          : "text-rose-300/90"
                    }
                  >
                    [{line.level}]
                  </span>
                  <span>{line.message}</span>
                </div>
              ))}
            </pre>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <FileWarning className="h-4 w-4 text-amber-300/80" />
              <p className="text-sm font-medium text-white">Unmapped values</p>
              <Badge variant="warning" className="text-[10px]">
                {DATA_TOOLS_UNMAPPED.reduce((a, r) => a + r.hits, 0)} hits
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Raw source strings seen in CRM that are not yet mapped to a normalized label. Resolves in Lead Source Mapping.
            </p>
            <div className="mt-3 rounded-lg border border-white/[0.06] bg-zinc-950/30">
              <table className="w-full border-collapse text-[12px]">
                <thead className="border-b border-white/[0.06] bg-zinc-950/60 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Raw value</th>
                    <th className="px-3 py-2 text-left font-semibold">7d hits</th>
                    <th className="px-3 py-2 text-left font-semibold">Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {DATA_TOOLS_UNMAPPED.map((u) => (
                    <tr key={u.raw} className="border-t border-white/[0.04]">
                      <td className="px-3 py-2 font-mono text-[11px] text-zinc-300">{u.raw}</td>
                      <td className="px-3 py-2 tabular-nums text-slate-400">{u.hits}</td>
                      <td className="px-3 py-2 text-slate-500">{u.lastSeen}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="mt-3 gap-1.5"
              onClick={() => onNavigateTab("sourceMapping")}
            >
              Open Lead Source Mapping
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-rose-500/20 bg-rose-950/30 p-px">
        <div className="flex flex-wrap items-center gap-2 border-b border-rose-500/15 px-3.5 py-2">
          <Trash2 className="h-3.5 w-3.5 text-rose-300/80" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-rose-200/85">
            Destructive · cache & mappings
          </span>
          <Badge variant="danger" className="text-[9px]">
            Irreversible
          </Badge>
        </div>
        <div className="space-y-0 divide-y divide-rose-400/10 p-2">
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start gap-3">
              <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-rose-200/80" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-rose-50">Clear cached aggregates</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/75">
                  Drops precomputed rollups and leaderboard snapshots. Next dashboard load will be slower until rebuild
                  completes. Does not delete raw CRM facts.
                </p>
                <p className="mt-2 text-[11px] text-rose-200/60">
                  Last clear: <span className="text-rose-100/90">{dataToolsLastCacheClear}</span>
                </p>
                <div className="mt-3">
                  <Button
                    size="sm"
                    variant="danger"
                    className="gap-1.5 focus-visible:ring-2 focus-visible:ring-rose-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]"
                    onClick={() =>
                      setConfirmDialog({
                        title: "Clear cached aggregates?",
                        description:
                          "This invalidates precomputed KPI and leaderboard snapshots for this dealership. The next loads may be slower until rebuild completes. Raw CRM facts are not deleted.",
                        confirmLabel: "Clear cache",
                        variant: "danger",
                        onConfirm: () => {
                          runDataToolJob("Clearing aggregate cache…", 2400);
                          setDataToolsLastCacheClear("Just now · cleared all rollup keys");
                          pushToast("success", "Aggregate cache cleared.");
                        },
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear aggregates
                  </Button>
                </div>
              </div>
            </div>
          </div>
          <div className="rounded-xl px-3 py-4">
            <div className="flex flex-wrap items-start gap-3">
              <Shield className="mt-0.5 h-4 w-4 shrink-0 text-rose-200/80" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-rose-50">Reset all source mappings</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-100/75">
                  Removes normalized mappings and returns raw CRM strings until you remap. Historical reports may show
                  fragmented sources. Export JSON first.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="danger"
                    className="gap-2 focus-visible:ring-2 focus-visible:ring-rose-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]"
                    onClick={() =>
                      setConfirmDialog({
                        title: "Reset all source mappings?",
                        description:
                          "Removes normalized labels and returns raw CRM strings until remapped. Historical reports may fragment by source. This cannot be undone from the UI.",
                        confirmLabel: "Reset mappings",
                        variant: "danger",
                        onConfirm: () => {
                          runDataToolJob("Resetting all source mappings…", 3000);
                          pushToast("success", "Mapping reset job started.");
                        },
                      })
                    }
                  >
                    <Shield className="h-4 w-4" />
                    Reset all mappings
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-zinc-400 hover:text-zinc-200 focus-visible:ring-1 focus-visible:ring-zinc-500/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]"
                    onClick={() => {
                      runDataToolJob("Exporting settings JSON…");
                      pushToast("success", "Settings export queued.");
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export settings JSON first
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
