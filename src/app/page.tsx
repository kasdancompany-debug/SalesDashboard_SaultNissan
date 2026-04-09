import { OverviewDashboard } from "@/components/overview-dashboard";

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-5 pb-10">
      <div className="rounded-2xl border border-cyan-100/10 bg-hero-gradient p-6">
        <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80">
          Dealership Analytics
        </p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">Overview</h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Monitor lead quality, campaign performance, and sales execution in one command
          center built for fast decisions.
        </p>
      </div>
      <OverviewDashboard />
    </div>
  );
}
