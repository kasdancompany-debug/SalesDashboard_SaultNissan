import type { ColumnMapping } from "@/lib/data/import-types";

/** Best-effort header → canonical field pairing for the import wizard. */
export function suggestColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const lowered = headers.map((h) => h.toLowerCase().trim());

  mapping.external_id = headers.find(
    (h, i) =>
      /^(lead_?id|external_?id|id)$/i.test(h.trim()) || lowered[i].includes("lead id"),
  );

  mapping.created_at = headers.find(
    (h) =>
      h.toLowerCase().includes("created") ||
      h.toLowerCase().includes("submitted") ||
      h.toLowerCase() === "timestamp",
  );

  mapping.raw_source = headers.find(
    (h) =>
      h.toLowerCase().includes("source") ||
      h.toLowerCase().includes("vendor") ||
      h.toLowerCase().includes("channel"),
  );

  mapping.raw_salesperson = headers.find(
    (h) =>
      h.toLowerCase().includes("sales") ||
      h.toLowerCase().includes("rep") ||
      h.toLowerCase().includes("agent") ||
      h.toLowerCase().includes("owner"),
  );

  mapping.campaign = headers.find((h) => h.toLowerCase().includes("campaign"));
  mapping.provider = headers.find((h) => h.toLowerCase().includes("provider"));
  mapping.form_name = headers.find(
    (h) => h.toLowerCase().includes("form") || h.toLowerCase().includes("landing"),
  );

  mapping.appointment_generated = headers.find(
    (h) =>
      (h.toLowerCase().includes("appointment") || h.toLowerCase().includes("appt")) &&
      !h.toLowerCase().includes("date"),
  );

  mapping.sold = headers.find(
    (h) => h.toLowerCase() === "sold" || h.toLowerCase().startsWith("is_sold"),
  );

  mapping.sold_date = headers.find(
    (h) => h.toLowerCase().includes("sold") && h.toLowerCase().includes("date"),
  );
  mapping.appointment_date = headers.find(
    (h) =>
      (h.toLowerCase().includes("appointment") || h.toLowerCase().includes("appt")) &&
      h.toLowerCase().includes("date"),
  );

  mapping.close_status = headers.find((h) => h.toLowerCase().includes("status"));

  return mapping;
}
