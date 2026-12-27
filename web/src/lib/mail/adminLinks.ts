export function getAdminBaseUrl(): string {
  const explicit = (process.env.ADMIN_PUBLIC_URL || '').trim().replace(/\/+$/, '')
  if (explicit) return explicit
  if (process.env.VERCEL === '1' || process.env.ENABLE_ADMIN_SUBDOMAIN === '1') {
    const host = (process.env.NEXT_PUBLIC_ADMIN_HOST || 'admin.nashivaisafaris.com').trim()
    return `https://${host}`
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:5173')
    .trim()
    .replace(/\/+$/, '')
  return `${site}/admin`
}

export function buildAdminLink(params?: Record<string, string>): string {
  const base = getAdminBaseUrl()
  if (!params || Object.keys(params).length === 0) return base
  const qs = new URLSearchParams(params).toString()
  return qs ? `${base}?${qs}` : base
}
