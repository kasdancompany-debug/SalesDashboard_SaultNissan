"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "./use-api";

type Sp = {
  id: string;
  name: string;
  role: string;
  active: boolean;
};

export function SalespeopleTab() {
  const [rows, setRows] = useState<Sp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", role: "", active: true });
  const [editingId, setEditingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await apiFetch<{ data: Sp[] }>("/api/data/salespeople");
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRows(res.data ?? []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.role.trim()) return;
    if (editingId) {
      const res = await apiFetch<{ data: Sp }>(`/api/data/salespeople/${editingId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name.trim(),
          role: form.role.trim(),
          active: form.active,
        }),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
    } else {
      const res = await apiFetch<{ data: Sp }>("/api/data/salespeople", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          role: form.role.trim(),
          active: form.active,
        }),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
    }
    setForm({ name: "", role: "", active: true });
    setEditingId(null);
    void load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this salesperson?")) return;
    const res = await apiFetch(`/api/data/salespeople/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    void load();
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Master salespeople</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <p className="text-sm text-rose-300">{error}</p> : null}
          <form onSubmit={submit} className="grid gap-3 md:grid-cols-4">
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Name"
              className="h-10 rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
            />
            <input
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              placeholder="Role"
              className="h-10 rounded-xl border border-white/10 bg-card/90 px-3 text-sm outline-none focus:border-primary/70"
            />
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              />
              Active
            </label>
            <div className="flex gap-2">
              <Button type="submit">
                <Plus className="mr-1 h-4 w-4" />
                {editingId ? "Save" : "Add"}
              </Button>
              {editingId ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditingId(null);
                    setForm({ name: "", role: "", active: true });
                  }}
                >
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
          <div className="rounded-xl border border-white/10">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.03] text-left text-xs text-muted-foreground">
                  <th className="p-3">Name</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Active</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="p-3 font-medium">{r.name}</td>
                    <td className="p-3 text-muted-foreground">{r.role}</td>
                    <td className="p-3">{r.active ? "Yes" : "No"}</td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => {
                            setEditingId(r.id);
                            setForm({ name: r.name, role: r.role, active: r.active });
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          className="h-8 px-2"
                          onClick={() => void remove(r.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
