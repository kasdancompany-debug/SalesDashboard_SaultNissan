-- iLead Command Center: staging, mappings, import batches
-- Supports: manual entry, file import, future API sync (same pipeline end state).

-- ---------------------------------------------------------------------------
-- Import batches track each upload/sync attempt and column mapping config.
-- ---------------------------------------------------------------------------
create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  filename text,
  source_channel text not null default 'csv_upload',
  column_mapping jsonb not null default '{}'::jsonb,
  status text not null default 'uploaded',
  row_count integer not null default 0,
  error_summary text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint import_batches_source_channel_check
    check (source_channel in ('csv_upload', 'excel_upload', 'manual', 'api_sync', 'activix')),
  constraint import_batches_status_check
    check (
      status in (
        'uploaded',
        'preview',
        'mapping',
        'validated',
        'staged',
        'promoted',
        'failed'
      )
    )
);

create index if not exists idx_import_batches_created on public.import_batches(created_at desc);
create index if not exists idx_import_batches_status on public.import_batches(status);

-- ---------------------------------------------------------------------------
-- Source mapping: raw vendor/iLead strings -> master lead_sources
-- ---------------------------------------------------------------------------
create table if not exists public.source_mappings (
  id uuid primary key default gen_random_uuid(),
  raw_name text not null,
  normalized_source_id uuid not null references public.lead_sources(id) on update cascade on delete cascade,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_source_mappings_raw_norm
  on public.source_mappings (lower(trim(raw_name)));

create index if not exists idx_source_mappings_source on public.source_mappings(normalized_source_id);

-- ---------------------------------------------------------------------------
-- Salesperson mapping: raw roster strings -> master salespeople
-- ---------------------------------------------------------------------------
create table if not exists public.salesperson_mappings (
  id uuid primary key default gen_random_uuid(),
  raw_name text not null,
  salesperson_id uuid not null references public.salespeople(id) on update cascade on delete cascade,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists idx_salesperson_mappings_raw_norm
  on public.salesperson_mappings (lower(trim(raw_name)));

create index if not exists idx_salesperson_mappings_sp on public.salesperson_mappings(salesperson_id);

-- ---------------------------------------------------------------------------
-- Staging: raw + mapped pre-promotion rows (normalized to leads afterward)
-- ---------------------------------------------------------------------------
create table if not exists public.leads_staging (
  id uuid primary key default gen_random_uuid(),
  import_batch_id uuid not null references public.import_batches(id) on update cascade on delete cascade,
  row_number integer not null,
  raw_row jsonb not null default '{}'::jsonb,
  mapped_fields jsonb not null default '{}'::jsonb,
  raw_source_text text,
  raw_salesperson_text text,
  resolved_source_id uuid references public.lead_sources(id) on update cascade on delete set null,
  resolved_salesperson_id uuid references public.salespeople(id) on update cascade on delete set null,
  validation_status text not null default 'pending',
  validation_errors jsonb not null default '[]'::jsonb,
  promoted_at timestamptz,
  promoted_lead_id uuid references public.leads(id) on update cascade on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint leads_staging_validation_status_check
    check (validation_status in ('pending', 'valid', 'invalid', 'promoted', 'skipped')),
  unique (import_batch_id, row_number)
);

create index if not exists idx_leads_staging_batch on public.leads_staging(import_batch_id);
create index if not exists idx_leads_staging_validation on public.leads_staging(validation_status);

-- ---------------------------------------------------------------------------
-- Reporting: document existing public.leads as canonical cleaned table
-- (No DDL rename; app + docs treat `leads` as cleaned reporting.)
-- Optional: lineage back to staging
-- ---------------------------------------------------------------------------
alter table public.leads
  add column if not exists import_batch_id uuid references public.import_batches(id) on update cascade on delete set null;

alter table public.leads
  add column if not exists staging_row_id uuid references public.leads_staging(id) on update cascade on delete set null;

create index if not exists idx_leads_import_batch on public.leads(import_batch_id);

-- ---------------------------------------------------------------------------
-- Spend: track how row was created (manual vs API vs import)
-- ---------------------------------------------------------------------------
alter table public.source_spend
  add column if not exists entry_source text not null default 'manual';

alter table public.source_spend
  drop constraint if exists source_spend_entry_source_check;

alter table public.source_spend
  add constraint source_spend_entry_source_check
    check (entry_source in ('manual', 'api', 'import'));

-- ---------------------------------------------------------------------------
-- Touch updated_at on mapping tables (simple trigger)
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_source_mappings_updated on public.source_mappings;
create trigger trg_source_mappings_updated
  before update on public.source_mappings
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_salesperson_mappings_updated on public.salesperson_mappings;
create trigger trg_salesperson_mappings_updated
  before update on public.salesperson_mappings
  for each row execute function public.touch_updated_at();

drop trigger if exists trg_import_batches_updated on public.import_batches;
create trigger trg_import_batches_updated
  before update on public.import_batches
  for each row execute function public.touch_updated_at();
