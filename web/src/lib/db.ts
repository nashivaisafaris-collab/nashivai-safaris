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
    const rawConnectionString = getDatabaseUrl()
    const target = detectDatabaseTarget(rawConnectionString)
    const wantsSsl =
      target === 'supabase' ||
      target === 'remote' ||
      /sslmode=(require|verify-ca|verify-full)/i.test(rawConnectionString) ||
      process.env.PGSSLMODE === 'require'

    let connectionString = rawConnectionString
    if (wantsSsl) {
      try {
        const parsed = new URL(rawConnectionString)
        parsed.searchParams.delete('sslmode')
        connectionString = parsed.toString()
      } catch {
        // Leave original URI untouched if URL parsing fails
      }
    }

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

async function syncTanzaniaExpansionIfNeeded(client: PoolClient, initial: StudioPayload) {
  await client.query('BEGIN')
  try {
    await client.query('SELECT pg_advisory_xact_lock(742918344)')
    const marker = await client.query(
      "SELECT 1 FROM site_settings WHERE key = 'tanzania_15_destinations_v1' LIMIT 1",
    )
    if (marker.rowCount && marker.rowCount > 0) {
      await client.query('COMMIT')
      return
    }

    const enrichedIds = new Set(['zanzibar', 'pemba', 'meru', 'eyasi'])
    const newParkIds = new Set([
      'mafia',
      'kilwa',
      'bagamoyo',
      'udzungwa',
      'pangani',
      'saadani',
      'hanang',
      'tanganyika',
      'victoria',
      'natron',
      'usambara',
    ])
    const linkOnlyIds = new Set(['mkomazi', 'mikumi', 'serengeti', 'gombe', 'mahale'])
    const newTripIds = new Set(['T47', 'T48', 'T49', 'T50', 'T51', 'T52', 'T53'])

    const maxDestOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM destinations',
    )
    let nextDestOrder = Number(maxDestOrderRes.rows[0]?.max_order ?? 0) + 1

    for (const d of initial.parks) {
      if (newParkIds.has(d.id)) {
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
            d.country ?? 'tanzania',
            d.name ?? '',
            JSON.stringify(d.pic ?? 72),
            d.region ?? '',
            d.summary ?? '',
            d.notes ?? '',
            d.flag ?? null,
            d.area ?? null,
            d.highlight ?? null,
            JSON.stringify(d.linkedTrips ?? []),
            null,
            typeof d.lat === 'number' ? d.lat : null,
            typeof d.lng === 'number' ? d.lng : null,
            nextDestOrder++,
          ],
        )
      } else if (enrichedIds.has(d.id) || linkOnlyIds.has(d.id)) {
        const existingRes = await client.query(
          'SELECT linked_trips FROM destinations WHERE id = $1 LIMIT 1',
          [d.id],
        )
        if (existingRes.rowCount && existingRes.rowCount > 0) {
          const prevLinks = Array.isArray(existingRes.rows[0].linked_trips)
            ? (existingRes.rows[0].linked_trips as string[])
            : []
          const mergedLinks = Array.from(new Set([...prevLinks, ...(d.linkedTrips ?? [])]))
          if (enrichedIds.has(d.id)) {
            await client.query(
              `UPDATE destinations
               SET summary = $2, notes = $3, linked_trips = $4::jsonb, updated_at = NOW()
               WHERE id = $1`,
              [d.id, d.summary ?? '', d.notes ?? '', JSON.stringify(mergedLinks)],
            )
          } else {
            await client.query(
              `UPDATE destinations
               SET linked_trips = $2::jsonb, updated_at = NOW()
               WHERE id = $1`,
              [d.id, JSON.stringify(mergedLinks)],
            )
          }
        }
      }
    }

    const maxTripOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM trips',
    )
    let nextTripOrder = Number(maxTripOrderRes.rows[0]?.max_order ?? 0) + 1

    for (const t of initial.allTrips) {
      if (!newTripIds.has(t.id.toUpperCase())) continue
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
          t.type ?? 'Private safari',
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
          nextTripOrder++,
        ],
      )
    }

    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ('tanzania_15_destinations_v1', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify({ syncedAt: new Date().toISOString() })],
    )
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  }
}

