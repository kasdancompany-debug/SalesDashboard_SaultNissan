import { cn } from "@/lib/utils";

type ChartContainerProps = {
  children: React.ReactNode;
  className?: string;
  /** Wider max height for charts with a legend or extra series. */
  variant?: "default" | "tall";
};

/**
 * Fluid-sized box for Recharts ResponsiveContainer: full width, responsive height
 * bounded by clamp (no fixed pixel height, no overflow scroll on the chart).
 */
export function ChartContainer({ children, className, variant = "default" }: ChartContainerProps) {
  return (
    <div
      className={cn(
        "w-full min-w-0",
        variant === "tall"
          ? "h-[clamp(13rem,min(34vw,42vh),28rem)]"
          : "h-[clamp(12rem,min(32vw,40vh),26rem)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Compact trend sparkline: scales slightly with viewport, capped—not a fixed 48px box. */
export function SparklineChartContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("h-[clamp(2.25rem,min(6vw,8vh),3rem)] w-full min-w-0", className)}>{children}</div>
  );
}
