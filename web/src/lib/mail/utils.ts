import { randomBytes } from 'node:crypto'

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

export function normalizeMessageId(value: string | null | undefined): string | null {
  if (!value) return null
  const cleaned = String(value).trim().replace(/^<+|>+$/g, '').trim().toLowerCase()
  return cleaned || null
}

export function normalizeSubject(subject: string): string {
  let clean = (subject || '').trim()
  while (/^(re|fwd|fw)\s*:\s*/i.test(clean)) {
    clean = clean.replace(/^(re|fwd|fw)\s*:\s*/i, '').trim()
  }
  return clean.toLowerCase()
}

export function extractEnquiryRef(text: string): string | null {
  if (!text) return null
  const match = text.match(/\bNSH-[A-Z0-9-]{4,}\b/i)
  return match ? match[0].toUpperCase() : null
}

export function sanitizeEmailHtml(html: string): string {
  if (!html) return ''
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, (m) => m)
    .replace(/<(iframe|object|embed|form|base|meta|link)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(iframe|object|embed|input|button|base|meta|link)\b[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*'|javascript:[^\s>]+)/gi, '$1="#"')
}

export function stripHtmlToText(html: string): string {
  if (!html) return ''
  return html
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

export function buildSnippet(text: string, html: string): string {
  const source = (text || stripHtmlToText(html) || '').replace(/\s+/g, ' ').trim()
  if (source.length <= 140) return source
  return `${source.slice(0, 137).trimEnd()}...`
}

export function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function textToBasicHtml(text: string): string {
  const escaped = escapeHtml(text || '').replace(/\r?\n/g, '<br />')
  return `<div style="font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.65;color:#262421;">${escaped}</div>`
}

export function parseAddressList(input: string | string[] | null | undefined): string[] {
  if (!input) return []
  const rawList = Array.isArray(input) ? input : input.split(/[,;]+/)
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of rawList) {
    const trimmed = String(raw || '').trim()
    if (!trimmed) continue
    const angled = trimmed.match(/<([^>]+)>/)
    const candidate = (angled ? angled[1] : trimmed).trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) continue
    if (seen.has(candidate)) continue
    seen.add(candidate)
    out.push(candidate)
  }
  return out
}

export function splitDisplayAddress(raw: string): { name: string; email: string } {
  const trimmed = String(raw || '').trim()
  const match = trimmed.match(/^(.*)<([^>]+)>$/)
  if (match) {
    return {
      name: match[1].trim().replace(/^["']|["']$/g, ''),
      email: match[2].trim().toLowerCase(),
    }
  }
  return { name: '', email: trimmed.toLowerCase() }
}

export function formatHeaderName(value: string): string {
  return value.replace(/[\r\n"<>]+/g, ' ').trim()
}

export function wrapBase64(base64: string): string {
  return base64.replace(/(.{76})/g, '$1\r\n')
}

export function buildRfc822Message(opts: {
  fromName: string
  fromEmail: string
  toEmails: string[]
  ccEmails?: string[]
  subject: string
  bodyText: string
  bodyHtml?: string
  messageIdHeader: string
  inReplyTo?: string | null
  referencesIds?: string[]
  attachments?: { filename: string; contentType: string; content: Buffer }[]
}): Buffer {
  const safeFromName = formatHeaderName(opts.fromName || 'Nashivai Safaris')
  const fromHeader = `"${safeFromName}" <${opts.fromEmail}>`
  const dateHeader = new Date().toUTCString()
  const safeSubject = opts.subject.replace(/[\r\n]+/g, ' ').trim()
  const headers: string[] = [
    `From: ${fromHeader}`,
    `To: ${opts.toEmails.join(', ')}`,
    ...(opts.ccEmails && opts.ccEmails.length > 0 ? [`Cc: ${opts.ccEmails.join(', ')}`] : []),
    `Subject: ${safeSubject}`,
    `Date: ${dateHeader}`,
    `Message-ID: ${opts.messageIdHeader}`,
    ...(opts.inReplyTo ? [`In-Reply-To: ${opts.inReplyTo}`] : []),
    ...(opts.referencesIds && opts.referencesIds.length > 0
      ? [`References: ${opts.referencesIds.join(' ')}`]
      : []),
    'MIME-Version: 1.0',
  ]

  const html = opts.bodyHtml || textToBasicHtml(opts.bodyText)
  const attachments = opts.attachments || []

  if (attachments.length === 0) {
    const altBoundary = `=_alt_${randomBytes(8).toString('hex')}`
    headers.push(`Content-Type: multipart/alternative; boundary="${altBoundary}"`)
    const body = [
      `--${altBoundary}`,
      'Content-Type: text/plain; charset="utf-8"',
      'Content-Transfer-Encoding: base64',
      '',
      wrapBase64(Buffer.from(opts.bodyText || '', 'utf8').toString('base64')),
      `--${altBoundary}`,
      'Content-Type: text/html; charset="utf-8"',
      'Content-Transfer-Encoding: base64',
      '',
      wrapBase64(Buffer.from(html, 'utf8').toString('base64')),
      `--${altBoundary}--`,
      '',
    ].join('\r\n')
    return Buffer.from(`${headers.join('\r\n')}\r\n\r\n${body}`, 'utf8')
  }

  const mixedBoundary = `=_mix_${randomBytes(8).toString('hex')}`
  const altBoundary = `=_alt_${randomBytes(8).toString('hex')}`
  headers.push(`Content-Type: multipart/mixed; boundary="${mixedBoundary}"`)

  const parts: string[] = [
    `--${mixedBoundary}`,
    `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    '',
    `--${altBoundary}`,
    'Content-Type: text/plain; charset="utf-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(Buffer.from(opts.bodyText || '', 'utf8').toString('base64')),
    `--${altBoundary}`,
    'Content-Type: text/html; charset="utf-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(Buffer.from(html, 'utf8').toString('base64')),
    `--${altBoundary}--`,
  ]

  for (const att of attachments) {
    const safeFilename = att.filename.replace(/[\r\n"\\]+/g, '_')
    parts.push(
      `--${mixedBoundary}`,
      `Content-Type: ${att.contentType || 'application/octet-stream'}; name="${safeFilename}"`,
      `Content-Disposition: attachment; filename="${safeFilename}"`,
      'Content-Transfer-Encoding: base64',
      '',
      wrapBase64(att.content.toString('base64')),
    )
  }

  parts.push(`--${mixedBoundary}--`, '')
  return Buffer.from(`${headers.join('\r\n')}\r\n\r\n${parts.join('\r\n')}`, 'utf8')
}

export function getOwnMailboxAddresses(): Set<string> {
  const raw = [
    process.env.RESEND_FROM_EMAIL || '',
    process.env.IMAP_USER || '',
    process.env.MAIL_INBOUND_ADDRESS || '',
    'info@nashivaisafaris.com',
  ]
  const set = new Set<string>()
  for (const item of raw) {
    const email = splitDisplayAddress(item).email.toLowerCase()
    if (email) set.add(email)
  }
  return set
}

export function isOwnMailboxAddress(email: string, own = getOwnMailboxAddresses()): boolean {
  const normalized = splitDisplayAddress(email).email.toLowerCase()
  return Boolean(normalized) && (own.has(normalized) || /\.resend\.app$/i.test(normalized))
}
