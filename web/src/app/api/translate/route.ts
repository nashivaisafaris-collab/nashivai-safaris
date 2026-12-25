import { NextResponse } from 'next/server'
import { getPgPool, isPostgresConfigured } from '@/lib/db'

const ALLOWED_LANGS: Record<string, { name: string; gtx: string; deepl: string }> = {
  fr: { name: 'French', gtx: 'fr', deepl: 'FR' },
  de: { name: 'German', gtx: 'de', deepl: 'DE' },
  es: { name: 'Spanish', gtx: 'es', deepl: 'ES' },
  it: { name: 'Italian', gtx: 'it', deepl: 'IT' },
  zh: { name: 'Simplified Chinese', gtx: 'zh-CN', deepl: 'ZH-HANS' },
  ru: { name: 'Russian', gtx: 'ru', deepl: 'RU' },
  ar: { name: 'Arabic', gtx: 'ar', deepl: 'AR' },
  ko: { name: 'Korean', gtx: 'ko', deepl: 'KO' },
  ja: { name: 'Japanese', gtx: 'ja', deepl: 'JA' },
}

const MAX_BATCH = 35
const MAX_TEXT_LEN = 1200

declare global {
  var __nashivaiDynTransCache: Map<string, string> | undefined
  var __nashivaiTransTableReady: boolean | undefined
}

function getMemCache(): Map<string, string> {
  if (!globalThis.__nashivaiDynTransCache) {
    globalThis.__nashivaiDynTransCache = new Map()
  }
  return globalThis.__nashivaiDynTransCache
}

function sanitizeOutput(raw: string): string {
  return raw
    .replace(/\u2014/g, ', ')
    .replace(/\b(Aruba|Arhua|Arushou|Arushi)\b/gi, 'Arusha')
    .trim()
}

