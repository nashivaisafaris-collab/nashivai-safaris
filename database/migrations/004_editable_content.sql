-- Admin edits kept apart from the archive import, so refreshing the archive never overwrites them.
create table if not exists nashivai.package_edits (
  package_code text primary key references nashivai.packages(code) on delete cascade,
  content jsonb not null default '{}',
  revision integer not null default 1
);
create table if not exists nashivai.site_settings (
  id text primary key,
  content jsonb not null,
  revision integer not null default 1
);
alter table nashivai.package_edits enable row level security;
alter table nashivai.site_settings enable row level security;
