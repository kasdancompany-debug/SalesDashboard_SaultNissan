import { fetchAllActivixLeads } from "@/lib/activix/client";
import { DateRangeFilter } from "@/lib/activix/types";
import { transformActivixLead } from "@/lib/activix/transform";
import { getSupabaseServerClient } from "@/lib/supabase/server";

type LogStatus = "success" | "warning" | "failed" | "running";

async function logImportActivity(params: {
  sourceSystem: string;
  status: LogStatus;
  recordsProcessed: number;
  errorMessage?: string;
}) {
  const supabaseServer = getSupabaseServerClient();
  await supabaseServer.from("import_logs").insert({
    source_system: params.sourceSystem,
    status: params.status,
    records_processed: params.recordsProcessed,
    error_message: params.errorMessage ?? null,
  });
}

export async function syncLeadsFromActivix(filters: DateRangeFilter) {
  const supabaseServer = getSupabaseServerClient();
  await logImportActivity({
    sourceSystem: "Activix Leads Sync",
    status: "running",
    recordsProcessed: 0,
  });

  try {
    const [{ data: sources, error: sourcesError }, { data: salespeople, error: salespeopleError }] =
      await Promise.all([
        supabaseServer.from("lead_sources").select("id,name"),
        supabaseServer.from("salespeople").select("id,active"),
      ]);

    if (sourcesError) throw sourcesError;
    if (salespeopleError) throw salespeopleError;

    const rawLeads = await fetchAllActivixLeads<Record<string, unknown>>(filters);
    const transformed = rawLeads.map((record) =>
      transformActivixLead(record, {
        sources: sources ?? [],
        salespeople: salespeople ?? [],
      }),
    );

    if (!transformed.length) {
      await logImportActivity({
        sourceSystem: "Activix Leads Sync",
        status: "warning",
        recordsProcessed: 0,
        errorMessage: "No records returned for selected date range",
      });
      return { imported: 0 };
    }

    const { error: upsertError } = await supabaseServer.from("leads").upsert(transformed, {
      onConflict: "external_id",
      ignoreDuplicates: false,
    });

    if (upsertError) throw upsertError;

    await logImportActivity({
      sourceSystem: "Activix Leads Sync",
      status: "success",
      recordsProcessed: transformed.length,
    });

    return { imported: transformed.length };
  } catch (error) {
    await logImportActivity({
      sourceSystem: "Activix Leads Sync",
      status: "failed",
      recordsProcessed: 0,
      errorMessage: error instanceof Error ? error.message : "Unknown sync error",
    });
    throw error;
  }
}

export async function normalizeLeadSources() {
  const supabaseServer = getSupabaseServerClient();
  try {
    const [{ data: leads, error: leadsError }, { data: sources, error: sourcesError }] =
      await Promise.all([
        supabaseServer
          .from("leads")
          .select("id,provider,campaign,raw_payload,source_id")
          .order("created_at", { ascending: false })
          .limit(2000),
        supabaseServer.from("lead_sources").select("id,name"),
      ]);

    if (leadsError) throw leadsError;
    if (sourcesError) throw sourcesError;

    const sourceList = sources ?? [];
    let updated = 0;

    for (const lead of leads ?? []) {
      const payload = (lead.raw_payload ?? {}) as Record<string, unknown>;
      const candidate = String(payload.source_name ?? lead.provider ?? lead.campaign ?? "").toLowerCase();
      const match = sourceList.find((source) => candidate.includes(source.name.toLowerCase()));
      if (!match || match.id === lead.source_id) continue;

      const { error } = await supabaseServer
        .from("leads")
        .update({ source_id: match.id })
        .eq("id", lead.id);

      if (!error) updated += 1;
    }

    return { updated };
  } catch (error) {
    await logImportActivity({
      sourceSystem: "Activix Normalize Sources",
      status: "failed",
      recordsProcessed: 0,
      errorMessage: error instanceof Error ? error.message : "Unknown normalize error",
    });
    throw error;
  }
}

