"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { apiFetch } from "./use-api";

type Log = {
  id: string;
  source_system: string;
  status: string;
  records_processed: number;
  error_message: string | null;
  created_at: string;
};

function badge(status: string) {
  if (status === "success") return "success" as const;
  if (status === "failed") return "danger" as const;
  if (status === "running") return "warning" as const;
  return "neutral" as const;
}

export function SyncLogsTab() {
  const [rows, setRows] = useState<Log[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch<{ data: Log[] }>("/api/data/import-logs?limit=200");
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    setRows(res.data ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Import &amp; sync logs</CardTitle>
        <button
          type="button"
          onClick={() => void load()}
          className="text-xs text-cyan-300 hover:underline"
        >
          Refresh
        </button>
      </CardHeader>
      <CardContent className="space-y-2">
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        <p className="text-xs text-muted-foreground">
          Entries from <code>import_logs</code> (CSV staging, promote, Activix sync, etc.).
        </p>
        <ul className="space-y-2">
          {rows.map((log) => (
            <li
              key={log.id}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 shrink-0 text-cyan-300/80" />
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
                <Badge variant={badge(log.status)}>{log.status}</Badge>
              </div>
              <p className="mt-2 font-medium">{log.source_system}</p>
              <p className="text-xs text-muted-foreground">
                Records: {log.records_processed}
                {log.error_message ? ` — ${log.error_message}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
