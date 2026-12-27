import type {
  Article,
  Destination,
  Enquiry,
  FaqItem,
  HeroSlide,
  HubItem,
  MediaAssetItem,
  NewsletterSignup,
  PicRef,
  Review,
  Trip,
} from './types'

export const SCHEMA_SQL = `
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

CREATE TABLE IF NOT EXISTS translations (
  lang TEXT NOT NULL,
  source_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (lang, source_text)
);
CREATE INDEX IF NOT EXISTS idx_translations_lang ON translations (lang);

CREATE TABLE IF NOT EXISTS relief_map_cache (
  cache_key TEXT PRIMARY KEY,
  image_webp BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mail_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  message_id_header TEXT NULL UNIQUE,
  in_reply_to TEXT NULL,
  references_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  folder TEXT NOT NULL DEFAULT 'inbox' CHECK (folder IN ('inbox', 'sent', 'drafts', 'archive', 'trash')),
  direction TEXT NOT NULL DEFAULT 'inbound' CHECK (direction IN ('inbound', 'outbound')),
  source TEXT NOT NULL DEFAULT 'resend_inbound' CHECK (source IN ('resend_inbound', 'resend_outbound', 'imap', 'draft', 'system')),
  from_name TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  to_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  cc_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  bcc_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  reply_to TEXT NULL,
  subject TEXT NOT NULL DEFAULT '(No subject)',
  snippet TEXT NOT NULL DEFAULT '',
  body_text TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT '',
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_starred BOOLEAN NOT NULL DEFAULT FALSE,
  enquiry_ref TEXT NULL,
  imap_uid INTEGER NULL,
  imap_folder TEXT NULL,
  resend_id TEXT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mail_messages_folder_date ON mail_messages (folder, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_mail_messages_thread ON mail_messages (thread_id, received_at ASC);
CREATE INDEX IF NOT EXISTS idx_mail_messages_unread ON mail_messages (is_read, folder);
CREATE UNIQUE INDEX IF NOT EXISTS idx_mail_messages_imap_uid
  ON mail_messages (imap_folder, imap_uid)
  WHERE imap_uid IS NOT NULL;

CREATE TABLE IF NOT EXISTS mail_attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES mail_messages(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  content BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mail_attachments_message ON mail_attachments (message_id);
`

type Row = Record<string, unknown>

function asPic(value: unknown, fallback: PicRef = 72): PicRef {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) return value
  return fallback
}

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string' && value) return new Date(value).toISOString()
  return new Date().toISOString()
}

export function rowToTrip(row: Row): Trip {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    type: String(row.type ?? 'Private Safari'),
    days: Number(row.days ?? 5),
    pic: asPic(row.pic, 72),
    intro: String(row.intro ?? ''),
    route: Array.isArray(row.route) ? (row.route as Trip['route']) : [],
    includes: Array.isArray(row.includes) ? (row.includes as string[]) : [],
    excludes: Array.isArray(row.excludes) ? (row.excludes as string[]) : [],
    lodging: Array.isArray(row.lodging) ? (row.lodging as Trip['lodging']) : [],
    dayMeta: Array.isArray(row.day_meta) ? (row.day_meta as Trip['dayMeta']) : [],
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    bestTime: String(row.best_time ?? ''),
    fromPrice: row.from_price === null || row.from_price === undefined ? null : Number(row.from_price),
    rateIntro: String(row.rate_intro ?? ''),
    rates: (row.rates as Trip['rates']) ?? null,
    stayTable: (row.stay_table as Trip['stayTable']) ?? null,
    tipping:
      Array.isArray(row.tipping) || typeof row.tipping === 'string'
        ? (row.tipping as Trip['tipping'])
        : '',
    notes: Array.isArray(row.notes) ? (row.notes as string[]) : [],
    logistics: Array.isArray(row.logistics) ? (row.logistics as Trip['logistics']) : [],
    stops: Array.isArray(row.stops) ? (row.stops as string[]) : [],
    style: String(row.style ?? 'Mid-Range Lodge'),
    country: String(row.country ?? 'tanzania'),
    status: (row.status as Trip['status']) || 'published',
    ...(row.route_map ? { routeMap: row.route_map as Trip['routeMap'] } : {}),
  }
}

