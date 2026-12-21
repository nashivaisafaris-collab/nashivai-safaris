create schema if not exists nashivai;
revoke all on schema nashivai from public;

create table nashivai.packages (
  code text primary key,
  title text not null,
  category text not null,
  days smallint not null check (days > 0),
  status text not null default 'draft' check (status in ('draft','published','retired')),
  details jsonb not null
);
create table nashivai.itinerary (
  package_code text references nashivai.packages(code) on delete cascade,
  position smallint not null check (position > 0),
  title text not null,
  paragraphs jsonb not null check (jsonb_typeof(paragraphs)='array'),
  primary key (package_code,position)
);
create table nashivai.enquiries (
  id uuid primary key default gen_random_uuid(),
  submitted_at timestamptz not null default now(),
  kind text not null check (kind in ('contact','planner')),
  package_code text references nashivai.packages(code),
  name text not null check (length(name) between 1 and 120),
  reply text not null check (length(reply) between 3 and 200),
  message text not null check (length(message)<=3000),
  preferences jsonb not null default '{}'
);
create table nashivai.newsletter (
  email text primary key,
  name text not null,
  requested_at timestamptz not null default now()
);
alter table nashivai.packages enable row level security;
alter table nashivai.itinerary enable row level security;
alter table nashivai.enquiries enable row level security;
alter table nashivai.newsletter enable row level security;
