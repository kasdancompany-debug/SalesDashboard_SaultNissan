import type { ReactNode } from "react";

export function SettingsField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[13px] font-medium leading-none text-zinc-200">{label}</p>
      {children}
      {error ? (
        <p className="text-[11px] leading-snug text-rose-300/95" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-[11px] leading-snug text-zinc-500">{hint}</p>
      )}
    </div>
  );
}
