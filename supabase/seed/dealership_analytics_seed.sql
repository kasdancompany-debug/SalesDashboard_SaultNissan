-- iLead Command Center seed data
-- Safe to rerun: uses upsert-style conflict handling where practical.

insert into public.salespeople (id, name, active, role, created_at)
values
  ('8f2f9ab4-99f6-4e72-9c4e-aab5f89b0a11', 'Jordan Price', true, 'Sales Consultant', now() - interval '180 days'),
  ('6cd6f5ea-81a5-44cb-97ad-a2cd7fa8d322', 'Riley Gomez', true, 'Sales Consultant', now() - interval '160 days'),
  ('17f70973-60ca-4d8a-8a42-2c88f1b381f4', 'Avery Chen', true, 'Internet Sales Manager', now() - interval '210 days'),
  ('4216ef25-4f88-4741-bf81-456809f03d70', 'Taylor Moore', true, 'Sales Consultant', now() - interval '120 days'),
  ('d5c32256-4592-4907-b8b7-ce6bc5def74b', 'Morgan Ellis', false, 'Sales Consultant', now() - interval '365 days')
on conflict (id) do update
set
  name = excluded.name,
  active = excluded.active,
  role = excluded.role;

insert into public.lead_sources (id, name, category, active, created_at)
values
  ('9fd05c11-6e23-4d4e-a3db-023f13cbb3a1', 'Google Ads', 'Paid Search', true, now() - interval '300 days'),
  ('3a968da8-c45f-4332-b04c-c9f4e2fc56aa', 'Meta', 'Paid Social', true, now() - interval '300 days'),
  ('d9180e53-c150-4b5e-a2d2-c2f087fb5adc', 'CarGurus', 'Marketplace', true, now() - interval '240 days'),
  ('31bca95f-3398-405c-b704-73456e1b32d2', 'Organic', 'Website', true, now() - interval '420 days'),
  ('f2c102f6-9e68-4f12-bb80-89fc1c7611c5', '3rd Party - Generic', 'Vendor', true, now() - interval '120 days')
on conflict (id) do update
set
  name = excluded.name,
  category = excluded.category,
  active = excluded.active;

insert into public.source_spend (
  id, source_id, platform, campaign, spend, period_start, period_end, notes
)
values
  ('9d1f3b6f-77f0-487e-9f40-d39b3fce5d3d', '9fd05c11-6e23-4d4e-a3db-023f13cbb3a1', 'Desktop', 'SUV Push Q1', 24850.00, date '2026-01-01', date '2026-03-31', 'Primary paid search campaign'),
  ('b4e4b5c4-4f79-4205-bbc1-0dfb18ef0d8a', '3a968da8-c45f-4332-b04c-c9f4e2fc56aa', 'Mobile', 'New Arrivals Meta', 18420.00, date '2026-01-01', date '2026-03-31', 'Meta lead forms'),
  ('6ecf863f-18d8-454a-8205-2bf9413f0442', 'd9180e53-c150-4b5e-a2d2-c2f087fb5adc', 'Desktop', 'Mid-Market Inventory', 12610.00, date '2026-01-01', date '2026-03-31', 'Marketplace placements'),
  ('c3f8d9ac-7e63-4b8e-8f3f-dca96011f49f', '31bca95f-3398-405c-b704-73456e1b32d2', 'Desktop', 'SEO Branded', 3200.00, date '2026-01-01', date '2026-03-31', 'Agency retainer allocation'),
  ('8b82cb16-d766-4e38-8b79-03e550d6f1dc', 'f2c102f6-9e68-4f12-bb80-89fc1c7611c5', 'Phone', 'Generic Vendor Feed', 15240.00, date '2026-01-01', date '2026-03-31', 'High volume, low intent')
on conflict (id) do nothing;

