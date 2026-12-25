import {
  buildDefaultCountryMonths,
  findAfricanCountry,
  getCountryPrefix,
  sortCountriesByPriority,
} from './africanCountries'
import { ensureDatabaseReady, getDatabaseStatus, getPgPool } from './db'
import {
  rowToArticle,
  rowToDestination,
  rowToEnquiry,
  rowToFaq,
  rowToHeroSlide,
  rowToHubItem,
  rowToMediaAsset,
  rowToNewsletter,
  rowToReview,
  rowToTrip,
} from './dbMappers'
import {
  articleCategory,
  CONTACT_DEFAULTS,
  HOME_CONTENT_DEFAULTS,
  listBuiltinVideos,
} from './storeDefaults'
import { ROOT_DIR } from './storePersistence'
import type {
  Article,
  CataloguePayload,
  ContactInfo,
  Destination,
  HomeContent,
  HubItem,
  MonthSeason,
  PackageStatus,
  PicRef,
  StudioPayload,
  Trip,
} from './types'

function assembleHomeAndContact(rows: { key: string; value: unknown }[]): {
  homeContent: HomeContent
  contact: ContactInfo
} {
  const settingsMap = new Map<string, Record<string, unknown>>()
  for (const row of rows) {
    if (row.value && typeof row.value === 'object') {
      settingsMap.set(String(row.key), row.value as Record<string, unknown>)
    }
  }

  const savedHome = (settingsMap.get('home_content') || {}) as Partial<HomeContent>
  const homeContent: HomeContent = {
    ...HOME_CONTENT_DEFAULTS,
    ...savedHome,
    featuredTripCodes:
      Array.isArray(savedHome.featuredTripCodes) && savedHome.featuredTripCodes.length > 0
        ? savedHome.featuredTripCodes
        : HOME_CONTENT_DEFAULTS.featuredTripCodes,
    footerResources: Array.isArray(savedHome.footerResources)
      ? savedHome.footerResources
      : HOME_CONTENT_DEFAULTS.footerResources,
  }

  const savedContact = (settingsMap.get('contact_info') || {}) as Partial<ContactInfo>
  const contact: ContactInfo = { ...CONTACT_DEFAULTS, ...savedContact }
  return { homeContent, contact }
}

export async function pgGetCatalogueData(
  seedBuilder: () => StudioPayload,
): Promise<CataloguePayload> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()

  const [
    tripsRes,
    destRes,
    hubsRes,
    articlesRes,
    faqsRes,
    slidesRes,
    settingsRes,
    reviewsRes,
  ] = await Promise.all([
    pool.query("SELECT * FROM trips WHERE status = 'published' ORDER BY sort_order ASC, id ASC"),
    pool.query('SELECT * FROM destinations ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM hub_items ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM articles ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC'),
    pool.query("SELECT key, value FROM site_settings WHERE key IN ('home_content', 'contact_info')"),
    pool.query('SELECT * FROM reviews WHERE published = TRUE ORDER BY created_at DESC'),
  ])

  const trips = tripsRes.rows.map(rowToTrip)
  const allDest = destRes.rows.map(rowToDestination)
  const countries = sortCountriesByPriority(
    allDest.filter((d) => Array.isArray(d.months) && d.months.length > 0),
  )
  const parks = allDest.filter((d) => !Array.isArray(d.months) || d.months.length === 0)

  const experiences = hubsRes.rows.filter((r) => r.kind === 'experiences').map(rowToHubItem)
  const stays = hubsRes.rows.filter((r) => r.kind === 'stays').map(rowToHubItem)
  const articles = articlesRes.rows.map(rowToArticle)
  const faq = faqsRes.rows.map(rowToFaq)

  const allHeroSlides = slidesRes.rows.map(rowToHeroSlide)
  const activeHeroSlides = allHeroSlides.filter((s) => s.enabled !== false)
  const heroSlides = activeHeroSlides.length > 0 ? activeHeroSlides : allHeroSlides

  const { homeContent, contact } = assembleHomeAndContact(settingsRes.rows)
  const reviews = reviewsRes.rows.map(rowToReview)

  return {
    trips,
    countries,
    parks,
    experiences,
    stays,
    articles,
    faq,
    heroSlides,
    homeContent,
    reviews,
    contact,
  }
}

