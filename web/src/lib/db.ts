import { Pool, type PoolClient } from 'pg'
import { SCHEMA_SQL } from './dbMappers'
import type { DatabaseStatus, HubItem, StudioPayload } from './types'

declare global {
  var __nashivaiPgPool: Pool | undefined
  var __nashivaiDbReadyPromise: Promise<void> | undefined
}

export function getDatabaseUrl(): string {
  return (process.env.DATABASE_URL || '').trim()
}

export function isPostgresConfigured(): boolean {
  const url = getDatabaseUrl()
  return /^postgres(ql)?:\/\//i.test(url)
}

export function detectDatabaseTarget(url = getDatabaseUrl()): DatabaseStatus['target'] {
  if (!url) return 'file'
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.toLowerCase()
    if (host.includes('supabase.co') || host.includes('supabase.com')) return 'supabase'
    if (host === 'localhost' || host === '127.0.0.1' || host === 'db' || host === 'postgres') {
      return 'local'
    }
    return 'remote'
  } catch {
    return 'remote'
  }
}

export function getDatabaseStatus(connected = true): DatabaseStatus {
  if (!isPostgresConfigured()) {
    return {
      engine: 'file',
      connected: true,
      target: 'file',
      label: 'Local JSON Store',
    }
  }
  const target = detectDatabaseTarget()
  const label =
    target === 'supabase'
      ? 'Supabase PostgreSQL'
      : target === 'local'
        ? 'Local PostgreSQL'
        : 'PostgreSQL'
  return {
    engine: 'postgres',
    connected,
    target,
    label,
  }
}

export function getPgPool(): Pool {
  if (!globalThis.__nashivaiPgPool) {
    const connectionString = getDatabaseUrl()
    const target = detectDatabaseTarget(connectionString)
    const wantsSsl =
      target === 'supabase' ||
      target === 'remote' ||
      /sslmode=(require|verify-ca|verify-full)/i.test(connectionString) ||
      process.env.PGSSLMODE === 'require'

    globalThis.__nashivaiPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ...(wantsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    })
  }
  return globalThis.__nashivaiPgPool
}

