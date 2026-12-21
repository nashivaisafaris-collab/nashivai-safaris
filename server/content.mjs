// Admin-editable site content: packages, itinerary days, hubs, articles, contact, policies, hero & FAQ.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { REPO_ROOT, archive, db, hasDatabase, invalidateCatalogue, webPhotos } from './db.mjs'

const faqDefaults = JSON.parse(readFileSync(resolve(REPO_ROOT, 'database/faq.json'), 'utf8'))
const hubDefaults = JSON.parse(readFileSync(resolve(REPO_ROOT, 'database/hubs.json'), 'utf8'))
const countryIds = ['tanzania', 'kenya', 'rwanda', 'uganda', 'botswana', 'south-africa']

const clean = (s, max, min = 0) =>
  typeof s === 'string' && s.trim().length >= min && s.length <= max && !/[<>\x00-\x1f]/.test(s)
const cleanMulti = (s, max, min = 0) =>
  typeof s === 'string' && s.trim().length >= min && s.length <= max && !/[<>\x00-\x09\x0b-\x1f]/.test(s)
const list = (a, maxItems, maxLength) =>
  Array.isArray(a) && a.length <= maxItems && a.every((s) => clean(s, maxLength, 1))

async function validPhoto(pic) {
  if (!Number.isInteger(pic) || pic < 1 || pic > 999999999) return false
  if (Object.hasOwn(webPhotos, pic)) return true
  return (await db.query('select 1 from nashivai.photographs where id=$1', [pic])).rowCount > 0
}

export const contactDefaults = {
  phone: '+255 766 531 943',
  officePhone: '+255 747 746 327',
  whatsapp: '255766531943',
  email: 'info@nashivaisafaris.com',
  address: 'AICC, East Africa Road, Arusha, Tanzania',
  usOffice: 'Puyallup, Washington',
  usPhone: '+1 (253) 651-2946',
  instagram: 'https://www.instagram.com/nashivaisafaris',
  linkedin: 'https://www.linkedin.com/company/nashivaisafaris/',
  tripadvisor: 'https://www.tripadvisor.com/Attraction_Review-g297913-d33863728-Reviews-Nashivai_Safaris-Arusha_Arusha_Region.html',
}

const url = (s) => s === '' || (clean(s, 300) && /^https:\/\/[^\s"'`]+$/.test(s))
const contactRules = {
  phone: (s) => /^\+?[0-9 ()-]{6,24}$/.test(s),
  officePhone: (s) => s === '' || /^\+?[0-9 ()-]{6,24}$/.test(s),
  whatsapp: (s) => /^[0-9]{6,15}$/.test(s),
  email: (s) => s.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(s),
  address: (s) => clean(s, 160, 3),
  usOffice: (s) => clean(s, 120),
  usPhone: (s) => s === '' || /^\+?[0-9 ()-]{6,24}$/.test(s),
  instagram: url,
  linkedin: url,
  tripadvisor: url,
}

export const packageFields = ['title', 'pic', 'intro', 'fromPrice', 'bestTime', 'rateIntro', 'highlights', 'includes', 'excludes', 'notes']
function validPackage(body) {
  const { title, pic, intro, fromPrice, bestTime, rateIntro, highlights, includes, excludes, notes } = body
  return clean(title, 140, 3) && Number.isInteger(pic) && clean(intro, 2500) &&
    (fromPrice === null || (Number.isInteger(fromPrice) && fromPrice >= 0 && fromPrice <= 1000000)) &&
    clean(bestTime, 1000) && clean(rateIntro, 1000) &&
    list(highlights, 20, 300) && list(includes, 40, 300) && list(excludes, 40, 300) && list(notes, 30, 600)
}

function mergeHubs(defaults, overrides = {}) {
  return defaults.map((item) => (overrides[item.id] ? { ...item, ...overrides[item.id], id: item.id } : item))
}

export async function settingsData() {
  const rows = hasDatabase
    ? (await db.query('select id, content, revision from nashivai.site_settings')).rows
    : []
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]))
  const items = byId.faq?.content?.items
  const faq = Array.isArray(items) && items.length >= 1 ? items : faqDefaults
  const artOv = byId.articles?.content || {}
  const deletedArts = new Set(Array.isArray(artOv._deleted) ? artOv._deleted : [])
  const baseArticles = archive.articles
    .filter(([id]) => !deletedArts.has(id))
    .map(([id, title, body, pic]) => {
      const ov = artOv[id]
      return ov ? [id, ov.title, ov.body, ov.pic] : [id, title, body, pic]
    })
  const baseIds = new Set(archive.articles.map((a) => a[0]))
  const customArticles = Object.entries(artOv)
    .filter(([id, val]) => /^A\d{2}$/.test(id) && !baseIds.has(id) && !deletedArts.has(id) && val?.title)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, val]) => [id, val.title, val.body, val.pic])
  const articles = [...baseArticles, ...customArticles]
  const polOv = byId.policies?.content || {}
  const policies = Object.fromEntries(Object.entries(hubDefaults.policies).map(([k, v]) => [k, { ...v, ...(polOv[k] || {}) }]))
  const heroSlides = Array.isArray(byId.hero?.content?.slides) && byId.hero.content.slides.length === 4
    ? byId.hero.content.slides
    : hubDefaults.heroSlides

  return {
    settings: {
      contact: { ...contactDefaults, ...(byId.contact?.content || {}) },
      policies,
      heroSlides,
      revisions: {
        contact: byId.contact?.revision || 0,
        faq: byId.faq?.revision || 0,
        stays: byId.stays?.revision || 0,
        experiences: byId.experiences?.revision || 0,
        articles: byId.articles?.revision || 0,
        policies: byId.policies?.revision || 0,
        hero: byId.hero?.revision || 0,
      },
    },
    stays: mergeHubs(hubDefaults.stays, byId.stays?.content),
    experiences: mergeHubs(hubDefaults.experiences, byId.experiences?.content),
    articles,
    faq: faq.map((row) => row.q),
    faqAnswers: faq.map((row) => row.a),
  }
}