export async function pgGetAllData(seedBuilder: () => StudioPayload): Promise<StudioPayload> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()

  const [
    tripsRes,
    destRes,
    hubsRes,
    articlesRes,
    faqsRes,
    slidesRes,
    settingsRes,
    reviewsRes,
    enquiriesRes,
    newsletterRes,
    mediaRes,
  ] = await Promise.all([
    pool.query('SELECT * FROM trips ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM destinations ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM hub_items ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM articles ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC'),
    pool.query('SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC'),
    pool.query("SELECT key, value FROM site_settings WHERE key IN ('home_content', 'contact_info')"),
    pool.query('SELECT * FROM reviews ORDER BY created_at DESC'),
    pool.query('SELECT * FROM enquiries ORDER BY submitted_at DESC'),
    pool.query('SELECT * FROM newsletter_signups ORDER BY requested_at DESC'),
    pool.query('SELECT * FROM media_assets ORDER BY created_at DESC'),
  ])

  const allTrips = tripsRes.rows.map(rowToTrip)
  const trips = allTrips.filter((t) => t.status === 'published')

  const allDest = destRes.rows.map(rowToDestination)
  const countries = sortCountriesByPriority(
    allDest.filter((d) => Array.isArray(d.months) && d.months.length > 0),
  )
  const parks = allDest.filter((d) => !Array.isArray(d.months) || d.months.length === 0)

  const experiences = hubsRes.rows.filter((r) => r.kind === 'experiences').map(rowToHubItem)
  const stays = hubsRes.rows.filter((r) => r.kind === 'stays').map(rowToHubItem)
  const articles = articlesRes.rows.map(rowToArticle)
  const faq = faqsRes.rows.map(rowToFaq)

  const allHeroSlides = slidesRes.rows.map(rowToHeroSlide)
  const activeHeroSlides = allHeroSlides.filter((s) => s.enabled !== false)
  const heroSlides = activeHeroSlides.length > 0 ? activeHeroSlides : allHeroSlides

  const { homeContent, contact } = assembleHomeAndContact(settingsRes.rows)

  const allReviews = reviewsRes.rows.map(rowToReview)
  const reviews = allReviews.filter((r) => r.published)
  const enquiries = enquiriesRes.rows.map(rowToEnquiry)
  const newsletter = newsletterRes.rows.map(rowToNewsletter)
  const customMedia = mediaRes.rows.map(rowToMediaAsset)
  const mediaLibrary = [...customMedia, ...listBuiltinVideos(ROOT_DIR)]

  return {
    trips,
    allTrips,
    countries,
    parks,
    experiences,
    stays,
    articles,
    faq,
    heroSlides,
    allHeroSlides,
    homeContent,
    reviews,
    allReviews,
    contact,
    enquiries,
    newsletter,
    mediaLibrary,
    database: getDatabaseStatus(true),
  }
}

export async function pgGetTripByCode(
  code: string,
  seedBuilder: () => StudioPayload,
): Promise<Trip | undefined> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('SELECT * FROM trips WHERE UPPER(id) = UPPER($1) LIMIT 1', [
    code,
  ])
  return res.rows[0] ? rowToTrip(res.rows[0]) : undefined
}

export async function pgGetDestinationBySlug(
  slug: string,
  seedBuilder: () => StudioPayload,
): Promise<Destination | undefined> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query(
    'SELECT * FROM destinations WHERE LOWER(id) = LOWER($1) LIMIT 1',
    [slug],
  )
  return res.rows[0] ? rowToDestination(res.rows[0]) : undefined
}

/* ---------- Trips ---------- */

