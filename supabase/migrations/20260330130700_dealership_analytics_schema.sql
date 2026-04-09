-- iLead Command Center schema
-- Run in Supabase SQL editor or as a migration.

create extension if not exists "pgcrypto";

create table if not exists public.salespeople (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  active boolean not null default true,
  role text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.lead_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  external_id text unique,
  created_at timestamptz not null default timezone('utc', now()),
  source_id uuid not null references public.lead_sources(id) on update cascade on delete restrict,
  salesperson_id uuid references public.salespeople(id) on update cascade on delete set null,
  campaign text,
  provider text,
  form_name text,
  appointment_generated boolean not null default false,
  sold boolean not null default false,
  sold_date timestamptz,
  appointment_date timestamptz,
  close_status text not null default 'open',
  raw_payload jsonb not null default '{}'::jsonb,
  created_at_imported timestamptz not null default timezone('utc', now()),
  constraint leads_close_status_check
    check (close_status in ('open', 'contacted', 'appointment_set', 'sold', 'lost', 'duplicate'))
);

create table if not exists public.source_spend (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.lead_sources(id) on update cascade on delete cascade,
  platform text not null,
  campaign text,
  spend numeric(12, 2) not null check (spend >= 0),
  period_start date not null,
  period_end date not null,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint source_spend_period_check check (period_end >= period_start)
);

create table if not exists public.leaderboard_snapshots (
  id uuid primary key default gen_random_uuid(),
  salesperson_id uuid not null references public.salespeople(id) on update cascade on delete cascade,
  snapshot_date date not null,
  leads_count integer not null default 0 check (leads_count >= 0),
  appointments_count integer not null default 0 check (appointments_count >= 0),
  sold_count integer not null default 0 check (sold_count >= 0),
  close_rate numeric(8, 4) not null default 0 check (close_rate >= 0),
  weighted_score numeric(12, 2) not null default 0,
  rank integer not null check (rank > 0),
  badges jsonb not null default '[]'::jsonb,
  streak_count integer not null default 0 check (streak_count >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  unique (salesperson_id, snapshot_date),
  unique (snapshot_date, rank)
);

create table if not exists public.import_logs (
  id uuid primary key default gen_random_uuid(),
  source_system text not null,
  status text not null,
  records_processed integer not null default 0,
  error_message text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint import_logs_status_check check (status in ('success', 'warning', 'failed', 'running'))
);

-- Core query-performance indexes for dashboard filters/charts.
create index if not exists idx_salespeople_active on public.salespeople(active);
create index if not exists idx_lead_sources_active on public.lead_sources(active);
create index if not exists idx_leads_created_at on public.leads(created_at desc);
create index if not exists idx_leads_source_created on public.leads(source_id, created_at desc);
create index if not exists idx_leads_salesperson_created on public.leads(salesperson_id, created_at desc);
create index if not exists idx_leads_campaign on public.leads(campaign);
create index if not exists idx_leads_provider on public.leads(provider);
create index if not exists idx_leads_sold_date on public.leads(sold_date desc) where sold = true;
create index if not exists idx_leads_appointment_date on public.leads(appointment_date desc) where appointment_generated = true;
create index if not exists idx_leads_raw_payload_gin on public.leads using gin(raw_payload);
create index if not exists idx_source_spend_source_period on public.source_spend(source_id, period_start, period_end);
create index if not exists idx_source_spend_platform_campaign on public.source_spend(platform, campaign);
create index if not exists idx_leaderboard_snapshot_date_rank on public.leaderboard_snapshots(snapshot_date desc, rank);
create index if not exists idx_leaderboard_salesperson_date on public.leaderboard_snapshots(salesperson_id, snapshot_date desc);
create index if not exists idx_import_logs_created on public.import_logs(created_at desc);
