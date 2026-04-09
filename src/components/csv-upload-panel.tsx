"use client";

import { useCallback, useState } from "react";
import { FileUp, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { parseImportFileClient } from "@/lib/data/import-parser-client";
import { suggestColumnMapping } from "@/lib/data/suggest-mapping";
import type { ColumnMapping, LeadFieldKey } from "@/lib/data/import-types";
import { LEAD_FIELD_KEYS } from "@/lib/data/import-types";
import { normalizeRowsToLeads } from "@/lib/normalize-uploaded-leads";
import { useUploadedData } from "@/components/uploaded-data-context";

const FIELD_LABELS: Record<LeadFieldKey, string> = {
  external_id: "External / Lead ID",
  created_at: "Created date (required)",
  raw_source: "Lead source",
  raw_salesperson: "Salesperson",
  campaign: "Campaign",
  provider: "Provider / platform",
  form_name: "Form name",
  appointment_generated: "Appointment (yes/no)",
  sold: "Sold (yes/no)",
  sold_date: "Sold date",
  appointment_date: "Appointment date",
  close_status: "Status",
};

export function CsvUploadPanel() {
  const { leads, setLeads, clearLeads, rowCount, hydrated } = useUploadedData();
  const [open, setOpen] = useState(leads.length === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fullRows, setFullRows] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});

  const resetMappingUi = useCallback(() => {
    setFullRows([]);
    setHeaders([]);
    setMapping({});
    setFileName(null);
    setError(null);
  }, []);

  const closePanel = useCallback(() => {
    resetMappingUi();
    setNotice(null);
  }, [resetMappingUi]);

  const onFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      setBusy(true);
      setError(null);
      setNotice(null);
      try {
        const buf = await file.arrayBuffer();
        const parsed = parseImportFileClient(buf, file.name);
        if (!parsed.rows.length) {
          setError("No rows found in this file.");
          resetMappingUi();
          setBusy(false);
          return;
        }
        setFileName(file.name);
        setHeaders(parsed.headers);
        setFullRows(parsed.rows);
        setMapping(suggestColumnMapping(parsed.headers));
        setOpen(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not read file");
        resetMappingUi();
      }
      setBusy(false);
    },
    [resetMappingUi],
  );

  function applyMapping() {
    const createdHeader = mapping.created_at;
    if (!createdHeader) {
      setError('Map a column to "Created date" so leads can be placed on the timeline.');
      return;
    }
    setBusy(true);
    setError(null);
    const { leads: next, skipped } = normalizeRowsToLeads(fullRows, mapping);
    if (!next.length) {
      setError(
        skipped
          ? `No valid rows: ${skipped} row(s) missing or invalid dates in the mapped date column.`
          : "No rows could be normalized. Check your column mapping.",
      );
      setBusy(false);
      return;
    }
    setLeads(next);
    if (skipped > 0) {
      setNotice(`Loaded ${next.length} leads. ${skipped} row(s) skipped (invalid or empty dates).`);
    } else {
      setNotice(`Loaded ${next.length} leads from ${fileName ?? "file"}.`);
    }
    resetMappingUi();
    setOpen(false);
    setBusy(false);
  }

  if (!hydrated) {
    return null;
  }

  const createdMapped = Boolean(mapping.created_at);

  return (
    <div className="mb-4">
      {rowCount > 0 && !open ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-400/10 px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="text-emerald-100">
            <span>
              Using <span className="font-semibold text-white">{rowCount.toLocaleString()}</span> leads from your CSV
              (saved in this browser).
            </span>
            {notice ? <p className="mt-1 text-xs text-emerald-200/90">{notice}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="ghost" className="border border-white/15" onClick={() => setOpen(true)}>
              <FileUp className="mr-1.5 h-3.5 w-3.5" />
              Replace CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="border border-rose-400/30 text-rose-200 hover:bg-rose-500/15"
              onClick={() => {
                clearLeads();
                closePanel();
                setOpen(true);
              }}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Clear data
            </Button>
          </div>
        </div>
      ) : null}

      {rowCount === 0 && !open ? (
        <Card className="border-cyan-400/25 bg-cyan-400/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-white">Upload your lead CSV</CardTitle>
            <p className="text-sm text-muted-foreground">
              Dashboards use your file only—there is no sample data. Map columns once; data stays in this browser until
              you clear it or upload a new file.
            </p>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-400/20">
              <FileUp className="h-4 w-4" />
              {busy ? "Reading…" : "Choose CSV or Excel"}
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  void onFile(f ?? null);
                }}
              />
            </label>
            {error ? <span className="text-sm text-rose-300">{error}</span> : null}
          </CardContent>
        </Card>
      ) : null}

      {open ? (
        <Card className="border-white/15">
          <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
            <div>
              <CardTitle className="text-base">Column mapping</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Match your file columns to lead fields. <span className="text-cyan-200">Created date</span> is required.
              </p>
            </div>
            <button
              type="button"
              className="rounded-lg p-1 text-muted-foreground hover:bg-white/10 hover:text-white"
              aria-label="Close"
              onClick={() => {
                setOpen(false);
                closePanel();
              }}
            >
              <X className="h-4 w-4" />
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {!headers.length ? (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-slate-200 transition hover:bg-white/10">
                <FileUp className="h-4 w-4" />
                {busy ? "Reading…" : "Choose CSV or Excel file"}
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void onFile(f ?? null);
                  }}
                />
              </label>
            ) : null}
            {fileName ? (
              <p className="text-xs text-slate-400">
                File: <span className="font-medium text-slate-200">{fileName}</span> · {fullRows.length} rows
              </p>
            ) : null}
            <div className="grid gap-2 sm:grid-cols-2">
              {headers.length === 0 ? null : LEAD_FIELD_KEYS.map((key) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    {FIELD_LABELS[key]}
                  </label>
                  <select
                    value={mapping[key] ?? ""}
                    onChange={(e) =>
                      setMapping((m) => ({
                        ...m,
                        [key]: e.target.value || null,
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-white/10 bg-zinc-950/50 px-2 text-sm outline-none focus:border-primary/60"
                  >
                    <option value="">— Not mapped —</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            {error ? <p className="text-sm text-rose-300">{error}</p> : null}
            {notice ? <p className="text-sm text-emerald-300">{notice}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                disabled={busy || !createdMapped || !headers.length}
                onClick={applyMapping}
              >
                Apply & load dashboards
              </Button>
              <Button type="button" variant="ghost" className="border border-white/10" onClick={resetMappingUi}>
                Reset mapping
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
