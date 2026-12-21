import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'
import archiveRaw from '../database/archive.json' with { type: 'json' }
import seedDestinations from '../database/destinations.json' with { type: 'json' }
import photographyRaw from '../database/photography.json' with { type: 'json' }

function findRepoRoot() {
  const candidates = [process.cwd(), resolve(process.cwd(), '..')]
  try {
    candidates.push(resolve(dirname(fileURLToPath(import.meta.url)), '..'))
  } catch {}
  for (const dir of candidates) {
    if (existsSync(resolve(dir, 'database/archive.json'))) return dir
  }
  return process.cwd()
}

export const REPO_ROOT = findRepoRoot()

function createPool() {
  const connUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || ''
  if (connUrl.trim()) {
    const isLocal = /@(localhost|127\.0\.0\.1|db)(:|\/)/i.test(connUrl)
    return new pg.Pool({
      connectionString: connUrl.trim(),
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 6,
      connectionTimeoutMillis: 6000,
    })
  }
  const passFile = resolve(REPO_ROOT, process.env.NASHIVAI_PASSWORD_FILE || '.local/password')
  const envPass = process.env.NASHIVAI_DB_PASSWORD
  if (envPass || existsSync(passFile)) {
    const password = envPass || readFileSync(passFile, 'utf8').trim()
    return new pg.Pool({
      host: process.env.NASHIVAI_DB_HOST || '127.0.0.1',
      port: Number(process.env.NASHIVAI_DB_PORT || 55432),
      database: process.env.NASHIVAI_DB_NAME || 'nashivai',
      user: process.env.NASHIVAI_DB_USER || 'nashivai',
      password,
      max: 6,
      connectionTimeoutMillis: 4000,
    })
  }
  return null
}

export const db = createPool()
export const hasDatabase = Boolean(db)

export const archive = {
  ...archiveRaw,
  photos: { ...archiveRaw.photos },
  credits: { ...photographyRaw },
}
for (const [id, image] of Object.entries(archive.credits)) archive.photos[id] = image.caption

const assetsDir = resolve(REPO_ROOT, 'public/assets')
const assetsSet = existsSync(assetsDir) ? new Set(readdirSync(assetsDir)) : null
export const webPhotos = Object.fromEntries(
  Object.entries(archive.photos).filter(([id]) => (assetsSet ? assetsSet.has(id + '.webp') : /^\d+$/.test(id))),
)

let cacheVersion = 1
let cachedPublicPayload = null

export function invalidateCatalogue() {
  cacheVersion += 1
  cachedPublicPayload = null
}

export function getCatalogueCache() {
  return { version: cacheVersion, payload: cachedPublicPayload }
}

export function setCatalogueCache(version, payload) {
  if (version === cacheVersion) cachedPublicPayload = payload
}

function seedTrips() {
  return Object.fromEntries(
    Object.values(archive.trips).map((t) => [
      t.id,
      { ...t, status: 'published', contentRevision: 0, journey: {} },
    ]),
  )
}

function seedGuideList() {
  const order = ['tanzania', 'kenya', 'rwanda', 'south-africa', 'botswana', 'uganda']
  const featured = new Set(['serengeti', 'maasai-mara', 'volcanoes', 'bwindi', 'okavango-delta', 'greater-kruger'])
  return [...seedDestinations]
    .sort((a, b) => {
      const ca = order.indexOf(a.country)
      const cb = order.indexOf(b.country)
      if (ca !== cb) return ca - cb
      const fa = featured.has(a.id) ? 0 : 1
      const fb = featured.has(b.id) ? 0 : 1
      if (fa !== fb) return fa - fb
      return String(a.name).localeCompare(String(b.name))
    })
    .map((d) => ({ ...d, revision: 0 }))
}

async function queryPackages(includeAll = false) {
  const where = includeAll ? '' : "where p.status = 'published'"
  const { rows } = await db.query(`
  select p.code as id, p.title, p.category as type, p.days, p.status, p.details,
   coalesce(e.content, '{}'::jsonb) as edits, coalesce(e.revision, 0) as "contentRevision",
   jsonb_agg(jsonb_build_array(i.title, i.paragraphs) order by i.position) as route
  from nashivai.packages p join nashivai.itinerary i on i.package_code = p.code
  left join nashivai.package_edits e on e.package_code = p.code
  ${where} group by p.code, e.content, e.revision order by p.code`)

  const trips = Object.fromEntries(
    rows.map(({ details, edits, ...t }) => [t.id, { ...details, ...t, ...edits, journey: {} }]),
  )
  const notes = await db.query('select * from nashivai.journey_notes')
  for (const row of notes.rows) {
    const trip = trips[row.package_code]
    if (trip) trip.journey[row.position] = row.content
  }
  return trips
}

async function guideData() {
  const { rows } = await db.query(`select * from nashivai.guides order by
    array_position(array['tanzania','kenya','rwanda','south-africa','botswana','uganda'], content->>'country'),
    case when id in ('serengeti','maasai-mara','volcanoes','bwindi','okavango-delta','greater-kruger') then 0 else 1 end,
    content->>'name'`)
  return rows.map(({ id, content, revision }) => ({ ...content, id, revision }))
}

async function reviewData(includeAll = false) {
  const where = includeAll ? '' : 'where published = true'
  const { rows } = await db.query(
    `select id, guest_name as "guestName", country, rating, trip_title as "tripTitle",
            travel_date as "travelDate", quote, source, published, created_at as "createdAt"
     from nashivai.reviews ${where} order by created_at desc`,
  )
  return rows
}

export async function catalogue(admin = false) {
  if (!hasDatabase) {
    return {
      ...archive,
      photos: { ...(admin ? webPhotos : archive.photos) },
      ...(admin ? { uploadedPhotoIds: [] } : {}),
      destinations: seedGuideList(),
      trips: seedTrips(),
      reviews: [],
    }
  }
  const [{ rows }, destinations, trips, reviews] = await Promise.all([
    db.query('select id, caption from nashivai.photographs order by id'),
    guideData(),
    queryPackages(admin),
    reviewData(admin),
  ])
  const photos = { ...(admin ? webPhotos : archive.photos) }
  const uploadedPhotoIds = []
  for (const { id, caption } of rows) {
    photos[id] = caption
    uploadedPhotoIds.push(id)
  }
  return {
    ...archive,
    photos,
    ...(admin ? { uploadedPhotoIds } : {}),
    destinations,
    trips,
    reviews,
  }
}

export async function adminCatalogue() {
  return catalogue(true)
}
