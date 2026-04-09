/** Canonical field keys for mapping file columns → staging / leads. */
export const LEAD_FIELD_KEYS = [
  "external_id",
  "created_at",
  "raw_source",
  "raw_salesperson",
  "campaign",
  "provider",
  "form_name",
  "appointment_generated",
  "sold",
  "sold_date",
  "appointment_date",
  "close_status",
] as const;

export type LeadFieldKey = (typeof LEAD_FIELD_KEYS)[number];

/** Maps each canonical field to the source file column header (or null if unmapped). */
export type ColumnMapping = Partial<Record<LeadFieldKey, string | null>>;

export type ParsedImportPreview = {
  headers: string[];
  rows: Record<string, string>[];
  sourceChannel: "csv_upload" | "excel_upload";
};

export type StagingValidationError = {
  field?: string;
  message: string;
};
