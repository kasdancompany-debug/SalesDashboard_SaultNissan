import type {
  CampaignCostRule,
  CampaignCostRuleStatus,
  CostAttributionType,
  CostModelType,
} from "@/lib/settings-config";

export type CostRuleFormState = {
  campaignLabel: string;
  assignedSource: string;
  costModel: CostModelType;
  monthlyFixedCad: string;
  variableSpendSummary: string;
  dateStart: string;
  dateEnd: string;
  attributionType: CostAttributionType;
  status: CampaignCostRuleStatus;
  cplAssumptionCad: string;
  cpaAssumptionCad: string;
  notes: string;
};

export function campaignRuleToForm(rule: CampaignCostRule): CostRuleFormState {
  return {
    campaignLabel: rule.campaignLabel,
    assignedSource: rule.assignedSource,
    costModel: rule.costModel,
    monthlyFixedCad: rule.monthlyFixedCad === null ? "" : String(rule.monthlyFixedCad),
    variableSpendSummary: rule.variableSpendSummary,
    dateStart: rule.dateStart,
    dateEnd: rule.dateEnd ?? "",
    attributionType: rule.attributionType,
    status: rule.status,
    cplAssumptionCad: rule.cplAssumptionCad === null ? "" : String(rule.cplAssumptionCad),
    cpaAssumptionCad: rule.cpaAssumptionCad === null ? "" : String(rule.cpaAssumptionCad),
    notes: rule.notes,
  };
}

export function emptyCostRuleForm(): CostRuleFormState {
  return {
    campaignLabel: "",
    assignedSource: "Meta",
    costModel: "Variable Spend",
    monthlyFixedCad: "",
    variableSpendSummary: "",
    dateStart: new Date().toISOString().slice(0, 10),
    dateEnd: "",
    attributionType: "Campaign",
    status: "Draft",
    cplAssumptionCad: "",
    cpaAssumptionCad: "",
    notes: "",
  };
}

export function parseOptionalNumber(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function formToCampaignRule(id: string, f: CostRuleFormState): CampaignCostRule {
  const monthlyParsed = parseOptionalNumber(f.monthlyFixedCad);
  let monthlyFixedCad: number | null;
  if (f.costModel === "Variable Spend") {
    monthlyFixedCad = null;
  } else if (f.costModel === "Organic / No Direct Cost") {
    monthlyFixedCad = monthlyParsed ?? 0;
  } else if (f.costModel === "Fixed Monthly") {
    monthlyFixedCad = monthlyParsed ?? 0;
  } else {
    monthlyFixedCad = monthlyParsed;
  }
  return {
    id,
    campaignLabel: f.campaignLabel.trim() || "Untitled campaign",
    assignedSource: f.assignedSource,
    costModel: f.costModel,
    monthlyFixedCad,
    variableSpendSummary: f.variableSpendSummary.trim() || "—",
    dateStart: f.dateStart || new Date().toISOString().slice(0, 10),
    dateEnd: f.dateEnd.trim() ? f.dateEnd.trim() : null,
    attributionType: f.attributionType,
    status: f.status,
    cplAssumptionCad: parseOptionalNumber(f.cplAssumptionCad),
    cpaAssumptionCad: parseOptionalNumber(f.cpaAssumptionCad),
    notes: f.notes.trim(),
  };
}

export function formatCad(value: number | null, empty = "—"): string {
  if (value === null) return empty;
  return new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatMonthlyColumn(rule: CampaignCostRule): string {
  if (rule.costModel === "Organic / No Direct Cost" && rule.monthlyFixedCad === 0) return "$0";
  if (rule.monthlyFixedCad === null) return "—";
  return `${formatCad(rule.monthlyFixedCad)}/mo`;
}

export function formatActiveRange(dateStart: string, dateEnd: string | null): string {
  const fmt = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" });
  if (!dateEnd) return `${fmt(dateStart)} → Ongoing`;
  return `${fmt(dateStart)} → ${fmt(dateEnd)}`;
}

export function costModelBadgeClass(model: CostModelType): string {
  switch (model) {
    case "Fixed Monthly":
      return "border-sky-500/20 bg-sky-500/[0.08] text-sky-100/95";
    case "Variable Spend":
      return "border-violet-500/20 bg-violet-500/[0.08] text-violet-100/95";
    case "Hybrid":
      return "border-amber-500/20 bg-amber-500/[0.08] text-amber-100/95";
    case "Organic / No Direct Cost":
      return "border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-100/95";
    default:
      return "border-white/[0.08] bg-zinc-800/60 text-zinc-200";
  }
}