export async function pgCreateTrip(
  input: {
    code?: string
    title: string
    country: string
    days: number
    style: string
    fromPrice: number | null
    intro?: string
    bestTime?: string
    pic?: PicRef
    stops?: string[]
    highlights?: string[]
    includes?: string[]
    excludes?: string[]
    route?: [string, string[]][]
    notes?: string[]
    status?: PackageStatus
    routeMap?: Trip['routeMap']
  },
  seedBuilder: () => StudioPayload,
): Promise<Trip> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const idsRes = await pool.query('SELECT UPPER(id) AS id FROM trips')
  const existingIds = new Set(idsRes.rows.map((r) => String(r.id)))

  let id = (input.code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
  if (!id || existingIds.has(id)) {
    const prefix = getCountryPrefix(input.country)
    let num = 1
    while (existingIds.has(`${prefix}${String(num).padStart(2, '0')}`)) num += 1
    id = `${prefix}${String(num).padStart(2, '0')}`
  }

  const minSortRes = await pool.query('SELECT COALESCE(MIN(sort_order), 0)::int AS m FROM trips')
  const sortOrder = Number(minSortRes.rows[0]?.m ?? 0) - 1

  const trip: Trip = {
    id,
    title: input.title.trim(),
    type: input.style === 'Mountain Trek' ? 'Mountain Trek' : 'Private Safari',
    days: Math.max(1, Math.min(30, Math.round(input.days || 5))),
    pic: input.pic ?? 72,
    intro: (input.intro || '').trim(),
    route: Array.isArray(input.route) ? input.route : [],
    includes: Array.isArray(input.includes) ? input.includes : [],
    excludes: Array.isArray(input.excludes) ? input.excludes : [],
    lodging: [],
    dayMeta: [],
    highlights: Array.isArray(input.highlights) ? input.highlights : [],
    bestTime: (input.bestTime || 'June to October').trim(),
    fromPrice: input.fromPrice,
    rateIntro: '',
    rates: null,
    stayTable: null,
    tipping: '',
    notes: Array.isArray(input.notes) ? input.notes : [],
    logistics: [],
    stops: Array.isArray(input.stops) ? input.stops : [],
    style: input.style || 'Mid-Range Lodge',
    country: input.country || 'tanzania',
    status: input.status || 'published',
    ...(input.routeMap ? { routeMap: input.routeMap } : {}),
  }

  await pool.query(
    `INSERT INTO trips (
      id, title, type, days, pic, intro, route, includes, excludes, lodging,
      day_meta, highlights, best_time, from_price, rate_intro, rates, stay_table,
      tipping, notes, logistics, stops, style, country, status, route_map, sort_order
    ) VALUES (
      $1,$2,$3,$4,$5::jsonb,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10::jsonb,
      $11::jsonb,$12::jsonb,$13,$14,$15,$16::jsonb,$17::jsonb,
      $18::jsonb,$19::jsonb,$20::jsonb,$21::jsonb,$22,$23,$24,$25::jsonb,$26
    )`,
    [
      trip.id,
      trip.title,
      trip.type,
      trip.days,
      JSON.stringify(trip.pic),
      trip.intro,
      JSON.stringify(trip.route),
      JSON.stringify(trip.includes),
      JSON.stringify(trip.excludes),
      JSON.stringify(trip.lodging),
      JSON.stringify(trip.dayMeta),
      JSON.stringify(trip.highlights),
      trip.bestTime,
      trip.fromPrice,
      trip.rateIntro,
      null,
      null,
      JSON.stringify(trip.tipping),
      JSON.stringify(trip.notes),
      JSON.stringify(trip.logistics),
      JSON.stringify(trip.stops),
      trip.style,
      trip.country,
      trip.status,
      trip.routeMap ? JSON.stringify(trip.routeMap) : null,
      sortOrder,
    ],
  )
  return trip
}

export async function pgUpdateTrip(
  code: string,
  patch: Partial<Trip>,
  seedBuilder: () => StudioPayload,
): Promise<Trip | null> {
  const current = await pgGetTripByCode(code, seedBuilder)
  if (!current) return null
  const next: Trip = { ...current, ...patch, id: current.id }

  await getPgPool().query(
    `UPDATE trips SET
      title=$2, type=$3, days=$4, pic=$5::jsonb, intro=$6, route=$7::jsonb,
      includes=$8::jsonb, excludes=$9::jsonb, highlights=$10::jsonb, best_time=$11,
      from_price=$12, rate_intro=$13, rates=$14::jsonb, notes=$15::jsonb,
      stops=$16::jsonb, style=$17, country=$18, status=$19, route_map=$20::jsonb,
      updated_at=NOW()
     WHERE id=$1`,
    [
      next.id,
      next.title ?? '',
      next.type ?? 'Private Safari',
      Number(next.days ?? 5),
      JSON.stringify(next.pic ?? 72),
      next.intro ?? '',
      JSON.stringify(next.route ?? []),
      JSON.stringify(next.includes ?? []),
      JSON.stringify(next.excludes ?? []),
      JSON.stringify(next.highlights ?? []),
      next.bestTime ?? '',
      typeof next.fromPrice === 'number' ? next.fromPrice : null,
      next.rateIntro ?? '',
      next.rates ? JSON.stringify(next.rates) : null,
      JSON.stringify(next.notes ?? []),
      JSON.stringify(next.stops ?? []),
      next.style ?? 'Mid-Range Lodge',
      next.country ?? 'tanzania',
      next.status ?? 'published',
      next.routeMap ? JSON.stringify(next.routeMap) : null,
    ],
  )
  return next
}

