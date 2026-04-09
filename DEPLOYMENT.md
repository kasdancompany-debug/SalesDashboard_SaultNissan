# iLead Command Center — Supabase + Vercel

This app is designed to run as a **Next.js** app on **Vercel** with **Supabase** as the system of record.

## Data model (high level)

| Area | Table | Purpose |
|------|--------|--------|
| Master | `salespeople` | Roster for assignments and leaderboard |
| Master | `lead_sources` | Canonical sources for reporting |
| Mapping | `source_mappings` | Raw source string → `lead_sources` |
| Mapping | `salesperson_mappings` | Raw name string → `salespeople` |
| Staging | `import_batches` | Each CSV/Excel/API import batch + column map |
| Staging | `leads_staging` | Row-level raw + mapped data, validation, promotion link |
| Reporting | `leads` | Cleaned, normalized leads (dashboards, KPIs) |
| Spend | `source_spend` | Manual / API / import spend (`entry_source`) |
| Logs | `import_logs` | Audit trail for imports and sync jobs |

**Input methods:**

1. **Manual** — Data Admin (salespeople, sources, spend).
2. **CSV/Excel** — Upload → preview → column map → `leads_staging` → promote to `leads`.
3. **API (e.g. Activix)** — Same end state: rows land in `leads` with `raw_payload` preserved (existing Activix routes extend this path).

## Supabase setup

1. Create a Supabase project.
2. Run SQL migrations in order from `supabase/migrations/` (or use Supabase CLI `db push` / dashboard SQL).
3. Copy **Project URL**, **anon key**, and **service role key** (server only).

**Security**

- The browser uses `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (if you wire client reads later).
- Server routes use `SUPABASE_SERVICE_ROLE_KEY` for admin CRUD and import — **do not expose** this key to the client.
- For production hardening, add RLS policies and restrict service role to backend-only (Vercel env).

## Vercel setup

1. Connect the Git repo to Vercel (root: `ilead-command-center`).
2. Framework preset: **Next.js**.
3. Add environment variables (Production + Preview):

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - Optional: `ACTIVIX_API_BASE_URL`, `ACTIVIX_API_BEARER_TOKEN`

4. Deploy.

**Large uploads:** Vercel serverless has request body limits. Very large Excel files may need direct-to-storage upload (e.g. Supabase Storage) + background worker in a later iteration.

## Local development

```bash
cd ilead-command-center
cp .env.example .env.local
# fill env vars npm.cmd run dev
```

Use `http://localhost:3000/data-admin` for the tabbed admin UI.

## API surface (import)

- `POST /api/data/import/preview` — multipart `file`
- `POST /api/data/import/stage` — multipart `file` + `columnMapping` (JSON string)
- `POST /api/data/import/promote` — JSON `{ "importBatchId" }`

Master data CRUD lives under `/api/data/*` (salespeople, lead-sources, mappings, source-spend, import-logs).
