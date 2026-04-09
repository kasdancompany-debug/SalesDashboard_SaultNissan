export type TrendLabel = "Improving" | "Declining" | "Stable";
export type TrendDirection = "up" | "down" | "neutral";
export type TrendColor = "green" | "red" | "gray";

type TrendOptions = {
  inverted?: boolean;
  stableThreshold?: number;
};

export function getTrendSignal(changePct: number, options: TrendOptions = {}) {
  const { inverted = false, stableThreshold = 2 } = options;
  const effectiveChange = inverted ? -changePct : changePct;

  if (effectiveChange > stableThreshold) {
    return {
      label: "Improving" as TrendLabel,
      direction: "up" as TrendDirection,
      color: "green" as TrendColor,
      badgeVariant: "success" as const,
      textClass: "text-emerald-300",
    };
  }

  if (effectiveChange < -stableThreshold) {
    return {
      label: "Declining" as TrendLabel,
      direction: "down" as TrendDirection,
      color: "red" as TrendColor,
      badgeVariant: "danger" as const,
      textClass: "text-rose-300",
    };
  }

  return {
    label: "Stable" as TrendLabel,
    direction: "neutral" as TrendDirection,
    color: "gray" as TrendColor,
    badgeVariant: "neutral" as const,
    textClass: "text-slate-300",
  };
}

export function formatChangePct(changePct: number) {
  return `${changePct >= 0 ? "+" : ""}${changePct.toFixed(1)}%`;
}
