import type { ColumnMapping } from "@/lib/data/import-types";
import type { NormalizedLead } from "@/lib/analytics-types";

function cell(row: Record<string, string>, mapping: ColumnMapping, key: keyof ColumnMapping): string {
  const header = mapping[key];
  if (!header) return "";
  return String(row[header] ?? "").trim();
}

function toIsoLocal(d: Date): string {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parse various date strings / Excel exports to local YYYY-MM-DD. */
export function parseLeadDateIso(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) {
    return toIsoLocal(d);
  }
  const mdy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/.exec(s);
  if (mdy) {
    const month = Number(mdy[1]);
    const day = Number(mdy[2]);
    let year = Number(mdy[3]);
    if (year < 100) year += 2000;
    const dt = new Date(year, month - 1, day);
    if (!Number.isNaN(dt.getTime())) return toIsoLocal(dt);
  }
  return null;
}

function toBool(s: string): boolean {
  const v = s.toLowerCase();
  return ["1", "true", "yes", "y", "sold", "booked", "set"].includes(v);
}

/**
 * Map raw file rows + column mapping → normalized leads.
 * Rows without `created_at` (mapped) are skipped.
 */
export function normalizeRowsToLeads(
  rows: Record<string, string>[],
  mapping: ColumnMapping,
): { leads: NormalizedLead[]; skipped: number } {
  const leads: NormalizedLead[] = [];
  let skipped = 0;

  rows.forEach((row, index) => {
    const createdRaw = cell(row, mapping, "created_at");
    const dateIso = parseLeadDateIso(createdRaw);
    if (!dateIso) {
      skipped += 1;
      return;
    }

    const ext = cell(row, mapping, "external_id");
    const id = ext || `lead-${index}-${dateIso}`;

    const source = cell(row, mapping, "raw_source") || "Unknown source";
    const salesperson = cell(row, mapping, "raw_salesperson") || "Unassigned";
    const campaign = cell(row, mapping, "campaign") || "—";
    const provider = cell(row, mapping, "provider") || "—";

    const appt = toBool(cell(row, mapping, "appointment_generated"));
    const sold = toBool(cell(row, mapping, "sold"));

    leads.push({
      id,
      dateIso,
      source,
      salesperson,
      campaign,
      platform: provider,
      appointment: appt,
      sold,
      spend: 0,
    });
  });

  return { leads, skipped };
}