export async function pgDeleteTrip(
  code: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('DELETE FROM trips WHERE UPPER(id) = UPPER($1)', [code])
  return (res.rowCount ?? 0) > 0
}

/* ---------- Destinations ---------- */

export async function pgCreateDestination(
  input: {
    kind?: 'park' | 'country'
    id?: string
    name: string
    country: string
    region: string
    summary: string
    notes?: string
    highlight?: string
    flag?: string
    months?: MonthSeason[]
    lat?: number
    lng?: number
    pic?: PicRef
  },
  seedBuilder: () => StudioPayload,
): Promise<Destination> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const isCountry = input.kind === 'country'

  if (isCountry) {
    const rawSlug =
      (input.id || input.country || input.name)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'country'

    const existing = await pool.query('SELECT id FROM destinations WHERE LOWER(id) = LOWER($1) LIMIT 1', [
      rawSlug,
    ])
    if (existing.rows[0]) {
      throw new Error('COUNTRY_EXISTS')
    }

    const meta = findAfricanCountry(rawSlug)
    const name = input.name.trim() || meta?.name || rawSlug
    const maxSortRes = await pool.query('SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM destinations')
    const sortOrder = Number(maxSortRes.rows[0]?.m ?? 0) + 1

    const entry: Destination = {
      id: rawSlug,
      country: rawSlug,
      name,
      flag: input.flag?.trim() || meta?.iso2 || undefined,
      region: input.region.trim() || meta?.defaultRegion || 'Africa',
      summary:
        input.summary.trim() ||
        `Private journeys, wildlife reserves, and hand-picked lodges across ${name}.`,
      notes: (input.notes || '').trim(),
      highlight:
        input.highlight?.trim() || `Tailor-made safaris & private guiding across ${name}.`,
      pic: input.pic ?? 72,
      linkedTrips: [],
      lat: typeof input.lat === 'number' && Number.isFinite(input.lat) ? input.lat : meta?.lat,
      lng: typeof input.lng === 'number' && Number.isFinite(input.lng) ? input.lng : meta?.lng,
      months:
        Array.isArray(input.months) && input.months.length === 12
          ? input.months
          : buildDefaultCountryMonths(name),
    }

    await pool.query(
      `INSERT INTO destinations (
        id, country, name, flag, pic, region, summary, notes, highlight, linked_trips, lat, lng, months, sort_order
      ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10::jsonb,$11,$12,$13::jsonb,$14)`,
      [
        entry.id,
        entry.country,
        entry.name,
        entry.flag ?? null,
        JSON.stringify(entry.pic),
        entry.region,
        entry.summary,
        entry.notes,
        entry.highlight ?? null,
        JSON.stringify([]),
        typeof entry.lat === 'number' ? entry.lat : null,
        typeof entry.lng === 'number' ? entry.lng : null,
        JSON.stringify(entry.months),
        sortOrder,
      ],
    )
    return entry
  }

  const baseSlug =
    input.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'location'

  const idsRes = await pool.query('SELECT id, pic FROM destinations')
  const existingIds = new Set(idsRes.rows.map((r) => String(r.id)))
  const countryRow = idsRes.rows.find((r) => String(r.id) === input.country)

  let id = baseSlug
  let counter = 2
  while (existingIds.has(id)) id = `${baseSlug}-${counter++}`

  const maxSortRes = await pool.query('SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM destinations')
  const sortOrder = Number(maxSortRes.rows[0]?.m ?? 0) + 1
  const entry: Destination = {
    id,
    country: input.country,
    name: input.name.trim(),
    region: input.region.trim() || 'Safari reserve',
    summary: input.summary.trim() || 'Private safari reserve managed in Nashivai Admin.',
    notes: (input.notes || '').trim(),
    pic: input.pic ?? (countryRow?.pic as PicRef) ?? 72,
    linkedTrips: [],
    lat: Number(input.lat),
    lng: Number(input.lng),
  }

  await pool.query(
    `INSERT INTO destinations (
      id, country, name, pic, region, summary, notes, linked_trips, lat, lng, sort_order
    ) VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8::jsonb,$9,$10,$11)`,
    [
      entry.id,
      entry.country,
      entry.name,
      JSON.stringify(entry.pic),
      entry.region,
      entry.summary,
      entry.notes,
      JSON.stringify([]),
      entry.lat,
      entry.lng,
      sortOrder,
    ],
  )
  return entry
}

