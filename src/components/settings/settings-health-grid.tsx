import { Badge } from "@/components/ui/badge";
import { healthItems } from "@/lib/settings-config";
import { healthStatusBadgeVariant, healthStatusIcon, healthStatusIconClass } from "@/lib/settings-health-utils";
import { cn } from "@/lib/utils";

export function SettingsHealthGrid() {
  return (
    <section className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {healthItems.map((item) => {
        const Icon = healthStatusIcon(item.status);
        const iconTint = healthStatusIconClass(item.status);
        return (
          <div
            key={item.id}
            className={cn(
              "flex flex-col rounded-lg border border-white/[0.06] bg-zinc-950/35 px-3.5 py-3 transition-colors",
              "hover:border-white/[0.09] hover:bg-zinc-950/55",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-zinc-500">{item.label}</p>
              <Badge variant={healthStatusBadgeVariant(item.status)} className="shrink-0">
                {item.status}
              </Badge>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.06] bg-zinc-900/60">
                <Icon className={cn("h-3.5 w-3.5", iconTint)} strokeWidth={2} />
              </div>
              <p className="text-[17px] font-semibold tabular-nums tracking-tight text-zinc-50">{item.value}</p>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-zinc-500">{item.detail}</p>
          </div>
        );
      })}
    </section>
  );
}
