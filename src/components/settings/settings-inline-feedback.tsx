import { Button } from "@/components/ui/button";

export function SettingsInlineEmpty({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-white/[0.08] bg-zinc-950/25 px-6 py-10 text-center">
      <p className="text-[13px] text-zinc-500">{text}</p>
    </div>
  );
}

export function SettingsInlineError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-rose-500/20 bg-rose-950/30 px-4 py-3">
      <p className="text-[13px] text-rose-200/95">We couldn&apos;t load this section. Check your connection and try again.</p>
      <Button size="sm" variant="ghost" className="mt-2 h-8 text-[12px] text-rose-200/90 hover:text-rose-50" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