export async function assignSalespeople() {
  const supabaseServer = getSupabaseServerClient();
  try {
    const [{ data: unassignedLeads, error: leadsError }, { data: salespeople, error: salesError }] =
      await Promise.all([
        supabaseServer
          .from("leads")
          .select("id")
          .is("salesperson_id", null)
          .order("created_at", { ascending: true })
          .limit(2000),
        supabaseServer.from("salespeople").select("id,active").eq("active", true),
      ]);

    if (leadsError) throw leadsError;
    if (salesError) throw salesError;

    const pool = (salespeople ?? []).map((rep) => rep.id);
    if (!pool.length || !(unassignedLeads ?? []).length) {
      return { assigned: 0 };
    }

    let assigned = 0;
    for (const [index, lead] of (unassignedLeads ?? []).entries()) {
      const salespersonId = pool[index % pool.length];
      const { error } = await supabaseServer
        .from("leads")
        .update({ salesperson_id: salespersonId })
        .eq("id", lead.id);

      if (!error) assigned += 1;
    }

    return { assigned };
  } catch (error) {
    await logImportActivity({
      sourceSystem: "Activix Assign Salespeople",
      status: "failed",
      recordsProcessed: 0,
      errorMessage: error instanceof Error ? error.message : "Unknown assignment error",
    });
    throw error;
  }
}

export async function refreshLeaderboardSnapshots(snapshotDate?: string) {
  const supabaseServer = getSupabaseServerClient();
  const effectiveDate = snapshotDate ?? new Date().toISOString().slice(0, 10);
  try {
    const { data: salespeople, error: salesError } = await supabaseServer
      .from("salespeople")
      .select("id,name")
      .eq("active", true);
    if (salesError) throw salesError;

    const rows: Array<{
      salesperson_id: string;
      snapshot_date: string;
      leads_count: number;
      appointments_count: number;
      sold_count: number;
      close_rate: number;
      weighted_score: number;
      rank: number;
      badges: string[];
      streak_count: number;
    }> = [];

    for (const salesperson of salespeople ?? []) {
      const { data: leads, error } = await supabaseServer
        .from("leads")
        .select("id,sold,appointment_generated")
        .eq("salesperson_id", salesperson.id);
      if (error) throw error;

      const leadsCount = leads?.length ?? 0;
      const appointmentsCount = leads?.filter((lead) => lead.appointment_generated).length ?? 0;
      const soldCount = leads?.filter((lead) => lead.sold).length ?? 0;
      const closeRate = leadsCount ? soldCount / leadsCount : 0;
      const weightedScore = soldCount * 20 + appointmentsCount * 8 + leadsCount * 2 + closeRate * 50;

      const badges: string[] = [];
      if (leadsCount > 120) badges.push("Lead Hunter");
      if (appointmentsCount > 85) badges.push("Appointment Setter");
      if (soldCount > 25) badges.push("Closer");

      rows.push({
        salesperson_id: salesperson.id,
        snapshot_date: effectiveDate,
        leads_count: leadsCount,
        appointments_count: appointmentsCount,
        sold_count: soldCount,
        close_rate: Number(closeRate.toFixed(4)),
        weighted_score: Number(weightedScore.toFixed(2)),
        rank: 0,
        badges,
        streak_count: Math.max(1, Math.min(8, Math.floor(soldCount / 5))),
      });
    }

    rows.sort((a, b) => b.weighted_score - a.weighted_score);
    rows.forEach((row, idx) => {
      row.rank = idx + 1;
    });

    if (rows.length) {
      const { error } = await supabaseServer.from("leaderboard_snapshots").upsert(rows, {
        onConflict: "salesperson_id,snapshot_date",
      });
      if (error) throw error;
    }

    await logImportActivity({
      sourceSystem: "Activix Refresh Leaderboard",
      status: "success",
      recordsProcessed: rows.length,
    });

    return { snapshots: rows.length, snapshotDate: effectiveDate };
  } catch (error) {
    await logImportActivity({
      sourceSystem: "Activix Refresh Leaderboard",
      status: "failed",
      recordsProcessed: 0,
      errorMessage: error instanceof Error ? error.message : "Unknown leaderboard refresh error",
    });
    throw error;
  }
}