export async function pgUpdateDestination(
  id: string,
  patch: Partial<Destination>,
  seedBuilder: () => StudioPayload,
): Promise<Destination | null> {
  const current = await pgGetDestinationBySlug(id, seedBuilder)
  if (!current) return null
  const next: Destination = { ...current, ...patch, id: current.id }

  await getPgPool().query(
    `UPDATE destinations SET
      name=$2, country=$3, flag=$4, region=$5, summary=$6, notes=$7, highlight=$8,
      lat=$9, lng=$10, pic=$11::jsonb, linked_trips=$12::jsonb, months=$13::jsonb,
      updated_at=NOW()
     WHERE id=$1`,
    [
      next.id,
      next.name,
      next.country,
      next.flag ?? null,
      next.region,
      next.summary,
      next.notes,
      next.highlight ?? null,
      typeof next.lat === 'number' ? next.lat : null,
      typeof next.lng === 'number' ? next.lng : null,
      JSON.stringify(next.pic),
      JSON.stringify(next.linkedTrips || []),
      next.months ? JSON.stringify(next.months) : null,
    ],
  )
  return next
}

export async function pgDeleteDestination(
  id: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  const current = await pgGetDestinationBySlug(id, seedBuilder)
  if (!current) return false
  const isCountry = Array.isArray(current.months) && current.months.length > 0
  if (isCountry) {
    const countRes = await getPgPool().query(
      'SELECT COUNT(*)::int AS c FROM destinations WHERE months IS NOT NULL',
    )
    if (Number(countRes.rows[0]?.c ?? 0) <= 1) return false
  }
  const res = await getPgPool().query('DELETE FROM destinations WHERE id = $1', [current.id])
  return (res.rowCount ?? 0) > 0
}

/* ---------- Hubs (Experiences & Stays) ---------- */

export async function pgCreateHubItem(
  kind: 'experiences' | 'stays',
  input: Omit<HubItem, 'id'> & { id?: string },
  seedBuilder: () => StudioPayload,
): Promise<HubItem> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const baseSlug =
    (input.id || input.name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'item'

  const idsRes = await pool.query('SELECT id FROM hub_items WHERE kind = $1', [kind])
  const existing = new Set(idsRes.rows.map((r) => String(r.id)))
  let id = baseSlug
  let counter = 2
  while (existing.has(id)) id = `${baseSlug}-${counter++}`

  const maxSortRes = await pool.query(
    'SELECT COALESCE(MAX(sort_order), 0)::int AS m FROM hub_items WHERE kind = $1',
    [kind],
  )
  const sortOrder = Number(maxSortRes.rows[0]?.m ?? 0) + 1

  const entry: HubItem = {
    id,
    name: input.name.trim(),
    pic: input.pic ?? 72,
    region: input.region.trim() || 'East Africa',
    summary: input.summary.trim(),
    notes: (input.notes || '').trim(),
    linkedTrips: Array.isArray(input.linkedTrips) ? input.linkedTrips : [],
  }

  await pool.query(
    `INSERT INTO hub_items (kind, id, name, pic, region, summary, notes, linked_trips, sort_order)
     VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8::jsonb,$9)`,
    [
      kind,
      entry.id,
      entry.name,
      JSON.stringify(entry.pic),
      entry.region,
      entry.summary,
      entry.notes,
      JSON.stringify(entry.linkedTrips),
      sortOrder,
    ],
  )
  return entry
}

