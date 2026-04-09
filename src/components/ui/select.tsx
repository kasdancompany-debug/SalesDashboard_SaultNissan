import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  options: string[];
};

export function Select({ className, options, ...props }: SelectProps) {
  return (
    <div className="relative">
      <select
        className={cn(
          "h-10 w-full appearance-none rounded-lg border border-white/[0.08] bg-zinc-950/40 px-3 pr-9 text-[13px] text-zinc-100 outline-none transition-colors duration-150 focus:border-zinc-500/45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-500/35",
          className,
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
    </div>
  );
}
