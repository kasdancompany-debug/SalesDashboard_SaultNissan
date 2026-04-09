import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SettingsTableShellProps = {
  children: ReactNode;
  className?: string;
  tableClassName?: string;
};

/** Admin-style data table: tight rows, clear header separation. */
export function SettingsTableShell({ children, className, tableClassName }: SettingsTableShellProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-white/[0.06] bg-zinc-950/30 shadow-inner shadow-black/20",
        className,
      )}
    >
      <table className={cn("w-full border-collapse text-[13px] text-zinc-300", tableClassName)}>{children}</table>
    </div>
  );
}

export function SettingsTableHeadRow({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-white/[0.06] bg-zinc-950/60 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
      {children}
    </thead>
  );
}
