import { settingsTabs, type SettingsTabId } from "@/lib/settings-config";
import { cn } from "@/lib/utils";

export function SettingsTabBar({
  activeTab,
  onTabChange,
}: {
  activeTab: SettingsTabId;
  onTabChange: (id: SettingsTabId) => void;
}) {
  return (
    <nav
      className="rounded-lg border border-white/[0.06] bg-zinc-950/40 p-1"
      aria-label="Settings sections"
    >
      <div className="flex flex-wrap gap-0.5">
        {settingsTabs.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-left text-[12px] font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(222_26%_7%)]",
                active
                  ? "bg-zinc-800/90 text-zinc-100 shadow-sm shadow-black/25 ring-1 ring-white/[0.06]"
                  : "text-zinc-500 hover:bg-zinc-900/60 hover:text-zinc-300",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