insert into public.leads (
  id, external_id, created_at, source_id, salesperson_id, campaign, provider, form_name,
  appointment_generated, sold, sold_date, appointment_date, close_status, raw_payload, created_at_imported
)
values
  (
    '3fe7c588-a04a-4a26-8d50-fd0c51d44e50', 'ILEAD-10001', now() - interval '14 days',
    '9fd05c11-6e23-4d4e-a3db-023f13cbb3a1', '8f2f9ab4-99f6-4e72-9c4e-aab5f89b0a11',
    'SUV Push Q1', 'Google', 'Trade-In Form', true, true, now() - interval '5 days', now() - interval '10 days',
    'sold', '{"device":"mobile","zip":"76116","utm_medium":"cpc"}'::jsonb, now() - interval '14 days'
  ),
  (
    '1a1798b0-22df-464d-9358-31f93b4ca9c2', 'ILEAD-10002', now() - interval '11 days',
    '3a968da8-c45f-4332-b04c-c9f4e2fc56aa', '6cd6f5ea-81a5-44cb-97ad-a2cd7fa8d322',
    'New Arrivals Meta', 'Meta', 'Instant Form', true, false, null, now() - interval '8 days',
    'appointment_set', '{"device":"mobile","interest":"sedan","utm_campaign":"na_meta"}'::jsonb, now() - interval '11 days'
  ),
  (
    'b7f5f537-fc8d-4ce7-a670-157ea89ca5d3', 'ILEAD-10003', now() - interval '9 days',
    'd9180e53-c150-4b5e-a2d2-c2f087fb5adc', '17f70973-60ca-4d8a-8a42-2c88f1b381f4',
    'Mid-Market Inventory', 'CarGurus', 'Vehicle Detail Lead', false, false, null, null,
    'contacted', '{"device":"desktop","vehicle":"truck"}'::jsonb, now() - interval '9 days'
  ),
  (
    'af2b4d56-c89f-49e8-b627-d8eb857e6533', 'ILEAD-10004', now() - interval '7 days',
    '31bca95f-3398-405c-b704-73456e1b32d2', '4216ef25-4f88-4741-bf81-456809f03d70',
    'SEO Branded', 'Website', 'Contact Us', true, true, now() - interval '2 days', now() - interval '4 days',
    'sold', '{"device":"desktop","landing":"/finance"}'::jsonb, now() - interval '7 days'
  ),
  (
    '9f64f1d7-f1dc-4541-af08-85bd8035f4e1', 'ILEAD-10005', now() - interval '6 days',
    'f2c102f6-9e68-4f12-bb80-89fc1c7611c5', '6cd6f5ea-81a5-44cb-97ad-a2cd7fa8d322',
    'Generic Vendor Feed', 'VendorX', 'Lead Feed', false, false, null, null,
    'lost', '{"reason":"no_response","vendor_score":22}'::jsonb, now() - interval '6 days'
  ),
  (
    '17fb6e25-9ac0-4f7d-9dc7-fe1c27844a7f', 'ILEAD-10006', now() - interval '3 days',
    '9fd05c11-6e23-4d4e-a3db-023f13cbb3a1', '8f2f9ab4-99f6-4e72-9c4e-aab5f89b0a11',
    'SUV Push Q1', 'Google', 'Payment Calculator', true, false, null, now() - interval '2 days',
    'appointment_set', '{"device":"mobile","credit_tier":"A"}'::jsonb, now() - interval '3 days'
  ),
  (
    '75663a8c-133e-43f2-b9e3-984f2bafc72d', 'ILEAD-10007', now() - interval '2 days',
    '3a968da8-c45f-4332-b04c-c9f4e2fc56aa', '17f70973-60ca-4d8a-8a42-2c88f1b381f4',
    'New Arrivals Meta', 'Meta', 'Instant Form', true, true, now() - interval '1 day', now() - interval '1 day',
    'sold', '{"device":"mobile","trade_in":true}'::jsonb, now() - interval '2 days'
  ),
  (
    '4b560326-8d40-4f49-8db0-a8e2d16f202f', 'ILEAD-10008', now() - interval '1 day',
    '31bca95f-3398-405c-b704-73456e1b32d2', '4216ef25-4f88-4741-bf81-456809f03d70',
    'SEO Branded', 'Website', 'Value My Trade', false, false, null, null,
    'open', '{"device":"desktop","session_depth":7}'::jsonb, now() - interval '1 day'
  )
on conflict (id) do nothing;

insert into public.leaderboard_snapshots (
  id, salesperson_id, snapshot_date, leads_count, appointments_count, sold_count,
  close_rate, weighted_score, rank, badges, streak_count
)
values
  (
    'e8b3ef84-bd4b-4534-8e5f-86d14580a6f2', '8f2f9ab4-99f6-4e72-9c4e-aab5f89b0a11',
    date '2026-03-30', 152, 114, 38, 0.3333, 94.50, 1,
    '["Top Closer","Hot Streak"]'::jsonb, 5
  ),
  (
    '19265fce-ed61-4fda-a03a-f1f42f0f8f6a', '6cd6f5ea-81a5-44cb-97ad-a2cd7fa8d322',
    date '2026-03-30', 147, 108, 33, 0.3050, 88.10, 2,
    '["Appointment Pro"]'::jsonb, 3
  ),
  (
    '34f300af-1687-4f7c-8b28-76f437f0186e', '17f70973-60ca-4d8a-8a42-2c88f1b381f4',
    date '2026-03-30', 131, 97, 29, 0.2990, 84.75, 3,
    '["Consistent Performer"]'::jsonb, 2
  ),
  (
    '0539f434-f9c4-4331-b370-197942abf8a0', '4216ef25-4f88-4741-bf81-456809f03d70',
    date '2026-03-30', 118, 92, 27, 0.2930, 81.40, 4,
    '["Rising Star"]'::jsonb, 4
  )
on conflict (salesperson_id, snapshot_date) do update
set
  leads_count = excluded.leads_count,
  appointments_count = excluded.appointments_count,
  sold_count = excluded.sold_count,
  close_rate = excluded.close_rate,
  weighted_score = excluded.weighted_score,
  rank = excluded.rank,
  badges = excluded.badges,
  streak_count = excluded.streak_count;

insert into public.import_logs (id, source_system, status, records_processed, error_message, created_at)
values
  ('b4b65e34-e1cc-44aa-bf7f-8e350eb6ffdb', 'iLeads CSV Import', 'success', 842, null, now() - interval '3 days'),
  ('7dff52fd-02d8-4c37-af1f-ecf5ce3558fd', 'Meta Leads API', 'warning', 214, '12 records missing phone number', now() - interval '2 days'),
  ('0eecf20c-0837-4adf-95f9-0baf59635a4d', 'Google Ads Connector', 'success', 491, null, now() - interval '1 day'),
  ('fcb3f332-a6f9-4f5c-9bc9-247c4e0f3ee5', 'VendorX Feed', 'failed', 0, 'Authentication token expired', now() - interval '6 hours')
on conflict (id) do nothing;
