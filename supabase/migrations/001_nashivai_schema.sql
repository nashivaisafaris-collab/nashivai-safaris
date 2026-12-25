-- Nashivai Safaris — Canonical PostgreSQL Schema (Local Docker Postgres & Supabase Production)
-- Run directly in Supabase SQL Editor when migrating to Supabase production, or let the
-- application auto-apply this schema on first boot against local PostgreSQL.

CREATE TABLE IF NOT EXISTS trips (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Private Safari',
  days INTEGER NOT NULL DEFAULT 5,
  pic JSONB NOT NULL DEFAULT '72'::jsonb,
  intro TEXT NOT NULL DEFAULT '',
  route JSONB NOT NULL DEFAULT '[]'::jsonb,
  includes JSONB NOT NULL DEFAULT '[]'::jsonb,
  excludes JSONB NOT NULL DEFAULT '[]'::jsonb,
  lodging JSONB NOT NULL DEFAULT '[]'::jsonb,
  day_meta JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  best_time TEXT NOT NULL DEFAULT 'June to October',
  from_price INTEGER NULL,
  rate_intro TEXT NOT NULL DEFAULT '',
  rates JSONB NULL,
  stay_table JSONB NULL,
  tipping JSONB NOT NULL DEFAULT '""'::jsonb,
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  logistics JSONB NOT NULL DEFAULT '[]'::jsonb,
  stops JSONB NOT NULL DEFAULT '[]'::jsonb,
  style TEXT NOT NULL DEFAULT 'Mid-Range Lodge',
  country TEXT NOT NULL DEFAULT 'tanzania',
  status TEXT NOT NULL DEFAULT 'published',
  route_map JSONB NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_trips_country_status ON trips (country, status);
CREATE INDEX IF NOT EXISTS idx_trips_sort ON trips (sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS destinations (
  id TEXT PRIMARY KEY,
  country TEXT NOT NULL,
  name TEXT NOT NULL,
  pic JSONB NOT NULL DEFAULT '72'::jsonb,
  region TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  flag TEXT NULL,
  area TEXT NULL,
  highlight TEXT NULL,
  linked_trips JSONB NOT NULL DEFAULT '[]'::jsonb,
  months JSONB NULL,
  lat DOUBLE PRECISION NULL,
  lng DOUBLE PRECISION NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_destinations_country ON destinations (country);
CREATE INDEX IF NOT EXISTS idx_destinations_sort ON destinations (sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS hub_items (
  kind TEXT NOT NULL CHECK (kind IN ('experiences', 'stays')),
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  pic JSONB NOT NULL DEFAULT '72'::jsonb,
  region TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  linked_trips JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (kind, id)
);

CREATE INDEX IF NOT EXISTS idx_hub_items_sort ON hub_items (kind, sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  pic JSONB NOT NULL DEFAULT '130'::jsonb,
  category TEXT NOT NULL DEFAULT 'Field Notes',
  read_minutes INTEGER NOT NULL DEFAULT 3,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_articles_sort ON articles (sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS faqs (
  id SERIAL PRIMARY KEY,
  q TEXT NOT NULL,
  a TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_faqs_sort ON faqs (sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS hero_slides (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  pic JSONB NOT NULL DEFAULT '72'::jsonb,
  kicker TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  video TEXT NOT NULL DEFAULT '',
  video_mobile TEXT NOT NULL DEFAULT '',
  poster TEXT NULL,
  coords TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hero_slides_sort ON hero_slides (sort_order ASC, id ASC);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  guest_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5,
  trip_title TEXT NOT NULL DEFAULT '',
  travel_date TEXT NOT NULL DEFAULT '',
  quote TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'Direct',
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_created ON reviews (created_at DESC);

CREATE TABLE IF NOT EXISTS enquiries (
  id TEXT PRIMARY KEY,
  ref_code TEXT NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  kind TEXT NOT NULL CHECK (kind IN ('planner', 'contact')),
  package_code TEXT NULL,
  name TEXT NOT NULL,
  reply TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'replied', 'archived')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  admin_notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_submitted ON enquiries (submitted_at DESC);

CREATE TABLE IF NOT EXISTS newsletter_signups (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_read BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_newsletter_requested ON newsletter_signups (requested_at DESC);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('video', 'image')),
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  mobile_url TEXT NULL,
  poster TEXT NULL,
  filename TEXT NULL,
  size_bytes INTEGER NULL,
  source TEXT NOT NULL CHECK (source IN ('builtin', 'upload', 'external')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_created ON media_assets (created_at DESC);
