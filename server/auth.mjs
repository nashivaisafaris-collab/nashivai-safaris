// Signed HTTP-only session cookie auth for Nashivai Studio (/api/admin/*).
// Auto-unlocked on local Docker dev when ADMIN_PASSWORD is not set; fail-closed on Vercel.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE_NAME = 'nashivai_studio_session'
const SESSION_TTL_SEC = 60 * 60 * 24 * 7 // 7 days

const sha256 = (s) => createHash('sha256').update(String(s)).digest()

export function authRequired() {
  return Boolean(process.env.ADMIN_PASSWORD || process.env.VERCEL)
}

export function passwordConfigured() {
  return typeof process.env.ADMIN_PASSWORD === 'string' && process.env.ADMIN_PASSWORD.trim().length >= 6
}

function signingKey() {
  const secret = process.env.ADMIN_SESSION_SECRET || ''
  if (secret.trim().length >= 16) return sha256(secret.trim())
  return sha256('nashivai-studio-session:' + (process.env.ADMIN_PASSWORD || ''))
}

function signExp(expSec) {
  return createHmac('sha256', signingKey()).update(String(expSec)).digest('hex')
}

export function verifyPassword(candidate) {
  if (!passwordConfigured() || typeof candidate !== 'string') return false
  const expected = sha256(process.env.ADMIN_PASSWORD.trim())
  const actual = sha256(candidate.trim())
  return timingSafeEqual(expected, actual)
}

function parseCookies(header) {
  const out = {}
  if (typeof header !== 'string' || !header) return out
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(val)
  }
  return out
}

export function isAuthenticated(req) {
  if (!authRequired()) return true
  if (!passwordConfigured()) return false
  const token = parseCookies(req.headers?.cookie)[COOKIE_NAME]
  if (!token || !token.includes('.')) return false
  const [expStr, sig] = token.split('.')
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp * 1000 <= Date.now() || !/^[0-9a-f]{64}$/.test(sig)) return false
  const expected = signExp(exp)
  return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'))
}

function isSecureRequest(req) {
  return (
    process.env.VERCEL === '1' ||
    String(req.headers?.['x-forwarded-proto'] || '').includes('https') ||
    Boolean(req.socket?.encrypted)
  )
}

function buildCookie(req, value, maxAge) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ]
  if (isSecureRequest(req)) parts.push('Secure')
  return parts.join('; ')
}

export function authRoutes(app, { hasDatabase }) {
  app.get('/api/admin/auth/status', (req, res) => {
    res.set('Cache-Control', 'no-store')
    res.json({
      authRequired: authRequired(),
      authenticated: isAuthenticated(req),
      passwordConfigured: passwordConfigured(),
      databaseConnected: hasDatabase,
    })
  })

  app.post('/api/admin/auth/login', (req, res) => {
    if (!authRequired()) return res.json({ ok: true })
    if (!passwordConfigured()) {
      return res.status(503).json({
        error: 'ADMIN_PASSWORD is not configured in environment variables yet.',
      })
    }
    const { password } = req.body || {}
    if (!verifyPassword(password)) {
      return res.status(401).json({ error: 'Incorrect Studio password.' })
    }
    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC
    const token = `${exp}.${signExp(exp)}`
    res.setHeader('Set-Cookie', buildCookie(req, token, SESSION_TTL_SEC))
    res.json({ ok: true })
  })

  app.post('/api/admin/auth/logout', (req, res) => {
    res.setHeader('Set-Cookie', buildCookie(req, '', 0))
    res.json({ ok: true })
  })
}

export function requireAdminAuth(req, res, next) {
  if (!req.path.startsWith('/api/admin/')) return next()
  if (req.path.startsWith('/api/admin/auth/')) return next()
  if (!isAuthenticated(req)) {
    return res.status(401).json({ error: 'Studio sign-in required.' })
  }
  next()
}
