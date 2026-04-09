"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SearchableSelect, type SearchableOption } from "@/components/ui/searchable-select";

import { apiFetch } from "./use-api";

type MapRow = {
  id: string;
  raw_name: string;
  salesperson_id: string;
  notes: string | null;
};

type Sp = { id: string; name: string };

export function SalespersonMappingTab() {
  const [mappings, setMappings] = useState<MapRow[]>([]);
  const [people, setPeople] = useState<Sp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [rawName, setRawName] = useState("");
  const [spId, setSpId] = useState("");
  const [notes, setNotes] = useState("");

  const opts: SearchableOption[] = useMemo(
    () => people.map((p) => ({ value: p.id, label: p.name })),
    [people],
  );

  const load = useCallback(async () => {
    setError(null);
    const [mRes, pRes] = await Promise.all([
      apiFetch<{ data: MapRow[] }>("/api/data/salesperson-mappings"),
      apiFetch<{ data: Sp[] }>("/api/data/salespeople"),
    ]);
    if (!mRes.ok) {
      setError(mRes.error);
      return;
    }
    if (!pRes.ok) {
      setError(pRes.error);
      return;
    }
    setMappings(mRes.data ?? []);
    setPeople(pRes.data ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!rawName.trim() || !spId) return;
    const res = await apiFetch("/api/data/salesperson-mappings", {
      method: "POST",
      body: JSON.stringify({
        raw_name: rawName.trim(),
        salesperson_id: spId,
        notes: notes.trim() || null,
      }),
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRawName("");
    setSpId("");
    setNotes("");
    void load();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Salesperson name mapping</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? <p className="text-sm text-rose-300">{error}</p> : null}
        <p className="text-xs text-muted-foreground">
          Map CSV roster strings to master <code>salespeople</code> for import and sync.
        </p>
        <form onSubmit={(e) => void add(e)} className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-muted-foreground">Raw name</label>
            <input
              value={rawName}
              onChange={(e) => setRawName(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
            />
          </div>
          <SearchableSelect
            label="Salesperson"
            options={opts}
            value={spId}
            onChange={setSpId}
            placeholder="Search…"
          />
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs text-muted-foreground">Notes</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-10 w-full rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
            />
          </div>
          <Button type="submit" className="w-fit">
            <Plus className="mr-2 h-4 w-4" />
            Add mapping
          </Button>
        </form>
        <div className="rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.03] text-left text-xs text-muted-foreground">
                <th className="p-3">Raw</th>
                <th className="p-3">Salesperson</th>
                <th className="p-3 w-20 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mappings.map((m) => (
                <tr key={m.id} className="border-b border-white/5">
                  <td className="p-3 font-mono text-xs">{m.raw_name}</td>
                  <td className="p-3">
                    {people.find((p) => p.id === m.salesperson_id)?.name ?? m.salesperson_id}
                  </td>
                  <td className="p-3 text-right">
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      className="h-8 px-2"
                      onClick={async () => {
                        if (!confirm("Delete?")) return;
                        const res = await fetch(`/api/data/salesperson-mappings?id=${m.id}`, {
                          method: "DELETE",
                        });
                        const j = await res.json();
                        if (!j.ok) setError(j.error ?? "Delete failed");
                        else void load();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
