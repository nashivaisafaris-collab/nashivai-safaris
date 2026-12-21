import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { brotliCompressSync, constants as zc, gzipSync } from 'node:zlib'
import express from 'express'
import { authRoutes, requireAdminAuth } from './auth.mjs'
import { contentRoutes, settingsData } from './content.mjs'
import {
  REPO_ROOT,
  adminCatalogue,
  catalogue,
  db,
  getCatalogueCache,
  hasDatabase,
  invalidateCatalogue,
  setCatalogueCache,
} from './db.mjs'
import { guideRoutes } from './guides.mjs'
import { opsRoutes } from './ops.mjs'
import { photographRoutes } from './photographs.mjs'

function sendCompressed(req, res, payload, contentType, allowCompress = true) {
  const buf = Buffer.isBuffer(payload) ? payload : Buffer.from(payload)
  if (contentType) res.type(contentType)
  if (!allowCompress) return res.send(buf)
  res.setHeader('Vary', 'Accept-Encoding')
  const ae = String(req.headers['accept-encoding'] || '')
  if (buf.length >= 1024 && ae.includes('br')) {
    res.setHeader('Content-Encoding', 'br')
    return res.send(brotliCompressSync(buf, { params: { [zc.BROTLI_PARAM_QUALITY]: 4 } }))
  }
  if (buf.length >= 1024 && ae.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip')
    return res.send(gzipSync(buf, { level: 6 }))
  }
  return res.send(buf)
}

function originMatchesRequest(req, allowedOrigins) {
  const origin = req.headers.origin
  if (!origin) return false
  if (allowedOrigins && allowedOrigins.has(origin)) return true
  try {
    const parsed = new URL(origin)
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim()
    if (!reqHost) return false
    return parsed.host.toLowerCase() === reqHost.toLowerCase()
  } catch {
    return false
  }
}

const valid = (s, min, max) =>
  typeof s === 'string' && s.trim().length >= min && s.length <= max && !s.includes('\0')

