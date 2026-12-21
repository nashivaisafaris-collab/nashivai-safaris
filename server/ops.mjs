// Enquiry workflow, notifications, newsletter management, and live Guest Reviews CRUD.
import { db, invalidateCatalogue } from './db.mjs'

const clean = (s, max, min = 0) =>
  typeof s === 'string' && s.trim().length >= min && s.length <= max && !/[<>\x00-\x1f]/.test(s)
const cleanMulti = (s, max, min = 0) =>
  typeof s === 'string' && s.trim().length >= min && s.length <= max && !/[<>\x00-\x09\x0b-\x1f]/.test(s)
const isUuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)

export function opsRoutes(app) {
  // Update enquiry workflow status, read flag, or specialist notes
  app.patch('/api/admin/enquiries/:id', async (req, res) => {
    const { id } = req.params
    if (!isUuid(id)) return res.sendStatus(400)
    const { status, isRead, adminNotes } = req.body || {}
    const sets = ['updated_at = now()']
    const vals = []
    if (status !== undefined) {
      if (!['new', 'in_progress', 'replied', 'archived'].includes(status)) return res.sendStatus(400)
      vals.push(status)
      sets.push(`status = $${vals.length}`)
    }
    if (isRead !== undefined) {
      if (typeof isRead !== 'boolean') return res.sendStatus(400)
      vals.push(isRead)
      sets.push(`is_read = $${vals.length}`)
    }
    if (adminNotes !== undefined) {
      if (!cleanMulti(adminNotes, 3000, 0)) return res.sendStatus(400)
      vals.push(adminNotes.trim())
      sets.push(`admin_notes = $${vals.length}`)
    }
    if (vals.length === 0) return res.sendStatus(400)
    vals.push(id)
    const result = await db.query(
      `update nashivai.enquiries set ${sets.join(', ')} where id = $${vals.length}
       returning id, ref_code as "refCode", status, is_read as "isRead", admin_notes as "adminNotes", updated_at as "updatedAt"`,
      vals,
    )
    if (!result.rowCount) return res.sendStatus(404)
    res.json(result.rows[0])
  })

  app.delete('/api/admin/enquiries/:id', async (req, res) => {
    const { id } = req.params
    if (!isUuid(id)) return res.sendStatus(400)
    const result = await db.query('delete from nashivai.enquiries where id = $1 returning id', [id])
    res.sendStatus(result.rowCount ? 204 : 404)
  })

  app.post('/api/admin/notifications/mark-read', async (req, res) => {
    await Promise.all([
      db.query('update nashivai.enquiries set is_read = true where is_read = false'),
      db.query('update nashivai.newsletter set is_read = true where is_read = false'),
    ])
    res.json({ ok: true })
  })

  app.patch('/api/admin/newsletter/:email', async (req, res) => {
    const email = decodeURIComponent(req.params.email || '').trim().toLowerCase()
    const { isRead } = req.body || {}
    if (!email || typeof isRead !== 'boolean') return res.sendStatus(400)
    const result = await db.query('update nashivai.newsletter set is_read = $2 where email = $1 returning email', [email, isRead])
    res.sendStatus(result.rowCount ? 200 : 404)
  })

  app.delete('/api/admin/newsletter/:email', async (req, res) => {
    const email = decodeURIComponent(req.params.email || '').trim().toLowerCase()
    if (!email) return res.sendStatus(400)
    const result = await db.query('delete from nashivai.newsletter where email = $1 returning email', [email])
    res.sendStatus(result.rowCount ? 204 : 404)
  })

  // Live Guest Reviews CRUD
  app.post('/api/admin/reviews', async (req, res) => {
    const { guestName, country = '', rating = 5, tripTitle = '', travelDate = '', quote, source = 'Direct', published = true } = req.body || {}
    if (!clean(guestName, 100, 2) || !clean(country, 80, 0) || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        !clean(tripTitle, 140, 0) || !clean(travelDate, 40, 0) || !cleanMulti(quote, 1500, 10) ||
        !clean(source, 60, 1) || typeof published !== 'boolean') {
      return res.sendStatus(400)
    }
    const { rows } = await db.query(
      `insert into nashivai.reviews(guest_name, country, rating, trip_title, travel_date, quote, source, published)
       values ($1,$2,$3,$4,$5,$6,$7,$8)
       returning id, guest_name as "guestName", country, rating, trip_title as "tripTitle",
                 travel_date as "travelDate", quote, source, published, created_at as "createdAt"`,
      [guestName.trim(), country.trim(), rating, tripTitle.trim(), travelDate.trim(), quote.trim(), source.trim(), published],
    )
    invalidateCatalogue()
    res.status(201).json(rows[0])
  })

  app.patch('/api/admin/reviews/:id', async (req, res) => {
    const { id } = req.params
    if (!isUuid(id)) return res.sendStatus(400)
    const { guestName, country = '', rating = 5, tripTitle = '', travelDate = '', quote, source = 'Direct', published = true } = req.body || {}
    if (!clean(guestName, 100, 2) || !clean(country, 80, 0) || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        !clean(tripTitle, 140, 0) || !clean(travelDate, 40, 0) || !cleanMulti(quote, 1500, 10) ||
        !clean(source, 60, 1) || typeof published !== 'boolean') {
      return res.sendStatus(400)
    }
    const { rows, rowCount } = await db.query(
      `update nashivai.reviews
       set guest_name=$2, country=$3, rating=$4, trip_title=$5, travel_date=$6, quote=$7, source=$8, published=$9
       where id=$1
       returning id, guest_name as "guestName", country, rating, trip_title as "tripTitle",
                 travel_date as "travelDate", quote, source, published, created_at as "createdAt"`,
      [id, guestName.trim(), country.trim(), rating, tripTitle.trim(), travelDate.trim(), quote.trim(), source.trim(), published],
    )
    if (!rowCount) return res.sendStatus(404)
    invalidateCatalogue()
    res.json(rows[0])
  })

  app.delete('/api/admin/reviews/:id', async (req, res) => {
    const { id } = req.params
    if (!isUuid(id)) return res.sendStatus(400)
    const result = await db.query('delete from nashivai.reviews where id=$1 returning id', [id])
    if (!result.rowCount) return res.sendStatus(404)
    invalidateCatalogue()
    res.sendStatus(204)
  })
}