export async function pgUpdateHubItem(
  kind: 'experiences' | 'stays',
  id: string,
  patch: Partial<Omit<HubItem, 'id'>>,
  seedBuilder: () => StudioPayload,
): Promise<HubItem | null> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const existingRes = await pool.query(
    'SELECT * FROM hub_items WHERE kind = $1 AND id = $2 LIMIT 1',
    [kind, id],
  )
  if (!existingRes.rows[0]) return null
  const next: HubItem = { ...rowToHubItem(existingRes.rows[0]), ...patch, id }

  await pool.query(
    `UPDATE hub_items SET
      name=$3, pic=$4::jsonb, region=$5, summary=$6, notes=$7, linked_trips=$8::jsonb,
      updated_at=NOW()
     WHERE kind=$1 AND id=$2`,
    [
      kind,
      next.id,
      next.name,
      JSON.stringify(next.pic),
      next.region,
      next.summary,
      next.notes,
      JSON.stringify(next.linkedTrips || []),
    ],
  )
  return next
}

export async function pgDeleteHubItem(
  kind: 'experiences' | 'stays',
  id: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('DELETE FROM hub_items WHERE kind = $1 AND id = $2', [
    kind,
    id,
  ])
  return (res.rowCount ?? 0) > 0
}

/* ---------- Journal Articles ---------- */

export async function pgCreateArticle(
  input: { title: string; category?: string; body: string; pic?: PicRef },
  seedBuilder: () => StudioPayload,
): Promise<Article> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const idsRes = await pool.query('SELECT UPPER(id) AS id FROM articles')
  const existing = new Set(idsRes.rows.map((r) => String(r.id)))
  let num = existing.size + 1
  while (existing.has(`A${String(num).padStart(2, '0')}`)) num += 1
  const id = `A${String(num).padStart(2, '0')}`

  const minSortRes = await pool.query('SELECT COALESCE(MIN(sort_order), 0)::int AS m FROM articles')
  const sortOrder = Number(minSortRes.rows[0]?.m ?? 0) - 1

  const title = input.title.trim()
  const body = input.body.trim()
  const entry: Article = {
    id,
    title,
    body,
    pic: input.pic ?? 130,
    category: input.category?.trim() || articleCategory(title),
    readMinutes: Math.max(3, Math.round(body.split(/\s+/).filter(Boolean).length / 210)),
  }

  await pool.query(
    `INSERT INTO articles (id, title, body, pic, category, read_minutes, sort_order)
     VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7)`,
    [entry.id, entry.title, entry.body, JSON.stringify(entry.pic), entry.category, entry.readMinutes, sortOrder],
  )
  return entry
}

export async function pgUpdateArticle(
  id: string,
  patch: Partial<Pick<Article, 'title' | 'body' | 'category' | 'pic'>>,
  seedBuilder: () => StudioPayload,
): Promise<Article | null> {
  await ensureDatabaseReady(seedBuilder)
  const pool = getPgPool()
  const res = await pool.query('SELECT * FROM articles WHERE UPPER(id) = UPPER($1) LIMIT 1', [id])
  if (!res.rows[0]) return null
  const current = rowToArticle(res.rows[0])
  const mergedTitle = patch.title ?? current.title
  const mergedBody = patch.body ?? current.body
  const next: Article = {
    ...current,
    ...patch,
    id: current.id,
    title: mergedTitle,
    body: mergedBody,
    category: patch.category || current.category || articleCategory(mergedTitle),
    readMinutes: Math.max(3, Math.round(mergedBody.split(/\s+/).filter(Boolean).length / 210)),
  }

  await pool.query(
    `UPDATE articles SET title=$2, body=$3, pic=$4::jsonb, category=$5, read_minutes=$6, updated_at=NOW()
     WHERE id=$1`,
    [next.id, next.title, next.body, JSON.stringify(next.pic), next.category, next.readMinutes],
  )
  return next
}

export async function pgDeleteArticle(
  id: string,
  seedBuilder: () => StudioPayload,
): Promise<boolean> {
  await ensureDatabaseReady(seedBuilder)
  const res = await getPgPool().query('DELETE FROM articles WHERE UPPER(id) = UPPER($1)', [id])
  return (res.rowCount ?? 0) > 0
}

/* ---------- Hotels & Safari Lodges ---------- */


