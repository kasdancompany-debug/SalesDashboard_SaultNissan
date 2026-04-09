import { Button } from "@/components/ui/button";

export function SettingsSectionIntro({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-zinc-950/30 px-4 py-3">
      <p className="text-[13px] font-medium text-zinc-100">{title}</p>
      <p className="mt-1 text-[12px] leading-relaxed text-zinc-500">{description}</p>
    </div>
  );
}

export function SettingsToggleRow({
  title,
  subtitle,
  defaultChecked = false,
  checked,
  onCheckedChange,
}: {
  title: string;
  subtitle: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  const controlled = checked !== undefined && onCheckedChange !== undefined;
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-white/[0.06] bg-zinc-950/25 px-3 py-2.5 transition-colors hover:border-white/[0.1] hover:bg-zinc-900/40">
      <div className="min-w-0 pr-2">
        <p className="text-[13px] font-medium text-zinc-100">{title}</p>
        <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{subtitle}</p>
      </div>
      <input
        type="checkbox"
        {...(controlled
          ? { checked, onChange: (e) => onCheckedChange(e.target.checked) }
          : { defaultChecked })}
        className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-zinc-600 bg-zinc-950 accent-zinc-400"
      />
    </label>
  );
}

export function SettingsLogoUploadCard({
  label,
  fileName,
  onUpload,
}: {
  label: string;
  fileName: string;
  onUpload: () => void;
}) {
  return (
    <div className="rounded-lg border border-dashed border-white/[0.1] bg-zinc-950/30 p-3">
      <p className="text-[13px] font-medium text-zinc-100">{label}</p>
      <p className="mt-0.5 text-[11px] text-zinc-500">{fileName}</p>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-h-9 flex-1 items-center rounded-md border border-white/[0.06] bg-zinc-950/50 px-2.5 text-[11px] text-zinc-500">
          Drag a file here or choose below
        </div>
        <Button size="sm" variant="ghost" className="h-8 text-[12px]" onClick={onUpload}>
          Replace
        </Button>
      </div>
    </div>
  );
}

export function SettingsMetricPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "warning" | "neutral";
}) {
  const toneClass =
    tone === "success"
      ? "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-100/95"
      : tone === "warning"
        ? "border-amber-500/20 bg-amber-500/[0.06] text-amber-100/95"
        : "border-white/[0.06] bg-zinc-900/50 text-zinc-200";

  return (
    <div className={`rounded-md border px-2.5 py-2 ${toneClass}`}>
      <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-zinc-500">{label}</p>
      <p className="mt-1 font-semibold tabular-nums text-[15px] leading-none tracking-tight">{value}</p>
    </div>
  );
}

export function SettingsHeroIntro({
  kicker,
  title,
  description,
}: {
  kicker: string;
  title: string;
  description: string;
}) {
  return (
    <header className="rounded-xl border border-white/[0.06] bg-zinc-950/45 px-5 py-4 shadow-sm shadow-black/20">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500">{kicker}</p>
      <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-50">{title}</h1>
      <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-zinc-400">{description}</p>
    </header>
  );
}
