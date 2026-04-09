import { LocalLeadInsert } from "@/lib/activix/types";

type SourceLookup = {
  id: string;
  name: string;
};

type SalespersonLookup = {
  id: string;
  active: boolean;
};

const FIELD_ALIASES = {
  externalId: ["external_id", "id", "lead_id", "externalId"],
  createdAt: ["created_at", "createdAt", "submitted_at", "timestamp"],
  sourceName: ["source_name", "source", "lead_source", "vendor_source"],
  campaign: ["campaign", "campaign_name", "utm_campaign"],
  provider: ["provider", "source_provider", "vendor"],
  formName: ["form_name", "form", "formName"],
  salespersonId: ["salesperson_id", "owner_id", "assigned_rep_id"],
  sold: ["sold", "is_sold", "was_sold"],
  soldDate: ["sold_date", "soldAt", "sale_date"],
  appointmentGenerated: ["appointment_generated", "has_appointment", "appointment"],
  appointmentDate: ["appointment_date", "appointmentAt", "appt_date"],
  closeStatus: ["close_status", "status", "lead_status"],
} as const;

function pick<T = unknown>(record: Record<string, unknown>, keys: readonly string[]) {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) {
      return record[key] as T;
    }
  }
  return undefined;
}

function toBoolean(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  if (typeof value === "string") {
    const normalized = value.toLowerCase().trim();
    return ["true", "1", "yes", "sold", "closed_won"].includes(normalized);
  }
  return false;
}

function toIso(value: unknown) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeCloseStatus(value: unknown, sold: boolean) {
  if (sold) return "sold";
  const normalized = String(value ?? "open").toLowerCase().trim();
  const allowed = new Set([
    "open",
    "contacted",
    "appointment_set",
    "sold",
    "lost",
    "duplicate",
  ]);
  return allowed.has(normalized) ? normalized : "open";
}

function matchSourceId(sourceName: string | undefined, sources: SourceLookup[]) {
  if (!sourceName) return sources[0]?.id ?? "";
  const normalized = sourceName.toLowerCase().trim();
  const direct = sources.find((s) => s.name.toLowerCase() === normalized);
  if (direct) return direct.id;
  const fuzzy = sources.find((s) => normalized.includes(s.name.toLowerCase()));
  return fuzzy?.id ?? sources[0]?.id ?? "";
}

function matchSalespersonId(rawSalespersonId: unknown, salespeople: SalespersonLookup[]) {
  if (rawSalespersonId) {
    const normalized = String(rawSalespersonId);
    const direct = salespeople.find((s) => s.id === normalized && s.active);
    if (direct) return direct.id;
  }
  return null;
}

export function transformActivixLead(
  rawRecord: Record<string, unknown>,
  lookups: {
    sources: SourceLookup[];
    salespeople: SalespersonLookup[];
  },
): LocalLeadInsert {
  const externalIdRaw = pick(rawRecord, FIELD_ALIASES.externalId);
  const externalId = String(externalIdRaw ?? crypto.randomUUID());

  const sold = toBoolean(pick(rawRecord, FIELD_ALIASES.sold));
  const appointmentGenerated = toBoolean(pick(rawRecord, FIELD_ALIASES.appointmentGenerated));
  const closeStatus = normalizeCloseStatus(pick(rawRecord, FIELD_ALIASES.closeStatus), sold);

  const sourceName = pick<string>(rawRecord, FIELD_ALIASES.sourceName);
  const sourceId = matchSourceId(sourceName, lookups.sources);

  return {
    external_id: externalId,
    source_id: sourceId,
    salesperson_id: matchSalespersonId(
      pick(rawRecord, FIELD_ALIASES.salespersonId),
      lookups.salespeople,
    ),
    campaign: (pick<string>(rawRecord, FIELD_ALIASES.campaign) ?? null) as string | null,
    provider: (pick<string>(rawRecord, FIELD_ALIASES.provider) ?? null) as string | null,
    form_name: (pick<string>(rawRecord, FIELD_ALIASES.formName) ?? null) as string | null,
    appointment_generated: appointmentGenerated,
    sold,
    sold_date: toIso(pick(rawRecord, FIELD_ALIASES.soldDate)),
    appointment_date: toIso(pick(rawRecord, FIELD_ALIASES.appointmentDate)),
    close_status: closeStatus,
    raw_payload: rawRecord,
    created_at: toIso(pick(rawRecord, FIELD_ALIASES.createdAt)) ?? new Date().toISOString(),
  };
}
