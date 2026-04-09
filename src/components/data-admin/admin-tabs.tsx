"use client";

import { cn } from "@/lib/utils";

export type AdminTabId =
  | "salespeople"
  | "leadSources"
  | "sourceMapping"
  | "salespersonMapping"
  | "import"
  | "spend"
  | "logs";

const TABS: { id: AdminTabId; label: string }[] = [
  { id: "salespeople", label: "Salespeople" },
  { id: "leadSources", label: "Lead Sources" },
  { id: "sourceMapping", label: "Source Mapping" },
  { id: "salespersonMapping", label: "Salesperson Mapping" },
  { id: "import", label: "Import Data" },
  { id: "spend", label: "Spend Entry" },
  { id: "logs", label: "Sync Logs" },
];

export function AdminTabs({
  active,
  onChange,
}: {
  active: AdminTabId;
  onChange: (id: AdminTabId) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-black/20 p-2">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-medium transition",
            active === tab.id
              ? "bg-white/15 text-white shadow-soft"
              : "text-muted-foreground hover:bg-white/5 hover:text-white",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