async function syncLengaiNyasaIfNeeded(client: PoolClient, initial: StudioPayload) {
  await client.query('BEGIN')
  try {
    await client.query('SELECT pg_advisory_xact_lock(742918345)')
    const marker = await client.query(
      "SELECT 1 FROM site_settings WHERE key = 'tanzania_lengai_nyasa_v1' LIMIT 1",
    )
    if (marker.rowCount && marker.rowCount > 0) {
      await client.query('COMMIT')
      return
    }

    const newParkIds = new Set(['lengai', 'nyasa'])
    const linkOnlyIds = new Set(['natron', 'kitulo'])
    const newTripIds = new Set(['T54', 'T55'])

    const maxDestOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM destinations',
    )
    let nextDestOrder = Number(maxDestOrderRes.rows[0]?.max_order ?? 0) + 1

    for (const d of initial.parks) {
      if (newParkIds.has(d.id)) {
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
            d.country ?? 'tanzania',
            d.name ?? '',
            JSON.stringify(d.pic ?? 72),
            d.region ?? '',
            d.summary ?? '',
            d.notes ?? '',
            d.flag ?? null,
            d.area ?? null,
            d.highlight ?? null,
            JSON.stringify(d.linkedTrips ?? []),
            null,
            typeof d.lat === 'number' ? d.lat : null,
            typeof d.lng === 'number' ? d.lng : null,
            nextDestOrder++,
          ],
        )
      } else if (linkOnlyIds.has(d.id)) {
        const existingRes = await client.query(
          'SELECT linked_trips FROM destinations WHERE id = $1 LIMIT 1',
          [d.id],
        )
        if (existingRes.rowCount && existingRes.rowCount > 0) {
          const prevLinks = Array.isArray(existingRes.rows[0].linked_trips)
            ? (existingRes.rows[0].linked_trips as string[])
            : []
          const mergedLinks = Array.from(new Set([...prevLinks, ...(d.linkedTrips ?? [])]))
          await client.query(
            'UPDATE destinations SET linked_trips = $2::jsonb, updated_at = NOW() WHERE id = $1',
            [d.id, JSON.stringify(mergedLinks)],
          )
        }
      }
    }

    const maxTripOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM trips',
    )
    let nextTripOrder = Number(maxTripOrderRes.rows[0]?.max_order ?? 0) + 1

    for (const t of initial.allTrips) {
      if (!newTripIds.has(t.id.toUpperCase())) continue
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
          t.type ?? 'Private safari',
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
          nextTripOrder++,
        ],
      )
    }

    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ('tanzania_lengai_nyasa_v1', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify({ syncedAt: new Date().toISOString() })],
    )
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  }
}

