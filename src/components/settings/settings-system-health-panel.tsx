import { ExternalLink, PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SettingsHealthGrid } from "@/components/settings/settings-health-grid";

export function SettingsSystemHealthPanel() {
  return (
    <section className="rounded-xl border border-white/[0.06] bg-zinc-950/25 p-4 shadow-sm shadow-black/15">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.05] pb-3">
        <div className="min-w-0">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-500">Operational health</h2>
          <p className="mt-1 max-w-xl text-[12px] leading-snug text-zinc-500">
            Live sync, data quality, and pipeline signals for this workspace. Use logs for root-cause detail.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-[12px] text-zinc-400 hover:text-zinc-200">
            <ExternalLink className="h-3.5 w-3.5 opacity-70" />
            Integration logs
          </Button>
          <Button size="sm" className="h-8 gap-1.5 text-[12px]">
            <PlugZap className="h-3.5 w-3.5" />
            Run sync
          </Button>
        </div>
      </div>
      <SettingsHealthGrid />
    </section>
  );
}
