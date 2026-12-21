create table if not exists nashivai.guides (
  id text primary key,
  content jsonb not null,
  revision integer not null default 1
);
create table if not exists nashivai.journey_notes (
  package_code text references nashivai.packages(code),
  position integer not null check (position > 0),
  content jsonb not null,
  primary key (package_code, position)
);