async function seedDatabase(client: PoolClient, initial: StudioPayload) {
  await client.query('BEGIN')
  try {
    // Advisory lock prevents race condition across parallel SSR workers on initial boot
    await client.query('SELECT pg_advisory_xact_lock(742918341)')

    const marker = await client.query(
      "SELECT 1 FROM site_settings WHERE key = 'db_bootstrapped' LIMIT 1",
    )
    if (marker.rowCount && marker.rowCount > 0) {
      await client.query('COMMIT')
      return
    }

    const existingTrips = await client.query('SELECT COUNT(*)::int AS count FROM trips')
    if (Number(existingTrips.rows[0]?.count ?? 0) === 0) {
      for (let i = 0; i < initial.allTrips.length; i++) {
        const t = initial.allTrips[i]
        await client.query(
          `INSERT INTO trips (
            id, title, type, days, pic, intro, route, includes, excludes,
            lodging, day_meta, highlights, best_time, from_price, rate_intro,
            rates, stay_table, tipping, notes, logistics, stops, style,
            country, status, route_map, sort_order
          ) VALUES (
            $1,$2,$3,$4,$5::jsonb,$6,$7::jsonb,$8::jsonb,$9::jsonb,
            $10::jsonb,$11::jsonb,$12::jsonb,$13,$14,$15,
            $16::jsonb,$17::jsonb,$18::jsonb,$19::jsonb,$20::jsonb,$21::jsonb,$22,
            $23,$24,$25::jsonb,$26
          ) ON CONFLICT (id) DO NOTHING`,
          [
            t.id,
            t.title ?? '',
            t.type ?? 'Private Safari',
            Number(t.days ?? 5),
            JSON.stringify(t.pic ?? 72),
            t.intro ?? '',
            JSON.stringify(t.route ?? []),
            JSON.stringify(t.includes ?? []),
            JSON.stringify(t.excludes ?? []),
            JSON.stringify(t.lodging ?? []),
            JSON.stringify(t.dayMeta ?? []),
            JSON.stringify(t.highlights ?? []),
            t.bestTime ?? '',
            typeof t.fromPrice === 'number' ? t.fromPrice : null,
            t.rateIntro ?? '',
            t.rates ? JSON.stringify(t.rates) : null,
            t.stayTable ? JSON.stringify(t.stayTable) : null,
            JSON.stringify(t.tipping ?? ''),
            JSON.stringify(t.notes ?? []),
            JSON.stringify(t.logistics ?? []),
            JSON.stringify(t.stops ?? []),
            t.style ?? 'Mid-Range Lodge',
            t.country ?? 'tanzania',
            t.status ?? 'published',
            t.routeMap ? JSON.stringify(t.routeMap) : null,
            i,
          ],
        )
      }
    }

    const existingDest = await client.query('SELECT COUNT(*)::int AS count FROM destinations')
    if (Number(existingDest.rows[0]?.count ?? 0) === 0) {
      const allDest = [...initial.countries, ...initial.parks]
      for (let i = 0; i < allDest.length; i++) {
        const d = allDest[i]
        await client.query(
          `INSERT INTO destinations (
            id, country, name, pic, region, summary, notes, flag, area,
            highlight, linked_trips, months, lat, lng, sort_order
          ) VALUES (
            $1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,
            $10,$11::jsonb,$12::jsonb,$13,$14,$15
          ) ON CONFLICT (id) DO NOTHING`,
          [
            d.id,
            d.country ?? '',
            d.name ?? '',
            JSON.stringify(d.pic ?? 72),
            d.region ?? '',
            d.summary ?? '',
            d.notes ?? '',
            d.flag ?? null,
            d.area ?? null,
            d.highlight ?? null,
            JSON.stringify(d.linkedTrips ?? []),
            Array.isArray(d.months) && d.months.length > 0 ? JSON.stringify(d.months) : null,
            typeof d.lat === 'number' ? d.lat : null,
            typeof d.lng === 'number' ? d.lng : null,
            i,
          ],
        )
      }
    }

    const existingHubs = await client.query('SELECT COUNT(*)::int AS count FROM hub_items')
    if (Number(existingHubs.rows[0]?.count ?? 0) === 0) {
      for (const [kind, list] of [
        ['experiences', initial.experiences],
        ['stays', initial.stays],
      ] as const) {
        for (let i = 0; i < list.length; i++) {
          const item = list[i]
          await client.query(
            `INSERT INTO hub_items (kind, id, name, pic, region, summary, notes, linked_trips, sort_order)
             VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8::jsonb,$9)
             ON CONFLICT (kind, id) DO NOTHING`,
            [
              kind,
              item.id,
              item.name ?? '',
              JSON.stringify(item.pic ?? 72),
              item.region ?? '',
              item.summary ?? '',
              item.notes ?? '',
              JSON.stringify(item.linkedTrips ?? []),
              i,
            ],
          )
        }
      }
    }

    const existingArticles = await client.query('SELECT COUNT(*)::int AS count FROM articles')
    if (Number(existingArticles.rows[0]?.count ?? 0) === 0) {
      for (let i = 0; i < initial.articles.length; i++) {
        const a = initial.articles[i]
        await client.query(
          `INSERT INTO articles (id, title, body, pic, category, read_minutes, sort_order)
           VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7)
           ON CONFLICT (id) DO NOTHING`,
          [a.id, a.title, a.body, JSON.stringify(a.pic), a.category, a.readMinutes, i],
        )
      }
    }

    const existingFaqs = await client.query('SELECT COUNT(*)::int AS count FROM faqs')
    if (Number(existingFaqs.rows[0]?.count ?? 0) === 0) {
      for (let i = 0; i < initial.faq.length; i++) {
        const f = initial.faq[i]
        await client.query('INSERT INTO faqs (q, a, sort_order) VALUES ($1,$2,$3)', [f.q, f.a, i])
      }
    }

    const existingSlides = await client.query('SELECT COUNT(*)::int AS count FROM hero_slides')
    if (Number(existingSlides.rows[0]?.count ?? 0) === 0) {
      for (let i = 0; i < initial.allHeroSlides.length; i++) {
        const s = initial.allHeroSlides[i]
        await client.query(
          `INSERT INTO hero_slides (
            id, label, pic, kicker, headline, description, video, video_mobile,
            poster, coords, location, enabled, sort_order
          ) VALUES ($1,$2,$3::jsonb,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
          ON CONFLICT (id) DO NOTHING`,
          [
            s.id,
            s.label ?? '',
            JSON.stringify(s.pic ?? 72),
            s.kicker ?? '',
            s.headline ?? '',
            s.description ?? '',
            s.video ?? '',
            s.videoMobile ?? '',
            s.poster ?? null,
            s.coords ?? '',
            s.location ?? '',
            s.enabled !== false,
            i,
          ],
        )
      }
    }

    await client.query(
      `INSERT INTO site_settings (key, value) VALUES ('home_content', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify(initial.homeContent)],
    )
    await client.query(
      `INSERT INTO site_settings (key, value) VALUES ('contact_info', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify(initial.contact)],
    )

    const existingReviews = await client.query('SELECT COUNT(*)::int AS count FROM reviews')
    if (Number(existingReviews.rows[0]?.count ?? 0) === 0) {
      for (const r of initial.allReviews) {
        await client.query(
          `INSERT INTO reviews (
            id, guest_name, country, rating, trip_title, travel_date, quote, source, published, created_at
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
          ON CONFLICT (id) DO NOTHING`,
          [
            r.id,
            r.guestName,
            r.country,
            r.rating,
            r.tripTitle,
            r.travelDate,
            r.quote,
            r.source,
            r.published,
            r.createdAt,
          ],
        )
      }
    }

    for (const e of initial.enquiries) {
      await client.query(
        `INSERT INTO enquiries (
          id, ref_code, submitted_at, kind, package_code, name, reply,
          message, preferences, status, is_read, admin_notes, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13)
        ON CONFLICT (id) DO NOTHING`,
        [
          e.id,
          e.refCode,
          e.submittedAt,
          e.kind,
          e.packageCode,
          e.name,
          e.reply,
          e.message,
          JSON.stringify(e.preferences || {}),
          e.status,
          e.isRead,
          e.adminNotes,
          e.updatedAt,
        ],
      )
    }

    for (const n of initial.newsletter) {
      await client.query(
        `INSERT INTO newsletter_signups (email, name, requested_at, is_read)
         VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING`,
        [n.email, n.name, n.requestedAt, n.isRead],
      )
    }

    for (const m of initial.mediaLibrary) {
      if (m.source === 'builtin') continue
      await client.query(
        `INSERT INTO media_assets (
          id, kind, label, url, mobile_url, poster, filename, size_bytes, source, created_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (id) DO NOTHING`,
        [
          m.id,
          m.kind,
          m.label,
          m.url,
          m.mobileUrl ?? null,
          m.poster ?? null,
          m.filename ?? null,
          m.sizeBytes ?? null,
          m.source,
          m.createdAt || new Date().toISOString(),
        ],
      )
    }

    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ('db_bootstrapped', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify({ seededAt: new Date().toISOString() })],
    )

    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  }
}