async function syncAfrica9CountriesIfNeeded(client: PoolClient, initial: StudioPayload) {
  await client.query('BEGIN')
  try {
    await client.query('SELECT pg_advisory_xact_lock(742918346)')
    const marker = await client.query(
      "SELECT 1 FROM site_settings WHERE key = 'africa_9_countries_v1' LIMIT 1",
    )
    if (marker.rowCount && marker.rowCount > 0) {
      await client.query('COMMIT')
      return
    }

    const newCountryIds = new Set(['namibia', 'zambia', 'zimbabwe'])
    const enrichedCountryIds = new Set(['rwanda', 'uganda', 'kenya', 'south-africa', 'botswana'])
    const newParkIds = new Set([
      'semliki',
      'jinja-nile',
      'lewa',
      'ol-pejeta',
      'chyulu-hills',
      'lake-turkana',
      'mount-kenya',
      'aberdare',
      'diani-beach',
      'lamu',
      'madikwe',
      'kwandwe',
      'drakensberg',
      'kwazulu-natal',
      'waterberg',
      'sossusvlei',
      'etosha',
      'skeleton-coast',
      'damaraland',
      'kaokoland',
      'walvis-bay',
      'south-luangwa',
      'lower-zambezi',
      'kafue',
      'livingstone',
      'victoria-falls',
      'hwange',
      'mana-pools',
      'lake-kariba',
      'great-zimbabwe',
    ])
    const enrichedParkIds = new Set([
      'volcanoes',
      'nyungwe',
      'akagera',
      'kigali',
      'lake-kivu',
      'karongi',
      'bwindi',
      'kibale',
      'queen-elizabeth',
      'murchison-falls',
      'kidepo',
      'mgahinga',
      'rwenzori',
      'mount-elgon',
      'maasai-mara',
      'amboseli',
      'laikipia',
      'samburu',
      'tsavo-east',
      'tsavo-west',
      'lake-nakuru',
      'hells-gate',
      'nairobi-park',
      'eastern-cape',
      'central-kalahari',
      'nxai-pan',
      'makgadikgadi',
    ])
    const newTripIds = new Set([
      'R03',
      'R04',
      'U03',
      'U04',
      'K03',
      'K04',
      'K05',
      'S03',
      'S04',
      'B03',
      'NA01',
      'NA02',
      'ZM01',
      'ZM02',
      'ZW01',
      'ZW02',
    ])

    const maxDestOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM destinations',
    )
    let nextDestOrder = Number(maxDestOrderRes.rows[0]?.max_order ?? 0) + 1

    for (const c of initial.countries) {
      if (newCountryIds.has(c.id)) {
        await client.query(
          `INSERT INTO destinations (
            id, country, name, pic, region, summary, notes, flag, area,
            highlight, linked_trips, months, lat, lng, sort_order
          ) VALUES (
            $1,$2,$3,$4::jsonb,$5,$6,$7,$8,$9,
            $10,$11::jsonb,$12::jsonb,$13,$14,$15
          ) ON CONFLICT (id) DO NOTHING`,
          [
            c.id,
            c.country ?? c.id,
            c.name ?? '',
            JSON.stringify(c.pic ?? 72),
            c.region ?? '',
            c.summary ?? '',
            c.notes ?? '',
            c.flag ?? null,
            c.area ?? null,
            c.highlight ?? null,
            JSON.stringify(c.linkedTrips ?? []),
            Array.isArray(c.months) && c.months.length > 0 ? JSON.stringify(c.months) : null,
            typeof c.lat === 'number' ? c.lat : null,
            typeof c.lng === 'number' ? c.lng : null,
            nextDestOrder++,
          ],
        )
      } else if (enrichedCountryIds.has(c.id)) {
        await client.query(
          `UPDATE destinations
           SET summary = $2, notes = $3, months = $4::jsonb, updated_at = NOW()
           WHERE id = $1`,
          [
            c.id,
            c.summary ?? '',
            c.notes ?? '',
            Array.isArray(c.months) ? JSON.stringify(c.months) : null,
          ],
        )
      }
    }

    for (const d of initial.parks) {
      if (newParkIds.has(d.id)) {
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
            null,
            typeof d.lat === 'number' ? d.lat : null,
            typeof d.lng === 'number' ? d.lng : null,
            nextDestOrder++,
          ],
        )
      } else if (enrichedParkIds.has(d.id)) {
        const existingRes = await client.query(
          'SELECT linked_trips FROM destinations WHERE id = $1 LIMIT 1',
          [d.id],
        )
        if (existingRes.rowCount && existingRes.rowCount > 0) {
          const prevLinks = Array.isArray(existingRes.rows[0].linked_trips)
            ? (existingRes.rows[0].linked_trips as string[])
            : []
          const mergedLinks = Array.from(new Set([...prevLinks, ...(d.linkedTrips ?? [])]))
          await client.query(
            `UPDATE destinations
             SET summary = $2, notes = $3, linked_trips = $4::jsonb, updated_at = NOW()
             WHERE id = $1`,
            [d.id, d.summary ?? '', d.notes ?? '', JSON.stringify(mergedLinks)],
          )
        }
      }
    }

    const maxTripOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM trips',
    )
    let nextTripOrder = Number(maxTripOrderRes.rows[0]?.max_order ?? 0) + 1

    for (const t of initial.allTrips) {
      if (!newTripIds.has(t.id.toUpperCase())) continue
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
          t.type ?? 'Private safari',
          Number(t.days ?? 7),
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
          nextTripOrder++,
        ],
      )
    }

    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ('africa_9_countries_v1', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify({ syncedAt: new Date().toISOString() })],
    )
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  }
}

