import type { SupabaseClient } from "@supabase/supabase-js";

import type { ColumnMapping, StagingValidationError } from "@/lib/data/import-types";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function val(row: Record<string, string>, mapping: ColumnMapping, key: keyof ColumnMapping) {
  const header = mapping[key];
  if (!header) return "";
  return String(row[header] ?? "").trim();
}

function toBool(s: string): boolean {
  const v = s.toLowerCase();
  return ["1", "true", "yes", "y", "sold", "booked"].includes(v);
}

function normalizeKey(s: string) {
  return s.toLowerCase().trim();
}

function safeIso(value: unknown, fallback: string) {
  if (value === null || value === undefined || value === "") return fallback;
  const t = new Date(String(value)).getTime();
  return Number.isNaN(t) ? fallback : new Date(t).toISOString();
}

function optionalIso(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const t = new Date(String(value)).getTime();
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

export async function resolveSourceId(
  supabase: SupabaseClient,
  rawSource: string,
  lookup: Map<string, string>,
): Promise<string | null> {
  const key = normalizeKey(rawSource);
  if (!key) return null;
  if (lookup.has(key)) return lookup.get(key) ?? null;

  const { data } = await supabase
    .from("source_mappings")
    .select("normalized_source_id")
    .ilike("raw_name", rawSource)
    .maybeSingle();

  if (data?.normalized_source_id) return data.normalized_source_id;

  const { data: fuzzy } = await supabase
    .from("lead_sources")
    .select("id,name")
    .ilike("name", `%${rawSource}%`)
    .limit(1)
    .maybeSingle();

  return fuzzy?.id ?? null;
}

export async function resolveSalespersonId(
  supabase: SupabaseClient,
  rawName: string,
  lookup: Map<string, string>,
): Promise<string | null> {
  const key = normalizeKey(rawName);
  if (!key) return null;
  if (lookup.has(key)) return lookup.get(key) ?? null;

  const { data } = await supabase
    .from("salesperson_mappings")
    .select("salesperson_id")
    .ilike("raw_name", rawName)
    .maybeSingle();

  if (data?.salesperson_id) return data.salesperson_id;

  const { data: exact } = await supabase
    .from("salespeople")
    .select("id")
    .ilike("name", rawName)
    .eq("active", true)
    .limit(1)
    .maybeSingle();

  return exact?.id ?? null;
}

export function buildMappedFields(
  row: Record<string, string>,
  columnMapping: ColumnMapping,
): Record<string, string | boolean | null> {
  const externalId = val(row, columnMapping, "external_id");
  const createdAt = val(row, columnMapping, "created_at");
  const rawSource = val(row, columnMapping, "raw_source");
  const rawSalesperson = val(row, columnMapping, "raw_salesperson");
  const campaign = val(row, columnMapping, "campaign");
  const provider = val(row, columnMapping, "provider");
  const formName = val(row, columnMapping, "form_name");
  const appointmentRaw = val(row, columnMapping, "appointment_generated");
  const soldRaw = val(row, columnMapping, "sold");
  const soldDate = val(row, columnMapping, "sold_date");
  const appointmentDate = val(row, columnMapping, "appointment_date");
  const closeStatus = val(row, columnMapping, "close_status");

  return {
    external_id: externalId || null,
    created_at: createdAt || null,
    raw_source: rawSource || null,
    raw_salesperson: rawSalesperson || null,
    campaign: campaign || null,
    provider: provider || null,
    form_name: formName || null,
    appointment_generated: appointmentRaw ? toBool(appointmentRaw) : false,
    sold: soldRaw ? toBool(soldRaw) : false,
    sold_date: soldDate || null,
    appointment_date: appointmentDate || null,
    close_status: closeStatus || "open",
  };
}

export function validateMappedRow(
  mapped: ReturnType<typeof buildMappedFields>,
  resolvedSourceId: string | null,
): StagingValidationError[] {
  const errors: StagingValidationError[] = [];
  if (!mapped.external_id) errors.push({ field: "external_id", message: "External ID is required" });
  if (!mapped.raw_source) errors.push({ field: "raw_source", message: "Source column required or empty row" });
  if (!resolvedSourceId)
    errors.push({
      field: "raw_source",
      message: "Could not resolve source; add a source mapping or fix raw value",
    });
  const allowed = new Set(["open", "contacted", "appointment_set", "sold", "lost", "duplicate"]);
  const cs = String(mapped.close_status || "open").toLowerCase();
  if (!allowed.has(cs)) errors.push({ field: "close_status", message: "Invalid close status" });
  return errors;
}

export async function loadMappingLookups(supabase: SupabaseClient) {
  const [sources, people] = await Promise.all([
    supabase.from("source_mappings").select("raw_name,normalized_source_id"),
    supabase.from("salesperson_mappings").select("raw_name,salesperson_id"),
  ]);

  const sourceMap = new Map<string, string>();
  for (const r of sources.data ?? []) {
    sourceMap.set(normalizeKey(r.raw_name), r.normalized_source_id);
  }
  const spMap = new Map<string, string>();
  for (const r of people.data ?? []) {
    spMap.set(normalizeKey(r.raw_name), r.salesperson_id);
  }
  return { sourceMap, spMap };
}

/** Insert validated rows into leads_staging. */
export async function insertStagingRows(params: {
  importBatchId: string;
  rows: Record<string, string>[];
  columnMapping: ColumnMapping;
}) {
  const supabase = getSupabaseServerClient();
  const { sourceMap, spMap } = await loadMappingLookups(supabase);

  const stagingInserts: Array<{
    import_batch_id: string;
    row_number: number;
    raw_row: Record<string, string>;
    mapped_fields: Record<string, unknown>;
    raw_source_text: string | null;
    raw_salesperson_text: string | null;
    resolved_source_id: string | null;
    resolved_salesperson_id: string | null;
    validation_status: "valid" | "invalid";
    validation_errors: StagingValidationError[];
  }> = [];

  for (let i = 0; i < params.rows.length; i++) {
    const row = params.rows[i];
    const mapped = buildMappedFields(row, params.columnMapping);
    const rawSource = String(mapped.raw_source ?? "");
    const rawSp = String(mapped.raw_salesperson ?? "");

    const resolvedSourceId = await resolveSourceId(supabase, rawSource, sourceMap);
    const resolvedSalespersonId = rawSp
      ? await resolveSalespersonId(supabase, rawSp, spMap)
      : null;

    const errors = validateMappedRow(mapped, resolvedSourceId);
    stagingInserts.push({
      import_batch_id: params.importBatchId,
      row_number: i + 1,
      raw_row: row,
      mapped_fields: mapped as Record<string, unknown>,
      raw_source_text: rawSource || null,
      raw_salesperson_text: rawSp || null,
      resolved_source_id: resolvedSourceId,
      resolved_salesperson_id: resolvedSalespersonId,
      validation_status: errors.length ? "invalid" : "valid",
      validation_errors: errors,
    });
  }

  const { error } = await supabase.from("leads_staging").insert(stagingInserts);
  if (error) throw error;

  const validCount = stagingInserts.filter((s) => s.validation_status === "valid").length;
  await supabase
    .from("import_batches")
    .update({ status: "staged", row_count: params.rows.length })
    .eq("id", params.importBatchId);

  await supabase.from("import_logs").insert({
    source_system: "File import → staging",
    status: validCount === stagingInserts.length ? "success" : "warning",
    records_processed: stagingInserts.length,
    error_message:
      validCount === stagingInserts.length
        ? null
        : `${stagingInserts.length - validCount} rows failed validation`,
  });

  return {
    staged: stagingInserts.length,
    valid: validCount,
    invalid: stagingInserts.length - validCount,
  };
}

/** Promote valid staging rows into public.leads (cleaned reporting). */
export async function promoteStagingBatch(importBatchId: string) {
  const supabase = getSupabaseServerClient();

  const { data: batch, error: batchErr } = await supabase
    .from("import_batches")
    .select("id,status")
    .eq("id", importBatchId)
    .single();
  if (batchErr || !batch) throw new Error("Import batch not found");

  const { data: stagingRows, error: stErr } = await supabase
    .from("leads_staging")
    .select("*")
    .eq("import_batch_id", importBatchId)
    .eq("validation_status", "valid")
    .is("promoted_at", null);

  if (stErr) throw stErr;

  let promoted = 0;
  for (const st of stagingRows ?? []) {
    const mapped = st.mapped_fields as Record<string, unknown>;
    const externalId = String(mapped.external_id ?? "");
    const createdAt = safeIso(mapped.created_at, new Date().toISOString());
    const closeStatus = String(mapped.close_status ?? "open").toLowerCase();
    const sold = Boolean(mapped.sold);

    const leadRow = {
      external_id: externalId,
      created_at: createdAt,
      source_id: st.resolved_source_id,
      salesperson_id: st.resolved_salesperson_id,
      campaign: (mapped.campaign as string) || null,
      provider: (mapped.provider as string) || null,
      form_name: (mapped.form_name as string) || null,
      appointment_generated: Boolean(mapped.appointment_generated),
      sold,
      sold_date: optionalIso(mapped.sold_date),
      appointment_date: optionalIso(mapped.appointment_date),
      close_status: sold ? "sold" : closeStatus,
      raw_payload: st.raw_row,
      import_batch_id: importBatchId,
      staging_row_id: st.id,
    };

    const { data: upserted, error: upErr } = await supabase
      .from("leads")
      .upsert(leadRow, { onConflict: "external_id" })
      .select("id")
      .maybeSingle();

    if (upErr) {
      await supabase
        .from("leads_staging")
        .update({
          validation_status: "invalid",
          validation_errors: [
            { message: upErr.message },
          ] as unknown as StagingValidationError[],
        })
        .eq("id", st.id);
      continue;
    }

    await supabase
      .from("leads_staging")
      .update({
        validation_status: "promoted",
        promoted_at: new Date().toISOString(),
        promoted_lead_id: upserted?.id ?? null,
      })
      .eq("id", st.id);

    promoted += 1;
  }

  await supabase
    .from("import_batches")
    .update({ status: "promoted" })
    .eq("id", importBatchId);

  await supabase.from("import_logs").insert({
    source_system: "Staging → leads (promote)",
    status: "success",
    records_processed: promoted,
  });

  return { promoted };
}
