export type KPI = {
  label: string;
  value: string;
  changePct: number;
  inverted?: boolean;
};

export type LeadSourceStatus = "Scale" | "Watch" | "Kill";

export type LeadSourceMetric = {
  id: string;
  source: string;
  campaign: string;
  platform: string;
  salesperson: string;
  leads: number;
  appointments: number;
  sold: number;
  spend: number;
  monthlyAverage90d: number;
  trendVsPriorPct: number;
  sparkline: number[];
  status: LeadSourceStatus;
};

export type DashboardRange = "Last 30 days" | "Last 90 days";

export type SalesBadge =
  | "Lead Hunter"
  | "Appointment Setter"
  | "Closer"
  | "Consistency King"
  | "Heat Check"
  | "Giant Killer";

export type SalesLeaderboardEntry = {
  id: string;
  name: string;
  leadsCount: number;
  appointmentsCount: number;
  soldCount: number;
  closeRate: number;
  streakCount: number;
  badges: SalesBadge[];
  previousScore: number;
};

/** One lead row after CSV mapping — drives all dashboard metrics. */
export type NormalizedLead = {
  id: string;
  /** Local calendar date YYYY-MM-DD */
  dateIso: string;
  source: string;
  salesperson: string;
  campaign: string;
  platform: string;
  appointment: boolean;
  sold: boolean;
  spend: number;
};
