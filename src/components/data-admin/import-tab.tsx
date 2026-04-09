"use client";

import { useCallback, useState } from "react";
import { FileUp, Play, Table2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LEAD_FIELD_KEYS, type ColumnMapping, type LeadFieldKey } from "@/lib/data/import-types";

import { apiFormRaw } from "./use-api";

const FIELD_LABELS: Record<LeadFieldKey, string> = {
  external_id: "External / Lead ID",
  created_at: "Created date",
  raw_source: "Raw source",
  raw_salesperson: "Raw salesperson",
  campaign: "Campaign",
  provider: "Provider",
  form_name: "Form name",
  appointment_generated: "Appointment (flag)",
  sold: "Sold (flag)",
  sold_date: "Sold date",
  appointment_date: "Appointment date",
  close_status: "Close status",
};

export function ImportDataTab() {
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{
    headers: string[];
    sampleRows: Record<string, string>[];
    totalRows: number;
    sourceChannel: string;
    suggestedMapping: ColumnMapping;
  } | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importBatchId, setImportBatchId] = useState<string | null>(null);
  const [stageStats, setStageStats] = useState<{
    staged: number;
    valid: number;
    invalid: number;
  } | null>(null);
  const [promoteMsg, setPromoteMsg] = useState<string | null>(null);

  const runPreview = useCallback(async (file: File) => {
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFormRaw("/api/data/import/preview", fd);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const p = res as unknown as {
      headers: string[];
      sampleRows: Record<string, string>[];
      totalRows: number;
      sourceChannel: string;
      suggestedMapping: ColumnMapping;
    };
    setPreview({
      headers: p.headers,
      sampleRows: p.sampleRows,
      totalRows: p.totalRows,
      sourceChannel: p.sourceChannel,
      suggestedMapping: p.suggestedMapping,
    });
    setColumnMapping(p.suggestedMapping ?? {});
  }, []);

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setImportBatchId(null);
    setStageStats(null);
    await runPreview(file);
  }

  function headerOptions(leadField: LeadFieldKey) {
    const current = columnMapping[leadField] ?? "";
    return (
      <select
        value={current}
        onChange={(e) =>
          setColumnMapping((m) => ({
            ...m,
            [leadField]: e.target.value || null,
          }))
        }
        className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
      >
        <option value="">— Not mapped —</option>
        {preview?.headers.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
    );
  }

  async function stageImport() {
    if (!pendingFile) {
      setError("Upload a file first");
      return;
    }
    setBusy(true);
    setError(null);
    const fd = new FormData();
    fd.append("file", pendingFile);
    fd.append("columnMapping", JSON.stringify(columnMapping));
    const res = await apiFormRaw("/api/data/import/stage", fd);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const body = res as unknown as {
      importBatchId?: string;
      staged?: number;
      valid?: number;
      invalid?: number;
    };
    setImportBatchId(body.importBatchId ?? null);
    setStageStats(
      body.staged !== undefined
        ? { staged: body.staged, valid: body.valid ?? 0, invalid: body.invalid ?? 0 }
        : null,
    );
  }

  async function promote() {
    if (!importBatchId) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/data/import/promote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ importBatchId }),
    });
    const json = await res.json();
    setBusy(false);
    if (!json.ok) {
      setError(json.error ?? "Promote failed");
      return;
    }
    setPromoteMsg(`Promoted ${json.promoted ?? 0} leads into reporting.`);
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileUp className="h-4 w-4" />
            Import pipeline
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {error ? <p className="text-rose-300">{error}</p> : null}
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>Upload CSV or Excel — server parses the first sheet.</li>
            <li>Map columns to canonical fields (suggested mapping applied when possible).</li>
            <li>Ensure raw source / salesperson strings exist in mapping tables or fuzzy-match sources.</li>
            <li>
              Import to <code>leads_staging</code>, then promote valid rows to <code>leads</code>{" "}
              (reporting).
            </li>
          </ol>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={(e) => void onFileChange(e)}
              className="text-xs text-muted-foreground"
            />
            {preview ? (
              <span className="text-xs text-muted-foreground">
                {preview.totalRows} rows • {preview.sourceChannel}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {preview ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Table2 className="h-4 w-4" />
              Column mapping
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {LEAD_FIELD_KEYS.map((key) => (
              <div key={key}>
                <label className="mb-1.5 block text-xs text-muted-foreground">
                  {FIELD_LABELS[key]}
                </label>
                {headerOptions(key)}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {preview && preview.sampleRows.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Preview (first {preview.sampleRows.length} rows)</CardTitle>
          </CardHeader>
          <CardContent className="w-full min-w-0">
            <table className="w-full min-w-[600px] text-xs">
              <thead>
                <tr className="border-b border-white/10 text-left text-muted-foreground">
                  {preview.headers.map((h) => (
                    <th key={h} className="p-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.sampleRows.slice(0, 15).map((row, i) => (
                  <tr key={i} className="border-b border-white/5">
                    {preview.headers.map((h) => (
                      <td key={h} className="p-2 whitespace-nowrap max-w-[180px] truncate" title={row[h]}>
                        {row[h]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button type="button" disabled={busy || !pendingFile} onClick={() => void stageImport()}>
          <Play className="mr-2 h-4 w-4" />
          Import to staging
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy || !importBatchId}
          onClick={() => void promote()}
        >
          Promote valid rows to leads
        </Button>
      </div>
      {stageStats ? (
        <p className="text-xs text-muted-foreground">
          Staged {stageStats.staged} — valid {stageStats.valid}, invalid {stageStats.invalid}
          {importBatchId ? ` — batch ${importBatchId}` : ""}
        </p>
      ) : null}
      {promoteMsg ? <p className="text-xs text-emerald-300">{promoteMsg}</p> : null}
    </div>
  );
}
