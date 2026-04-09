"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SearchableSelect, type SearchableOption } from "@/components/ui/searchable-select";
import { apiFetch } from "./use-api";

type SpendRow = {
  id: string;
  source_id: string;
  platform: string;
  campaign: string | null;
  spend: number;
  period_start: string;
  period_end: string;
  notes: string | null;
  entry_source: string;
};

type Src = { id: string; name: string };

const platformOptions: SearchableOption[] = [
  { value: "Desktop", label: "Desktop" },
  { value: "Mobile", label: "Mobile" },
  { value: "Phone", label: "Phone" },
  { value: "Tablet", label: "Tablet" },
];

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export function SpendEntryTab() {
  const [rows, setRows] = useState<SpendRow[]>([]);
  const [sources, setSources] = useState<Src[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    sourceId: "",
    platform: "",
    campaign: "",
    spend: "",
    periodStart: "",
    periodEnd: "",
    notes: "",
  });

  const sourceOpts = useMemo(
    () => sources.map((s) => ({ value: s.id, label: s.name })),
    [sources],
  );

  const load = useCallback(async () => {
    setError(null);
    const [sRes, spRes] = await Promise.all([
      apiFetch<{ data: SpendRow[] }>("/api/data/source-spend"),
      apiFetch<{ data: Src[] }>("/api/data/lead-sources"),
    ]);
    if (!sRes.ok) {
      setError(sRes.error);
      return;
    }
    if (!spRes.ok) {
      setError(spRes.error);
      return;
    }
    setRows(sRes.data ?? []);
    setSources(spRes.data ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.sourceId || !form.platform || !form.periodStart || !form.periodEnd) return;
    const spend = Number(form.spend);
    if (Number.isNaN(spend) || spend <= 0) return;
    if (editingId) {
      const res = await apiFetch(`/api/data/source-spend/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify({
          source_id: form.sourceId,
          platform: form.platform,
          campaign: form.campaign.trim() || null,
          spend,
          period_start: form.periodStart,
          period_end: form.periodEnd,
          notes: form.notes.trim() || null,
        }),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
    } else {
      const res = await apiFetch("/api/data/source-spend", {
        method: "POST",
        body: JSON.stringify({
          source_id: form.sourceId,
          platform: form.platform,
          campaign: form.campaign.trim() || null,
          spend,
          period_start: form.periodStart,
          period_end: form.periodEnd,
          notes: form.notes.trim() || null,
          entry_source: "manual",
        }),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
    }
    setEditingId(null);
    setForm({
      sourceId: "",
      platform: "",
      campaign: "",
      spend: "",
      periodStart: "",
      periodEnd: "",
      notes: "",
    });
    void load();
  }

  const filtered = rows.filter((r) => {
    const q = search.toLowerCase();
    if (!q) return true;
    const name = sources.find((s) => s.id === r.source_id)?.name ?? "";
    return (
      name.toLowerCase().includes(q) ||
      r.platform.toLowerCase().includes(q) ||
      (r.campaign ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Spend entry</CardTitle>
          {editingId ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditingId(null);
                setForm({
                  sourceId: "",
                  platform: "",
                  campaign: "",
                  spend: "",
                  periodStart: "",
                  periodEnd: "",
                  notes: "",
                });
              }}
            >
              Cancel edit
            </Button>
          ) : null}
        </CardHeader>
        <CardContent>
          {error ? <p className="mb-3 text-sm text-rose-300">{error}</p> : null}
          <form onSubmit={(e) => void submit(e)} className="grid gap-4 md:grid-cols-2">
            <SearchableSelect
              label="Source"
              options={sourceOpts}
              value={form.sourceId}
              onChange={(v) => setForm((f) => ({ ...f, sourceId: v }))}
              placeholder="Search…"
            />
            <SearchableSelect
              label="Platform"
              options={platformOptions}
              value={form.platform}
              onChange={(v) => setForm((f) => ({ ...f, platform: v }))}
              placeholder="Search…"
            />
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-muted-foreground">Campaign</label>
              <input
                value={form.campaign}
                onChange={(e) => setForm((f) => ({ ...f, campaign: e.target.value }))}
                className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-muted-foreground">Spend</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={form.spend}
                onChange={(e) => setForm((f) => ({ ...f, spend: e.target.value }))}
                className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1.5 block text-xs text-muted-foreground">Start</label>
                <input
                  type="date"
                  value={form.periodStart}
                  onChange={(e) => setForm((f) => ({ ...f, periodStart: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-muted-foreground">End</label>
                <input
                  type="date"
                  value={form.periodEnd}
                  onChange={(e) => setForm((f) => ({ ...f, periodEnd: e.target.value }))}
                  className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs text-muted-foreground">Notes</label>
              <input
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
              />
            </div>
            <Button type="submit" className="w-fit">
              <Plus className="mr-2 h-4 w-4" />
              {editingId ? "Save" : "Add spend"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Spend records</CardTitle>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search…"
            className="h-9 max-w-xs rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
          />
        </CardHeader>
        <CardContent className="w-full min-w-0">
          <table className="w-full min-w-[800px] text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs text-muted-foreground">
                <th className="pb-2">Source</th>
                <th className="pb-2">Platform</th>
                <th className="pb-2">Campaign</th>
                <th className="pb-2 text-right">Spend</th>
                <th className="pb-2">Period</th>
                <th className="pb-2">Entry</th>
                <th className="pb-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-white/5 hover:bg-white/[0.03]">
                  <td className="py-2">
                    {sources.find((s) => s.id === r.source_id)?.name ?? r.source_id}
                  </td>
                  <td className="py-2 text-muted-foreground">{r.platform}</td>
                  <td className="py-2">{r.campaign ?? "—"}</td>
                  <td className="py-2 text-right tabular-nums">{fmt(r.spend)}</td>
                  <td className="py-2 text-xs text-muted-foreground whitespace-nowrap">
                    {r.period_start} → {r.period_end}
                  </td>
                  <td className="py-2 text-xs">{r.entry_source}</td>
                  <td className="py-2 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        onClick={() => {
                          setEditingId(r.id);
                          setForm({
                            sourceId: r.source_id,
                            platform: r.platform,
                            campaign: r.campaign ?? "",
                            spend: String(r.spend),
                            periodStart: r.period_start,
                            periodEnd: r.period_end,
                            notes: r.notes ?? "",
                          });
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        className="h-8 px-2"
                        onClick={async () => {
                          if (!confirm("Delete?")) return;
                          const res = await apiFetch(`/api/data/source-spend/${r.id}`, {
                            method: "DELETE",
                          });
                          if (!res.ok) setError(res.error);
                          else void load();
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