async function syncRwandaVirungaIfNeeded(
  client: PoolClient,
  initial: StudioPayload,
): Promise<void> {
  const flag = await client.query(
    "SELECT 1 FROM site_settings WHERE key = 'rwanda_virunga_r05_v1' LIMIT 1",
  )
  if (flag.rowCount && flag.rowCount > 0) return

  const r05 = initial.allTrips.find((t) => t.id.toUpperCase() === 'R05')
  if (!r05) return

  await client.query('BEGIN')
  try {
    const maxTripOrderRes = await client.query(
      'SELECT COALESCE(MAX(sort_order), 0)::int AS max_order FROM trips',
    )
    const nextTripOrder = Number(maxTripOrderRes.rows[0]?.max_order ?? 0) + 1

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
        r05.id,
        r05.title ?? '',
        r05.type ?? 'Luxury',
        Number(r05.days ?? 5),
        JSON.stringify(r05.pic ?? 311),
        r05.intro ?? '',
        JSON.stringify(r05.route ?? []),
        JSON.stringify(r05.includes ?? []),
        JSON.stringify(r05.excludes ?? []),
        JSON.stringify(r05.lodging ?? []),
        JSON.stringify(r05.dayMeta ?? []),
        JSON.stringify(r05.highlights ?? []),
        r05.bestTime ?? '',
        typeof r05.fromPrice === 'number' ? r05.fromPrice : null,
        r05.rateIntro ?? '',
        r05.rates ? JSON.stringify(r05.rates) : null,
        r05.stayTable ? JSON.stringify(r05.stayTable) : null,
        JSON.stringify(r05.tipping ?? ''),
        JSON.stringify(r05.notes ?? []),
        JSON.stringify(r05.logistics ?? []),
        JSON.stringify(r05.stops ?? []),
        r05.style ?? 'Luxury Lodge',
        r05.country ?? 'rwanda',
        r05.status ?? 'published',
        r05.routeMap ? JSON.stringify(r05.routeMap) : null,
        nextTripOrder,
      ],
    )

    for (const destId of ['volcanoes', 'kigali']) {
      const existingRes = await client.query(
        'SELECT linked_trips FROM destinations WHERE id = $1 LIMIT 1',
        [destId],
      )
      if (existingRes.rowCount && existingRes.rowCount > 0) {
        const prevLinks = Array.isArray(existingRes.rows[0].linked_trips)
          ? (existingRes.rows[0].linked_trips as string[])
          : []
        if (!prevLinks.includes('R05')) {
          await client.query(
            'UPDATE destinations SET linked_trips = $2::jsonb, updated_at = NOW() WHERE id = $1',
            [destId, JSON.stringify([...prevLinks, 'R05'])],
          )
        }
      }
    }

    await client.query(
      `INSERT INTO site_settings (key, value)
       VALUES ('rwanda_virunga_r05_v1', $1::jsonb)
       ON CONFLICT (key) DO NOTHING`,
      [JSON.stringify({ syncedAt: new Date().toISOString() })],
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
        await syncTanzaniaExpansionIfNeeded(client, initial)
        await syncLengaiNyasaIfNeeded(client, initial)
        await syncAfrica9CountriesIfNeeded(client, initial)
        await syncRwandaVirungaIfNeeded(client, initial)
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
