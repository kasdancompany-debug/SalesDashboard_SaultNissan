import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SettingsStickySaveBar({
  visible,
  saving,
  onSave,
  onDiscard,
}: {
  visible: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}) {
  if (!visible) return null;
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[120] border-t border-white/[0.06] bg-zinc-950/92 px-4 py-2.5 shadow-[0_-4px_24px_rgba(0,0,0,0.35)] backdrop-blur-md"
      role="region"
      aria-label="Unsaved changes"
    >
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] leading-snug text-zinc-400">
          You have unsaved changes. Save to update this workspace, or discard to restore the last saved configuration.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 text-[12px] text-zinc-400 hover:text-zinc-200"
            onClick={onDiscard}
            disabled={saving}
          >
            Discard
          </Button>
          <Button type="button" size="sm" className="h-8 gap-1.5 text-[12px]" onClick={onSave} disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}
