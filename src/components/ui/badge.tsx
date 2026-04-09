import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums tracking-wide transition ring-1 ring-inset",
  {
    variants: {
      variant: {
        neutral: "bg-zinc-800/80 text-zinc-300 ring-white/[0.06]",
        success: "bg-emerald-500/15 text-emerald-200/95 ring-emerald-500/20",
        warning: "bg-amber-500/15 text-amber-200/95 ring-amber-500/20",
        danger: "bg-rose-500/15 text-rose-200/95 ring-rose-500/20",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
