-- Persistent server-side caches for dynamic translations and AWS Terrarium relief maps.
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
