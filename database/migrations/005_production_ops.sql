-- Production operations upgrade:
-- 1) Publish active catalogue packages and default new packages to published.
-- 2) Add enquiry workflow status, read notifications, specialist notes, and reference codes.
-- 3) Add read tracking to newsletter signups.
-- 4) Create live PostgreSQL guest reviews table.

update nashivai.packages set status = 'published' where status = 'draft';
alter table nashivai.packages alter column status set default 'published';

alter table nashivai.enquiries add column if not exists ref_code text;
alter table nashivai.enquiries add column if not exists status text not null default 'new';
alter table nashivai.enquiries add column if not exists is_read boolean not null default false;
alter table nashivai.enquiries add column if not exists admin_notes text not null default '';
alter table nashivai.enquiries add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'enquiries_status_check'
  ) then
    alter table nashivai.enquiries
      add constraint enquiries_status_check
      check (status in ('new', 'in_progress', 'replied', 'archived'));
  end if;
end $$;

update nashivai.enquiries
set ref_code = 'NSH-' || upper(substr(replace(id::text, '-', ''), 1, 6))
where ref_code is null;

alter table nashivai.newsletter add column if not exists is_read boolean not null default false;

create table if not exists nashivai.reviews (
  id uuid primary key default gen_random_uuid(),
  guest_name text not null check (length(guest_name) between 2 and 100),
  country text not null default '' check (length(country) <= 80),
  rating smallint not null default 5 check (rating between 1 and 5),
  trip_title text not null default '' check (length(trip_title) <= 140),
  travel_date text not null default '' check (length(travel_date) <= 40),
  quote text not null check (length(quote) between 10 and 1500),
  source text not null default 'Direct' check (length(source) <= 60),
  published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table nashivai.reviews enable row level security;