async function saveVersioned(table, key, id, content, revision) {
  const result = await db.query(
    `insert into nashivai.${table} (${key}, content) values ($1, $2)
     on conflict (${key}) do update set content = excluded.content, revision = ${table}.revision + 1
     where ${table}.revision = $3 returning revision`,
    [id, content, revision],
  )
  if (result.rows[0]?.revision) invalidateCatalogue()
  return result.rows[0]?.revision
}

export function contentRoutes(app) {
  // Create a brand-new safari package with starter itinerary days
  app.post('/api/admin/packages', async (req, res) => {
    const body = req.body || {}
    const country = String(body.country || 'tanzania')
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const category = typeof body.category === 'string' ? body.category.trim() : ''
    const days = Number(body.days)
    const pic = Number(body.pic)
    const fromPrice = body.fromPrice === null || body.fromPrice === '' || body.fromPrice === undefined ? null : Number(body.fromPrice)
    const intro = typeof body.intro === 'string' ? body.intro.trim() : ''
    const stops = Array.isArray(body.stops) ? body.stops.filter((s) => clean(s, 60, 1)).slice(0, 10) : []
    const status = ['published', 'draft'].includes(body.status) ? body.status : 'published'

    if (!countryIds.includes(country) || !clean(title, 140, 3) || !clean(category, 60, 2) ||
        !Number.isInteger(days) || days < 1 || days > 21 || !(await validPhoto(pic)) ||
        (fromPrice !== null && (!Number.isInteger(fromPrice) || fromPrice < 0 || fromPrice > 1000000)) ||
        !clean(intro, 2500)) {
      return res.sendStatus(400)
    }

    const prefixMap = { tanzania: 'T', kenya: 'K', rwanda: 'R', uganda: 'U', botswana: 'B', 'south-africa': 'S' }
    const prefix = prefixMap[country] || 'T'
    const existing = await db.query('select code from nashivai.packages where code like $1', [prefix + '%'])
    const nums = existing.rows.map((r) => Number(r.code.slice(1))).filter(Number.isFinite)
    const nextNum = (nums.length ? Math.max(...nums) : 0) + 1
    if (nextNum > 99) return res.status(409).json({ error: 'Package code limit reached for country' })
    const code = prefix + String(nextNum).padStart(2, '0')

    const details = {
      country,
      pic,
      style: category,
      intro,
      stops,
      highlights: [],
      includes: [],
      excludes: [],
      notes: [],
      ...(fromPrice !== null ? { fromPrice } : {}),
    }

    const client = await db.connect()
    try {
      await client.query('begin')
      await client.query(
        'insert into nashivai.packages(code, title, category, days, status, details) values ($1,$2,$3,$4,$5,$6)',
        [code, title, category, days, status, details],
      )
      for (let d = 1; d <= days; d++) {
        const heading = d === 1 ? `Day 1: Arrival & safari welcome` : d === days ? `Day ${d}: Final game drive & departure` : `Day ${d}: Full day on safari`
        await client.query(
          'insert into nashivai.itinerary(package_code, position, title, paragraphs) values ($1,$2,$3,$4)',
          [code, d, heading, JSON.stringify([intro || 'Guided safari schedule tailored with your Nashivai specialist.'])],
        )
      }
      await client.query('commit')
      invalidateCatalogue()
      res.status(201).json({ code })
    } catch (err) {
      await client.query('rollback')
      throw err
    } finally {
      client.release()
    }
  })

  app.patch('/api/admin/package-content/:code', async (req, res) => {
    const code = String(req.params.code || '').toUpperCase()
    const body = req.body || {}
    if (!/^[A-Z]\d{2}$/.test(code) || !Number.isInteger(body.revision)) return res.sendStatus(400)
    const exists = await db.query('select 1 from nashivai.packages where code=$1', [code])
    if (!exists.rowCount) return res.sendStatus(404)
    if (body.reset === true) {
      await db.query('delete from nashivai.package_edits where package_code=$1', [code])
      invalidateCatalogue()
      return res.json({ revision: 0 })
    }
    if (!validPackage(body) || !(await validPhoto(body.pic))) return res.sendStatus(400)
    const content = Object.fromEntries(packageFields.map((k) => [k, typeof body[k] === 'string' ? body[k].trim() : body[k]]))
    if (clean(body.type || '', 60, 2)) {
      await db.query('update nashivai.packages set category=$2, title=$3 where code=$1', [code, body.type.trim(), content.title])
    }
    const revision = await saveVersioned('package_edits', 'package_code', code, content, body.revision)
    revision ? res.json({ revision }) : res.sendStatus(409)
  })

  app.patch('/api/admin/itinerary/:code/:day', async (req, res) => {
    const code = String(req.params.code || '').toUpperCase()
    const day = Number(req.params.day)
    const { title, paragraphs } = req.body || {}
    if (!/^[A-Z]\d{2}$/.test(code) || !Number.isInteger(day) || day < 1 || day > 40 ||
        !clean(title, 180, 2) || !list(paragraphs, 20, 2000) || !paragraphs.length) return res.sendStatus(400)
    const result = await db.query(
      'update nashivai.itinerary set title=$3, paragraphs=$4 where package_code=$1 and position=$2 returning position',
      [code, day, title.trim(), JSON.stringify(paragraphs.map((p) => p.trim()))],
    )
    if (result.rowCount) invalidateCatalogue()
    res.sendStatus(result.rowCount ? 200 : 404)
  })

  app.post('/api/admin/itinerary/:code', async (req, res) => {
    const code = String(req.params.code || '').toUpperCase()
    const { title, paragraphs } = req.body || {}
    if (!/^[A-Z]\d{2}$/.test(code) || !clean(title, 180, 2) || !list(paragraphs, 20, 2000) || !paragraphs.length) {
      return res.sendStatus(400)
    }
    const client = await db.connect()
    try {
      await client.query('begin')
      const { rows } = await client.query('select coalesce(max(position), 0) as maxp from nashivai.itinerary where package_code=$1', [code])
      const nextPos = Number(rows[0].maxp) + 1
      if (nextPos > 30) { await client.query('rollback'); return res.sendStatus(400) }
      await client.query(
        'insert into nashivai.itinerary(package_code, position, title, paragraphs) values ($1,$2,$3,$4)',
        [code, nextPos, title.trim(), JSON.stringify(paragraphs.map((p) => p.trim()))],
      )
      await client.query('update nashivai.packages set days=$2 where code=$1', [code, nextPos])
      await client.query('commit')
      invalidateCatalogue()
      res.status(201).json({ position: nextPos })
    } catch (err) {
      await client.query('rollback')
      throw err
    } finally {
      client.release()
    }
  })

  app.delete('/api/admin/itinerary/:code/:day', async (req, res) => {
    const code = String(req.params.code || '').toUpperCase()
    const day = Number(req.params.day)
    if (!/^[A-Z]\d{2}$/.test(code) || !Number.isInteger(day) || day < 1) return res.sendStatus(400)
    const client = await db.connect()
    try {
      await client.query('begin')
      const { rows } = await client.query('select position, title, paragraphs from nashivai.itinerary where package_code=$1 order by position', [code])
      if (rows.length <= 1 || !rows.some((r) => r.position === day)) {
        await client.query('rollback')
        return res.sendStatus(400)
      }
      const remaining = rows.filter((r) => r.position !== day)
      await client.query('delete from nashivai.journey_notes where package_code=$1 and position=$2', [code, day])
      await client.query('delete from nashivai.itinerary where package_code=$1', [code])
      for (const [idx, row] of remaining.entries()) {
        await client.query(
          'insert into nashivai.itinerary(package_code, position, title, paragraphs) values ($1,$2,$3,$4)',
          [code, idx + 1, row.title, JSON.stringify(row.paragraphs)],
        )
      }
      await client.query('update nashivai.packages set days=$2 where code=$1', [code, remaining.length])
      await client.query('commit')
      invalidateCatalogue()
      res.sendStatus(204)
    } catch (err) {
      await client.query('rollback')
      throw err
    } finally {
      client.release()
    }
  })

  app.patch('/api/admin/settings/hubs/:kind/:id', async (req, res) => {
    const { kind, id } = req.params
    if (!['stays', 'experiences'].includes(kind)) return res.sendStatus(400)
    if (!hubDefaults[kind].some((h) => h.id === id)) return res.sendStatus(404)
    const { name, pic, region, summary, notes, linkedTrips, revision } = req.body || {}
    if (!Number.isInteger(revision) || !clean(name, 80, 2) || !clean(region, 80, 2) ||
        !clean(summary, 550, 3) || !clean(notes, 1200, 3) || !Array.isArray(linkedTrips) ||
        linkedTrips.length > 40 || linkedTrips.some((c) => typeof c !== 'string' || !/^[A-Z]\d{2}$/.test(c)) ||
        !(await validPhoto(pic))) return res.sendStatus(400)
    const found = await db.query('select code from nashivai.packages where code=any($1::text[])', [linkedTrips])
    if (found.rowCount !== new Set(linkedTrips).size) return res.sendStatus(400)
    const cur = (await db.query('select content from nashivai.site_settings where id=$1', [kind])).rows[0]?.content || {}
    const nextContent = {
      ...cur,
      [id]: { name: name.trim(), pic, region: region.trim(), summary: summary.trim(), notes: notes.trim(), linkedTrips },
    }
    const next = await saveVersioned('site_settings', 'id', kind, nextContent, revision)
    next ? res.json({ revision: next }) : res.sendStatus(409)
  })

  app.post('/api/admin/settings/articles', async (req, res) => {
    const { title, body, pic, revision } = req.body || {}
    if (!Number.isInteger(revision) || !clean(title, 160, 3) || !cleanMulti(body, 15000, 10) ||
        !(await validPhoto(pic))) return res.sendStatus(400)
    const cur = (await db.query("select content from nashivai.site_settings where id='articles'")).rows[0]?.content || {}
    const existingNums = [
      ...archive.articles.map((a) => Number(a[0].slice(1))),
      ...Object.keys(cur).filter((k) => /^A\d{2}$/.test(k)).map((k) => Number(k.slice(1))),
    ].filter(Number.isFinite)
    const nextNum = (existingNums.length ? Math.max(...existingNums) : 0) + 1
    if (nextNum > 99) return res.sendStatus(409)
    const id = 'A' + String(nextNum).padStart(2, '0')
    const next = await saveVersioned('site_settings', 'id', 'articles', { ...cur, [id]: { title: title.trim(), body: body.trim(), pic } }, revision)
    next ? res.status(201).json({ id, revision: next }) : res.sendStatus(409)
  })

  app.patch('/api/admin/settings/articles/:id', async (req, res) => {
    const id = String(req.params.id || '').toUpperCase()
    if (!/^A\d{2}$/.test(id)) return res.sendStatus(400)
    const { title, body, pic, revision } = req.body || {}
    if (!Number.isInteger(revision) || !clean(title, 160, 3) || !cleanMulti(body, 15000, 10) ||
        !(await validPhoto(pic))) return res.sendStatus(400)
    const cur = (await db.query("select content from nashivai.site_settings where id='articles'")).rows[0]?.content || {}
    if (!archive.articles.some((a) => a[0] === id) && !cur[id]) return res.sendStatus(404)
    const next = await saveVersioned('site_settings', 'id', 'articles', { ...cur, [id]: { title: title.trim(), body: body.trim(), pic } }, revision)
    next ? res.json({ revision: next }) : res.sendStatus(409)
  })

  app.delete('/api/admin/settings/articles/:id', async (req, res) => {
    const id = String(req.params.id || '').toUpperCase()
    if (!/^A\d{2}$/.test(id)) return res.sendStatus(400)
    const row = (await db.query("select content, revision from nashivai.site_settings where id='articles'")).rows[0]
    const cur = row?.content || {}
    const rev = row?.revision || 0
    const nextCur = { ...cur }
    delete nextCur[id]
    const deleted = new Set(Array.isArray(cur._deleted) ? cur._deleted : [])
    deleted.add(id)
    nextCur._deleted = [...deleted]
    const next = await saveVersioned('site_settings', 'id', 'articles', nextCur, rev)
    next ? res.json({ revision: next }) : res.sendStatus(409)
  })

  app.patch('/api/admin/settings/policies', async (req, res) => {
    const { policies, revision } = req.body || {}
    if (!Number.isInteger(revision) || !policies || typeof policies !== 'object') return res.sendStatus(400)
    const content = {}
    for (const key of Object.keys(hubDefaults.policies)) {
      const p = policies[key]
      if (!p || !clean(p.title, 100, 2) || !clean(p.heading1, 100, 2) || !clean(p.body1, 2000, 3) ||
          !clean(p.heading2, 100, 2) || !clean(p.body2, 2000, 3)) return res.sendStatus(400)
      content[key] = { title: p.title.trim(), heading1: p.heading1.trim(), body1: p.body1.trim(), heading2: p.heading2.trim(), body2: p.body2.trim() }
    }
    const next = await saveVersioned('site_settings', 'id', 'policies', content, revision)
    next ? res.json({ revision: next }) : res.sendStatus(409)
  })

  app.patch('/api/admin/settings/hero', async (req, res) => {
    const { slides, revision } = req.body || {}
    if (!Number.isInteger(revision) || !Array.isArray(slides) || slides.length !== 4) return res.sendStatus(400)
    for (const s of slides) {
      if (!s || !clean(s.kicker, 60, 2) || !cleanMulti(s.headline, 120, 3) || !clean(s.description, 320, 5) ||
          !(await validPhoto(s.pic))) return res.sendStatus(400)
    }
    const cleanSlides = slides.map((s) => ({ pic: s.pic, kicker: s.kicker.trim(), headline: s.headline.trim(), description: s.description.trim() }))
    const next = await saveVersioned('site_settings', 'id', 'hero', { slides: cleanSlides }, revision)
    next ? res.json({ revision: next }) : res.sendStatus(409)
  })

  app.patch('/api/admin/settings/contact', async (req, res) => {
    const body = req.body || {}
    if (!Number.isInteger(body.revision)) return res.sendStatus(400)
    const content = {}
    for (const [key, rule] of Object.entries(contactRules)) {
      const value = typeof body[key] === 'string' ? body[key].trim() : null
      if (value === null || !rule(value)) return res.sendStatus(400)
      content[key] = value
    }
    const revision = await saveVersioned('site_settings', 'id', 'contact', content, body.revision)
    revision ? res.json({ revision }) : res.sendStatus(409)
  })

  app.patch('/api/admin/settings/faq', async (req, res) => {
    const { items, revision } = req.body || {}
    if (!Number.isInteger(revision) || !Array.isArray(items) || items.length < 1 || items.length > 60) return res.sendStatus(400)
    const ok = items.every((row) => row && clean(row.q, 200, 3) && clean(row.a, 1500, 3))
    if (!ok) return res.sendStatus(400)
    const content = { items: items.map((row) => ({ q: row.q.trim(), a: row.a.trim() })) }
    const next = await saveVersioned('site_settings', 'id', 'faq', content, revision)
    next ? res.json({ revision: next }) : res.sendStatus(409)
  })
}
