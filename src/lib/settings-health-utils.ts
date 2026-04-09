import { AlertTriangle, CheckCircle2, XCircle, type LucideIcon } from "lucide-react";
import type { HealthStatus } from "@/lib/settings-config";

export function healthStatusBadgeVariant(status: HealthStatus): "success" | "warning" | "danger" {
  if (status === "Healthy" || status === "Connected") return "success";
  if (status === "Warning" || status === "Needs Review") return "warning";
  return "danger";
}

export function healthStatusIcon(status: HealthStatus): LucideIcon {
  if (status === "Healthy" || status === "Connected") return CheckCircle2;
  if (status === "Warning" || status === "Needs Review") return AlertTriangle;
  return XCircle;
}

/** Icon tint per operational state (pairs with status badge). */
export function healthStatusIconClass(status: HealthStatus): string {
  if (status === "Healthy" || status === "Connected") return "text-emerald-400/85";
  if (status === "Warning" || status === "Needs Review") return "text-amber-400/85";
  return "text-rose-400/85";
}