async function ensureTranslationsTable(): Promise<boolean> {
  if (!isPostgresConfigured()) return false
  if (globalThis.__nashivaiTransTableReady) return true
  try {
    const pool = getPgPool()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS translations (
        lang TEXT NOT NULL,
        source_text TEXT NOT NULL,
        translated_text TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (lang, source_text)
      );
    `)
    globalThis.__nashivaiTransTableReady = true
    return true
  } catch {
    return false
  }
}

async function translateViaGemini(
  lang: string,
  langName: string,
  texts: string[],
): Promise<Record<string, string> | null> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim()
  if (!apiKey) return null
  try {
    const payload = texts.map((t, i) => ({ i, en: t }))
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text:
                    `Translate these English luxury African safari website texts into ${langName} (${lang}). ` +
                    `Keep brand name "Nashivai", place name "Arusha", currency symbols, and numbers intact. Never use em dashes. ` +
                    `Return ONLY a JSON array of {"i": number, "t": string} matching every input index.\n` +
                    JSON.stringify(payload),
                },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      },
    )
    if (!res.ok) return null
    const data = await res.json()
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
    if (typeof rawText !== 'string') return null
    const parsed = JSON.parse(rawText)
    if (!Array.isArray(parsed)) return null
    const out: Record<string, string> = {}
    for (const row of parsed) {
      if (typeof row?.i === 'number' && typeof row?.t === 'string' && texts[row.i]) {
        const cleaned = sanitizeOutput(row.t)
        if (cleaned) out[texts[row.i]] = cleaned
      }
    }
    return Object.keys(out).length > 0 ? out : null
  } catch {
    return null
  }
}

async function translateViaDeepL(
  deeplCode: string,
  texts: string[],
): Promise<Record<string, string> | null> {
  const apiKey = (process.env.DEEPL_API_KEY || '').trim()
  if (!apiKey) return null
  try {
    const endpoint = apiKey.endsWith(':fx')
      ? 'https://api-free.deepl.com/v2/translate'
      : 'https://api.deepl.com/v2/translate'
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${apiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(9000),
      body: JSON.stringify({
        text: texts,
        source_lang: 'EN',
        target_lang: deeplCode,
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const list = data?.translations
    if (!Array.isArray(list)) return null
    const out: Record<string, string> = {}
    for (let i = 0; i < texts.length; i++) {
      const val = list[i]?.text
      if (typeof val === 'string' && val.trim()) {
        out[texts[i]] = sanitizeOutput(val)
      }
    }
    return Object.keys(out).length > 0 ? out : null
  } catch {
    return null
  }
}

async function translateOneGtx(gtxCode: string, text: string): Promise<string | null> {
  try {
    const url =
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(gtxCode)}&dt=t&q=${encodeURIComponent(text)}`
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return null
    const data = await res.json()
    if (!Array.isArray(data?.[0])) return null
    const joined = data[0]
      .map((seg: unknown) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
      .join('')
      .trim()
    return joined ? sanitizeOutput(joined) : null
  } catch {
    return null
  }
}

async function translateViaGtx(gtxCode: string, texts: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  const CONCURRENCY = 5
  for (let i = 0; i < texts.length; i += CONCURRENCY) {
    const slice = texts.slice(i, i + CONCURRENCY)
    const results = await Promise.all(slice.map((t) => translateOneGtx(gtxCode, t)))
    slice.forEach((src, idx) => {
      const val = results[idx]
      if (val) out[src] = val
    })
  }
  return out
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const lang = typeof body?.lang === 'string' ? body.lang.trim().toLowerCase() : ''
    const langMeta = ALLOWED_LANGS[lang]
    if (!langMeta) {
      return NextResponse.json({ error: 'Unsupported language' }, { status: 400 })
    }

    const rawTexts = Array.isArray(body?.texts) ? body.texts : []
    const unique: string[] = []
    const seen = new Set<string>()
    for (const item of rawTexts) {
      if (typeof item !== 'string') continue
      const clean = item.trim().replace(/\s+/g, ' ')
      if (clean.length < 2 || clean.length > MAX_TEXT_LEN || !/[a-zA-Z]/.test(clean)) continue
      if (seen.has(clean)) continue
      seen.add(clean)
      unique.push(clean)
      if (unique.length >= MAX_BATCH) break
    }

    if (unique.length === 0) {
      return NextResponse.json({ translations: {} })
    }

    const mem = getMemCache()
    const found: Record<string, string> = {}
    let missing: string[] = []

    for (const src of unique) {
      const cached = mem.get(`${lang}:${src}`)
      if (cached) found[src] = cached
      else missing.push(src)
    }

    const dbReady = await ensureTranslationsTable()
    if (dbReady && missing.length > 0) {
      try {
        const pool = getPgPool()
        const { rows } = await pool.query<{ source_text: string; translated_text: string }>(
          'SELECT source_text, translated_text FROM translations WHERE lang = $1 AND source_text = ANY($2::text[])',
          [lang, missing],
        )
        for (const r of rows) {
          found[r.source_text] = r.translated_text
          mem.set(`${lang}:${r.source_text}`, r.translated_text)
        }
        missing = missing.filter((s) => !(s in found))
      } catch {
        // Proceed gracefully if DB read fails
      }
    }

    if (missing.length > 0) {
      const generated =
        (await translateViaGemini(lang, langMeta.name, missing)) ||
        (await translateViaDeepL(langMeta.deepl, missing)) ||
        (await translateViaGtx(langMeta.gtx, missing))

      const entries = Object.entries(generated)
      if (entries.length > 0) {
        for (const [src, dst] of entries) {
          found[src] = dst
          mem.set(`${lang}:${src}`, dst)
        }

        if (dbReady) {
          try {
            const pool = getPgPool()
            const srcArr = entries.map(([s]) => s)
            const dstArr = entries.map(([, d]) => d)
            await pool.query(
              `INSERT INTO translations (lang, source_text, translated_text)
               SELECT $1, s, d FROM UNNEST($2::text[], $3::text[]) AS t(s, d)
               ON CONFLICT (lang, source_text) DO UPDATE SET translated_text = EXCLUDED.translated_text`,
              [lang, srcArr, dstArr],
            )
          } catch {
            // Non-blocking cache write
          }
        }
      }
    }

    return NextResponse.json({ translations: found })
  } catch {
    return NextResponse.json({ translations: {} }, { status: 200 })
  }
}
