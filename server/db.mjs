import pg from 'pg'
import { readFileSync, readdirSync } from 'node:fs'

export const db = new pg.Pool({
  host: process.env.NASHIVAI_DB_HOST || '127.0.0.1',
  port: Number(process.env.NASHIVAI_DB_PORT || 55432),
  database: 'nashivai',
  user: 'nashivai',
  password: readFileSync(process.env.NASHIVAI_PASSWORD_FILE || '.local/password', 'utf8').trim(),
  max: 6,
  connectionTimeoutMillis: 4000,
})

export const archive = JSON.parse(readFileSync('database/archive.json', 'utf8'))
archive.credits = JSON.parse(readFileSync('database/photography.json', 'utf8'))
for (const [id, image] of Object.entries(archive.credits)) archive.photos[id] = image.caption

const assets = new Set(readdirSync('public/assets'))
export const webPhotos = Object.fromEntries(
  Object.entries(archive.photos).filter(([id]) => assets.has(id + '.webp')),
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
