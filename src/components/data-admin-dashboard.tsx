"use client";

import { useState } from "react";

import { AdminTabs, type AdminTabId } from "@/components/data-admin/admin-tabs";
import { ImportDataTab } from "@/components/data-admin/import-tab";
import { LeadSourcesTab } from "@/components/data-admin/lead-sources-tab";
import { SalespersonMappingTab } from "@/components/data-admin/salesperson-mapping-tab";
import { SalespeopleTab } from "@/components/data-admin/salespeople-tab";
import { SourceMappingTab } from "@/components/data-admin/source-mapping-tab";
import { SpendEntryTab } from "@/components/data-admin/spend-tab";
import { SyncLogsTab } from "@/components/data-admin/sync-logs-tab";

export function DataAdminDashboard() {
  const [tab, setTab] = useState<AdminTabId>("salespeople");

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 pb-10">
      <div className="rounded-2xl border border-emerald-100/10 bg-hero-gradient p-6">
        <p className="text-xs uppercase tracking-[0.24em] text-emerald-300/80">Data architecture</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Data Admin</h2>
        <p className="mt-2 max-w-4xl text-sm text-muted-foreground">
          Master data, mappings, file import → staging → <code>leads</code> promotion, spend entry,
          and import logs. Connects to Supabase: <code>salespeople</code>,{" "}
          <code>lead_sources</code>, <code>source_mappings</code>,{" "}
          <code>salesperson_mappings</code>, <code>leads_staging</code>, <code>leads</code>,{" "}
          <code>source_spend</code>, <code>import_logs</code>, <code>import_batches</code>.
        </p>
      </div>

      <AdminTabs active={tab} onChange={setTab} />

      {tab === "salespeople" ? <SalespeopleTab /> : null}
      {tab === "leadSources" ? <LeadSourcesTab /> : null}
      {tab === "sourceMapping" ? <SourceMappingTab /> : null}
      {tab === "salespersonMapping" ? <SalespersonMappingTab /> : null}
      {tab === "import" ? <ImportDataTab /> : null}
      {tab === "spend" ? <SpendEntryTab /> : null}
      {tab === "logs" ? <SyncLogsTab /> : null}
    </div>
  );
}
