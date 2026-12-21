import { db, invalidateCatalogue, webPhotos } from './db.mjs'

const text = (s, max, min = 1) =>
  typeof s === 'string' && s.trim().length >= min && s.length <= max && !/[<>\x00-\x1f]/.test(s)

const countryIds = ['tanzania', 'kenya', 'rwanda', 'uganda', 'botswana', 'south-africa']
// Map points must fall inside the Africa map frame (public/assets/africa-map.json).
const validPoint = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= -38 && lat <= 38 && lng >= -26 && lng <= 60

async function validPhoto(value) {
  if (!Number.isInteger(value) || value < 1 || value > 999999999) return false
  if (Object.hasOwn(webPhotos, value)) return true
  return (await db.query('select id from nashivai.photographs where id=$1', [value])).rowCount > 0
}

async function saveGuide(req, res) {
  const creating = req.method === 'POST'
  const { name, pic, country, region, summary, notes, linkedTrips, revision, months, lat, lng } = req.body || {}
  const id = creating && typeof name === 'string'
    ? 'visit-' + name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : req.params.id
  if (!id || id === 'visit-' || !text(name, 80) || !countryIds.includes(country) ||
      !(await validPhoto(pic)) || !text(region, 90) || !text(summary, 550) || !text(notes, 1200) ||
      !Array.isArray(linkedTrips) || linkedTrips.length > 80 ||
      (!creating && !Number.isInteger(revision))) return res.sendStatus(400)

  const isCountry = countryIds.includes(id)
  const content = { name: name.trim(), pic, country, region, summary, notes, linkedTrips }
  const codes = new Set(linkedTrips)
  const hasPoint = lat !== undefined && lat !== null
  if (!isCountry) {
    if (hasPoint && !validPoint(lat, lng)) return res.sendStatus(400)
    if (hasPoint) {
      content.lat = Math.round(lat * 10000) / 10000
      content.lng = Math.round(lng * 10000) / 10000
    } else if (creating) return res.sendStatus(400)
    else {
      const { rows: [existing] } = await db.query('select content from nashivai.guides where id=$1', [id])
      if (existing && validPoint(existing.content.lat, existing.content.lng)) {
        content.lat = existing.content.lat
        content.lng = existing.content.lng
      }
    }
  }
  if (isCountry) {
    if (country !== id || !Array.isArray(months) || months.length !== 12) return res.sendStatus(400)
    const { rows: [existing] } = await db.query('select content from nashivai.guides where id=$1', [id])
    if (!existing) return res.sendStatus(404)
    content.flag = existing.content.flag
    content.area = existing.content.area
    content.highlight = region
    content.months = []
    for (const row of months) {
      if (!row || !text(row.tip, 240) || !text(row.heading, 100) || !text(row.description, 300) ||
          !Array.isArray(row.routes) || row.routes.length > 4) return res.sendStatus(400)
      row.routes.forEach((code) => codes.add(code))
      if (!text(row.tag, 24) || !['peak', 'green', 'good', 'great'].includes(row.tone)) return res.sendStatus(400)
      content.months.push({ tag: row.tag, tone: row.tone, tip: row.tip, heading: row.heading,
        description: row.description, routes: row.routes })
    }
  }
  if ([...codes].some((code) => typeof code !== 'string' || !/^[A-Z]\d{2}$/.test(code))) return res.sendStatus(400)
  const found = await db.query('select code from nashivai.packages where code=any($1::text[])', [[...codes]])
  if (found.rowCount !== codes.size) return res.sendStatus(400)
  const result = creating
    ? await db.query('insert into nashivai.guides (id,content) values ($1,$2) on conflict do nothing returning id', [id, content])
    : await db.query('update nashivai.guides set content=$2, revision=revision+1 where id=$1 and revision=$3 returning id', [id, content, revision])
  if (!result.rowCount) return res.sendStatus(409)
  invalidateCatalogue()
  res.status(creating ? 201 : 200).json({ id })
}

export function guideRoutes(app) {
  app.post('/api/admin/guides', saveGuide)
  app.patch('/api/admin/guides/:id', saveGuide)

  app.delete('/api/admin/guides/:id', async (req, res) => {
    const id = String(req.params.id || '')
    if (!id || countryIds.includes(id) || !/^[a-z0-9-]+$/.test(id)) return res.sendStatus(400)
    const result = await db.query('delete from nashivai.guides where id=$1 returning id', [id])
    if (!result.rowCount) return res.sendStatus(404)
    invalidateCatalogue()
    res.sendStatus(204)
  })

  app.patch('/api/admin/journeys/:code/:day', async (req, res) => {
    const { code, day } = req.params
    const { stay, transfer, style, pic, area } = req.body || {}
    if (!/^[A-Z]\d{2}$/.test(code) || !/^[1-9]\d?$/.test(day) || !text(stay, 180, 0) ||
        !text(transfer, 120, 0) || !text(style, 80, 0) || !text(area, 90, 0) ||
        (pic !== null && !(await validPhoto(pic)))) return res.sendStatus(400)
    const result = await db.query(
      `insert into nashivai.journey_notes (package_code,position,content)
       select package_code,position,$3 from nashivai.itinerary where package_code=$1 and position=$2
       on conflict (package_code,position) do update set content=excluded.content`,
      [code, day, { stay, transfer, style, pic, area }])
    if (result.rowCount) invalidateCatalogue()
    res.sendStatus(result.rowCount ? 200 : 404)
  })
}