export function createApiApp({ mode = 'docker' } = {}) {
  const app = express()
  const isVercel = mode === 'vercel'
  const port = Number(process.env.NASHIVAI_API_PORT || process.env.PORT || 5174)
  const webPort = Number(process.env.NASHIVAI_WEB_PORT || 5173)
  const extraHosts = (process.env.NASHIVAI_ALLOWED_HOSTS || '').split(',').map((s) => s.trim()).filter(Boolean)
  const extraOrigins = (process.env.NASHIVAI_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)

  const hosts = new Set([
    'localhost:' + port,
    '127.0.0.1:' + port,
    'api:' + port,
    'localhost:' + webPort,
    '127.0.0.1:' + webPort,
    ...extraHosts,
  ])
  const allowedOrigins = new Set([
    'http://localhost:' + webPort,
    'http://127.0.0.1:' + webPort,
    'http://localhost:' + port,
    'http://127.0.0.1:' + port,
    ...extraOrigins,
  ])

  app.disable('x-powered-by')

  app.use((req, res, next) => {
    if (!isVercel && !hosts.has(req.headers.host)) return res.sendStatus(403)
    if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
      const originOk = isVercel
        ? originMatchesRequest(req, allowedOrigins)
        : Boolean(req.headers.origin && allowedOrigins.has(req.headers.origin))
      const jsonOk = req.method === 'DELETE' || req.is('application/json') || req.headers['content-length'] === '0'
      if (!originOk || !jsonOk) return res.sendStatus(403)
    }
    const isAdmin = req.path === '/admin' || req.path.startsWith('/admin/')
    const csp = isAdmin
      ? "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
      : "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': csp,
    })
    next()
  })

  // Studio auth gate protects all /api/admin/* endpoints except /api/admin/auth/*
  app.use(requireAdminAuth)

  // Block DB writes cleanly with 503 if DATABASE_URL has not been attached yet
  app.use((req, res, next) => {
    if (hasDatabase) return next()
    if (req.path.startsWith('/api/admin/auth/')) return next()
    if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
      return res.status(503).json({
        error: 'Database not connected yet. Attach a PostgreSQL database (DATABASE_URL) in Vercel to save changes.',
      })
    }
    next()
  })

  photographRoutes(app)
  app.use(
    [
      '/api/admin/package-content',
      '/api/admin/packages',
      '/api/admin/settings/faq',
      '/api/admin/settings/articles',
      '/api/admin/settings/policies',
      '/api/admin/itinerary',
    ],
    express.json({ limit: '96kb' }),
  )
  app.use(express.json({ limit: '16kb' }))

  authRoutes(app, { hasDatabase })
  guideRoutes(app)
  contentRoutes(app)
  opsRoutes(app)

  app.get('/api/health', async (req, res) => {
    if (hasDatabase) {
      await db.query('select 1 from nashivai.packages limit 1')
      return res.json({ status: 'ok', database: 'connected' })
    }
    res.json({ status: 'ok', database: 'unconfigured' })
  })

  app.get('/api/catalogue', async (req, res) => {
    const { version, payload } = getCatalogueCache()
    const etag = `"cat-${version}"`
    res.set('Cache-Control', 'no-cache')
    res.set('ETag', etag)
    if (req.headers['if-none-match'] === etag && payload) return res.sendStatus(304)
    let json = payload
    if (!json) {
      const [data, content] = await Promise.all([catalogue(), settingsData()])
      json = JSON.stringify({ ...data, ...content })
      setCatalogueCache(version, json)
    }
    sendCompressed(req, res, json, 'application/json', !isVercel)
  })

  app.get('/api/admin/data', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const [data, content, enquiriesRes, newsletterRes] = await Promise.all([
      adminCatalogue(),
      settingsData(),
      hasDatabase
        ? db.query(
            `select id, ref_code as "refCode", submitted_at, kind, package_code, name, reply, message,
                    preferences, status, is_read as "isRead", admin_notes as "adminNotes", updated_at as "updatedAt"
             from nashivai.enquiries order by submitted_at desc limit 150`,
          )
        : Promise.resolve({ rows: [] }),
      hasDatabase
        ? db.query(
            `select email, name, requested_at, is_read as "isRead"
             from nashivai.newsletter order by requested_at desc limit 150`,
          )
        : Promise.resolve({ rows: [] }),
    ])
    const json = JSON.stringify({
      ...data,
      ...content,
      databaseConnected: hasDatabase,
      enquiries: enquiriesRes.rows,
      newsletter: newsletterRes.rows,
    })
    sendCompressed(req, res, json, 'application/json', !isVercel)
  })

  app.patch('/api/admin/packages/:code', async (req, res) => {
    const code = String(req.params.code || '').toUpperCase()
    const status = req.body?.status
    if (!/^[A-Z]\d{2}$/.test(code) || !['draft', 'published', 'retired'].includes(status)) {
      return res.sendStatus(400)
    }
    const result = await db.query('update nashivai.packages set status=$1 where code=$2 returning code, status', [
      status,
      code,
    ])
    if (!result.rowCount) return res.sendStatus(404)
    invalidateCatalogue()
    res.json(result.rows[0])
  })

  app.post('/api/newsletter', async (req, res) => {
    const { email, name } = req.body || {}
    if (!valid(name, 1, 120) || !valid(email, 5, 254) || !/^\S+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return res.sendStatus(400)
    }
    await db.query(
      'insert into nashivai.newsletter (email, name, is_read) values ($1, $2, false) on conflict (email) do update set name = excluded.name',
      [email.trim().toLowerCase(), name.trim()],
    )
    res.status(200).json({ ok: true })
  })

  app.post('/api/enquiries', async (req, res) => {
    const { name, reply, note = '', kind, trip = '', places = [], style, month, group, duration, budget } = req.body || {}
    if (
      !['contact', 'planner'].includes(kind) ||
      !valid(name, 1, 120) ||
      !valid(reply, 3, 200) ||
      !valid(note, 0, 3000)
    )
      return res.sendStatus(400)
    let preferences = {}
    let code = null
    if (kind === 'planner') {
      const { countries = [], adults, children, dateMode, startDate, endDate } = req.body
      if (
        !Array.isArray(places) || places.length > 100 ||
        !Array.isArray(countries) || countries.length > 20 ||
        ![...countries, ...places, style, month, group, duration, budget].every((s) => valid(s, 1, 180)) ||
        (adults !== undefined && (!Number.isInteger(adults) || adults < 1 || adults > 12)) ||
        (children !== undefined && (!Number.isInteger(children) || children < 0 || children > 8)) ||
        !valid(trip, 0, 8)
      )
        return res.sendStatus(400)
      preferences = { countries, places, style, month, group, adults, children, duration, budget }
      if (dateMode === 'exact') {
        const isoDate = (value) => valid(value, 10, 10) && /^\d{4}-\d{2}-\d{2}$/.test(value)
        if (!isoDate(startDate) || (endDate && (!isoDate(endDate) || endDate < startDate))) return res.sendStatus(400)
        preferences.arrival = startDate
        if (endDate) preferences.departure = endDate
      }
      code = trip || null
    }
    const refCode = 'NSH-' + randomBytes(3).toString('hex').toUpperCase()
    const { rows } = await db.query(
      `insert into nashivai.enquiries(ref_code, kind, name, reply, message, package_code, preferences, status, is_read)
       values ($1,$2,$3,$4,$5,$6,$7,'new',false) returning id, ref_code as "refCode"`,
      [refCode, kind, name.trim(), reply.trim(), note.trim(), code, preferences],
    )
    res.status(201).json(rows[0])
  })

  if (!isVercel) {
    // Serve pre-compressed .br / .gz static assets automatically for JS, CSS, JSON
    const MIME = {
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
    }
    const publicRoot = resolve(REPO_ROOT, 'public')
    const adminRoot = resolve(REPO_ROOT, 'public/admin-app')

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      const ext = extname(req.path)
      if (!MIME[ext]) return next()
      const isAdminAsset = req.path.startsWith('/admin/_next/')
      const relPath = isAdminAsset ? req.path.slice('/admin'.length) : req.path
      const baseDir = isAdminAsset ? adminRoot : publicRoot
      const safePath = resolve(baseDir, '.' + relPath)
      if (!safePath.startsWith(baseDir)) return next()
      const ae = String(req.headers['accept-encoding'] || '')
      const enc = ae.includes('br') && existsSync(safePath + '.br')
        ? 'br'
        : ae.includes('gzip') && existsSync(safePath + '.gz')
          ? 'gzip'
          : ''
      if (!enc) return next()
      res.setHeader('Content-Encoding', enc)
      res.setHeader('Vary', 'Accept-Encoding')
      res.setHeader('Content-Type', MIME[ext])
      if (req.path.startsWith('/admin/_next/static/')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      } else {
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000')
      }
      res.sendFile(safePath + '.' + enc)
    })

    const LEGACY_ADMIN_MAP = {
      itineraries: 'packages',
      lodging: 'hubs',
      activities: 'hubs',
      feedback: 'website',
      files: 'website',
      translations: 'website',
      seo: 'website',
    }
    app.get(/^\/admin\/?$/, (req, res) => res.redirect(302, '/admin/dashboard'))
    app.get(/^\/admin\/([a-zA-Z0-9-]+)$/, (req, res, next) => {
      const seg = req.params[0]
      if (LEGACY_ADMIN_MAP[seg]) return res.redirect(302, '/admin/' + LEGACY_ADMIN_MAP[seg])
      const pageFile = resolve(adminRoot, seg + '.html')
      if (pageFile.startsWith(adminRoot) && existsSync(pageFile)) {
        res.setHeader('Cache-Control', 'no-cache')
        return res.sendFile(pageFile)
      }
      next()
    })

    app.use(
      '/admin',
      express.static(adminRoot, {
        index: 'index.html',
        extensions: ['html'],
        redirect: false,
        setHeaders(res, filePath) {
          const p = filePath.replace(/\\/g, '/')
          if (p.includes('/_next/static/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
          } else {
            res.setHeader('Cache-Control', 'no-cache')
          }
        },
      }),
    )

    app.use(
      express.static(publicRoot, {
        index: false,
        redirect: false,
        setHeaders(res, filePath) {
          const p = filePath.replace(/\\/g, '/')
          if (p.includes('/assets/') || p.includes('/media/')) {
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000')
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600')
          }
        },
      }),
    )

    app.get(/^\/admin\/[a-zA-Z0-9-]+$/, (req, res) => {
      res.setHeader('Cache-Control', 'no-cache')
      res.sendFile(resolve(adminRoot, 'dashboard.html'))
    })
  }

  app.use((err, req, res, next) => {
    console.error(err.code || err.name)
    res.sendStatus(err.status || (err.code === '23503' ? 400 : 500))
  })

  return app
}