export function rowToDestination(row: Row): Destination {
  return {
    id: String(row.id),
    country: String(row.country ?? ''),
    name: String(row.name ?? ''),
    pic: asPic(row.pic, 72),
    region: String(row.region ?? ''),
    summary: String(row.summary ?? ''),
    notes: String(row.notes ?? ''),
    ...(row.flag ? { flag: String(row.flag) } : {}),
    ...(row.area ? { area: String(row.area) } : {}),
    ...(row.highlight ? { highlight: String(row.highlight) } : {}),
    linkedTrips: Array.isArray(row.linked_trips) ? (row.linked_trips as string[]) : [],
    ...(Array.isArray(row.months) && row.months.length > 0
      ? { months: row.months as Destination['months'] }
      : {}),
    ...(typeof row.lat === 'number' ? { lat: row.lat } : {}),
    ...(typeof row.lng === 'number' ? { lng: row.lng } : {}),
  }
}

export function rowToHubItem(row: Row): HubItem {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    pic: asPic(row.pic, 72),
    region: String(row.region ?? ''),
    summary: String(row.summary ?? ''),
    notes: String(row.notes ?? ''),
    linkedTrips: Array.isArray(row.linked_trips) ? (row.linked_trips as string[]) : [],
  }
}

export function rowToArticle(row: Row): Article {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    pic: asPic(row.pic, 130),
    category: String(row.category ?? 'Field Notes'),
    readMinutes: Number(row.read_minutes ?? 3),
  }
}

export function rowToFaq(row: Row): FaqItem {
  return {
    id: row.id !== undefined ? String(row.id) : undefined,
    q: String(row.q ?? ''),
    a: String(row.a ?? ''),
  }
}

export function rowToHeroSlide(row: Row): HeroSlide {
  return {
    id: String(row.id),
    label: String(row.label ?? ''),
    pic: asPic(row.pic, 72),
    kicker: String(row.kicker ?? ''),
    headline: String(row.headline ?? ''),
    description: String(row.description ?? ''),
    video: String(row.video ?? ''),
    videoMobile: String(row.video_mobile ?? ''),
    ...(row.poster ? { poster: String(row.poster) } : {}),
    coords: String(row.coords ?? ''),
    location: String(row.location ?? ''),
    enabled: row.enabled !== false,
  }
}

export function rowToReview(row: Row): Review {
  return {
    id: String(row.id),
    guestName: String(row.guest_name ?? ''),
    country: String(row.country ?? ''),
    rating: Number(row.rating ?? 5),
    tripTitle: String(row.trip_title ?? ''),
    travelDate: String(row.travel_date ?? ''),
    quote: String(row.quote ?? ''),
    source: String(row.source ?? 'Direct'),
    published: Boolean(row.published),
    createdAt: asIso(row.created_at),
  }
}

export function rowToEnquiry(row: Row): Enquiry {
  return {
    id: String(row.id),
    refCode: String(row.ref_code ?? ''),
    submittedAt: asIso(row.submitted_at),
    kind: row.kind === 'contact' ? 'contact' : 'planner',
    packageCode: row.package_code ? String(row.package_code) : null,
    name: String(row.name ?? ''),
    reply: String(row.reply ?? ''),
    message: String(row.message ?? ''),
    preferences:
      row.preferences && typeof row.preferences === 'object'
        ? (row.preferences as Enquiry['preferences'])
        : {},
    status: (row.status as Enquiry['status']) || 'new',
    isRead: Boolean(row.is_read),
    adminNotes: String(row.admin_notes ?? ''),
    updatedAt: asIso(row.updated_at),
  }
}

export function rowToNewsletter(row: Row): NewsletterSignup {
  return {
    email: String(row.email ?? ''),
    name: String(row.name ?? ''),
    requestedAt: asIso(row.requested_at),
    isRead: Boolean(row.is_read),
  }
}

export function rowToMediaAsset(row: Row): MediaAssetItem {
  return {
    id: String(row.id),
    kind: row.kind === 'image' ? 'image' : 'video',
    label: String(row.label ?? ''),
    url: String(row.url ?? ''),
    ...(row.mobile_url ? { mobileUrl: String(row.mobile_url) } : {}),
    ...(row.poster ? { poster: String(row.poster) } : {}),
    ...(row.filename ? { filename: String(row.filename) } : {}),
    ...(typeof row.size_bytes === 'number' ? { sizeBytes: row.size_bytes } : {}),
    source: (row.source as MediaAssetItem['source']) || 'external',
    createdAt: asIso(row.created_at),
  }
}