async function migrateLegacyMediaUrls(client: PoolClient) {
  await client.query(`
    UPDATE hero_slides
    SET
      video = CASE
        WHEN video IN ('/media/hero-zanzibar.mp4', '/media/ocean.mp4') THEN '/media/hero-zanzibar-coast.mp4'
        ELSE video
      END,
      video_mobile = CASE
        WHEN video_mobile IN ('/media/hero-zanzibar-mobile.mp4', '/media/ocean-mobile.mp4') THEN '/media/hero-zanzibar-coast-mobile.mp4'
        ELSE video_mobile
      END,
      poster = CASE
        WHEN poster IN ('/media/posters/hero-zanzibar.webp', '/media/posters/ocean.webp') THEN '/media/posters/hero-zanzibar-coast.webp'
        ELSE poster
      END,
      updated_at = NOW()
    WHERE video IN ('/media/hero-zanzibar.mp4', '/media/ocean.mp4')
       OR video_mobile IN ('/media/hero-zanzibar-mobile.mp4', '/media/ocean-mobile.mp4')
       OR poster IN ('/media/posters/hero-zanzibar.webp', '/media/posters/ocean.webp')
  `)

  await client.query(`
    UPDATE hub_items
    SET
      pic = to_jsonb(REGEXP_REPLACE(pic #>> '{}', '\\.jpg$', '.webp')),
      updated_at = NOW()
    WHERE jsonb_typeof(pic) = 'string'
      AND (pic #>> '{}') LIKE '/assets/hotels/%.jpg'
  `)
}

async function seedStayHotelsIfNeeded(client: PoolClient, seedStays: HubItem[]) {
  await client.query('BEGIN')
  try {
    await client.query('SELECT pg_advisory_xact_lock(742918343)')
    const marker = await client.query(
      "SELECT 1 FROM site_settings WHERE key = 'stays_hotels_bootstrapped' LIMIT 1",
    )
    if (marker.rowCount && marker.rowCount > 0) {
      await client.query('COMMIT')
      return
    }
    for (let i = 0; i < seedStays.length; i++) {
      const item = seedStays[i]
      await client.query(
        `INSERT INTO hub_items (kind, id, name, pic, region, summary, notes, linked_trips, sort_order)
         VALUES ('stays', $1, $2, $3::jsonb, $4, $5, $6, $7::jsonb, $8)
         ON CONFLICT (kind, id) DO NOTHING`,
        [
          item.id,
          item.name ?? '',
          JSON.stringify(item.pic ?? 72),
          item.region ?? '',
          item.summary ?? '',
          item.notes ?? '',
          JSON.stringify(item.linkedTrips ?? []),
          i,
        ],
      )
    }
    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ('stays_hotels_bootstrapped', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify({ seededAt: new Date().toISOString() })],
    )
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  }
}

export async function ensureDatabaseReady(buildInitialSeed: () => StudioPayload): Promise<void> {
  if (!isPostgresConfigured()) return
  if (!globalThis.__nashivaiDbReadyPromise) {
    globalThis.__nashivaiDbReadyPromise = (async () => {
      const pool = getPgPool()
      const client = await pool.connect()
      try {
        const initial = buildInitialSeed()
        await client.query(SCHEMA_SQL)
        await seedDatabase(client, initial)
        await seedStayHotelsIfNeeded(client, initial.stays)
        await migrateLegacyMediaUrls(client)
      } finally {
        client.release()
      }
    })().catch((err) => {
      globalThis.__nashivaiDbReadyPromise = undefined
      throw err
    })
  }
  await globalThis.__nashivaiDbReadyPromise
}

export async function checkDatabaseHealth(): Promise<DatabaseStatus> {
  if (!isPostgresConfigured()) return getDatabaseStatus(true)
  try {
    const pool = getPgPool()
    await pool.query('SELECT 1')
    return getDatabaseStatus(true)
  } catch {
    return getDatabaseStatus(false)
  }
}
