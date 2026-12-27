import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { isPostgresConfigured } from '@/lib/db'
import type { Enquiry } from '@/lib/types'
import { upsertMailMessage } from './store'
import type { MailAttachmentInput, MailConfigStatus } from './types'
import { escapeHtml, MAX_ATTACHMENT_BYTES, parseAddressList, textToBasicHtml } from './utils'

const RESEND_USER_AGENT = 'Nashivai-Safaris-Admin/1.0'

export function getMailConfigStatus(): MailConfigStatus {
  const fromEmail = (process.env.RESEND_FROM_EMAIL || 'info@nashivaisafaris.com').trim()
  const fromName = (process.env.RESEND_FROM_NAME || 'Nashivai Safaris').trim()
  const inboundAddress = (process.env.MAIL_INBOUND_ADDRESS || '').trim()
  const imapHost = (process.env.IMAP_HOST || 'mail.nashivaisafaris.com').trim()
  const imapPort = Number(process.env.IMAP_PORT || 993) || 993
  const imapUser = (process.env.IMAP_USER || '').trim()

  return {
    resendSendReady: Boolean((process.env.RESEND_API_KEY || '').trim()),
    resendInboundReady: Boolean((process.env.RESEND_WEBHOOK_SECRET || '').trim()),
    imapSyncReady: Boolean(
      imapHost && imapUser && (process.env.IMAP_PASS || '').trim(),
    ),
    fromEmail,
    fromName,
    inboundAddress,
    imapHost,
    imapPort,
    imapUser,
    databaseReady: isPostgresConfigured(),
  }
}

export async function sendMailViaResend(params: {
  to: string[]
  cc?: string[]
  bcc?: string[]
  subject: string
  bodyText: string
  bodyHtml?: string
  replyTo?: string
  inReplyTo?: string | null
  referencesIds?: string[]
  attachments?: MailAttachmentInput[]
}): Promise<{ resendId: string; messageIdHeader: string; fromEmail: string; fromName: string }> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim()
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not configured yet.')
  }

  const fromEmail = (process.env.RESEND_FROM_EMAIL || 'info@nashivaisafaris.com').trim()
  const fromName = (process.env.RESEND_FROM_NAME || 'Nashivai Safaris').trim()
  const domain = fromEmail.split('@')[1] || 'nashivaisafaris.com'
  const messageIdHeader = `<nsh-${Date.now()}-${randomBytes(6).toString('hex')}@${domain}>`

  const headers: Record<string, string> = {
    'Message-ID': messageIdHeader,
  }
  if (params.inReplyTo) headers['In-Reply-To'] = params.inReplyTo
  if (params.referencesIds && params.referencesIds.length > 0) {
    headers.References = params.referencesIds.join(' ')
  }

  const payload: Record<string, unknown> = {
    from: `${fromName} <${fromEmail}>`,
    to: params.to,
    subject: params.subject,
    text: params.bodyText,
    html: params.bodyHtml || textToBasicHtml(params.bodyText),
    headers,
  }
  if (params.cc && params.cc.length > 0) payload.cc = params.cc
  if (params.bcc && params.bcc.length > 0) payload.bcc = params.bcc
  if (params.replyTo) payload.reply_to = params.replyTo
  if (params.attachments && params.attachments.length > 0) {
    payload.attachments = params.attachments.map((att) => ({
      filename: att.filename,
      content: att.content.toString('base64'),
    }))
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': RESEND_USER_AGENT,
    },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify(payload),
  })

  const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string }
  if (!res.ok || !json.id) {
    throw new Error(json.message || `Resend returned HTTP ${res.status}`)
  }

  return {
    resendId: json.id,
    messageIdHeader,
    fromEmail,
    fromName,
  }
}

export function verifyResendWebhookSignature(rawBody: string, headers: Headers): boolean {
  const secretRaw = (process.env.RESEND_WEBHOOK_SECRET || '').trim()
  if (!secretRaw) return false

  const svixId = headers.get('svix-id') || headers.get('webhook-id') || ''
  const svixTimestamp = headers.get('svix-timestamp') || headers.get('webhook-timestamp') || ''
  const svixSignature = headers.get('svix-signature') || headers.get('webhook-signature') || ''
  if (!svixId || !svixTimestamp || !svixSignature) return false

  const tsNum = Number(svixTimestamp)
  if (!Number.isFinite(tsNum) || Math.abs(Date.now() / 1000 - tsNum) > 300) {
    return false
  }

  const secretKey = secretRaw.startsWith('whsec_')
    ? Buffer.from(secretRaw.slice('whsec_'.length), 'base64')
    : Buffer.from(secretRaw, 'utf8')

  const signedPayload = `${svixId}.${svixTimestamp}.${rawBody}`
  const expected = createHmac('sha256', secretKey).update(signedPayload).digest('base64')
  const expectedBuf = Buffer.from(expected, 'utf8')

  const candidates = svixSignature.split(/\s+/).filter(Boolean)
  for (const cand of candidates) {
    const [version, sigValue] = cand.split(',')
    if (version !== 'v1' || !sigValue) continue
    const sigBuf = Buffer.from(sigValue, 'utf8')
    if (sigBuf.length === expectedBuf.length && timingSafeEqual(sigBuf, expectedBuf)) {
      return true
    }
  }
  return false
}

export interface ResendReceivedEmailResult {
  id: string
  from: string
  to: string[]
  cc: string[]
  bcc: string[]
  replyTo: string | null
  subject: string
  text: string
  html: string
  messageIdHeader: string | null
  inReplyTo: string | null
  referencesIds: string[]
  createdAt: string
  attachments: MailAttachmentInput[]
}

export async function fetchResendReceivedEmail(
  emailId: string,
): Promise<ResendReceivedEmailResult | null> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim()
  if (!apiKey || !emailId) return null

  const res = await fetch(`https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'User-Agent': RESEND_USER_AGENT,
    },
    signal: AbortSignal.timeout(12_000),
  })
  if (!res.ok) return null
  const data = (await res.json()) as Record<string, unknown>

  const headersObj =
    data.headers && typeof data.headers === 'object' ? (data.headers as Record<string, unknown>) : {}
  const getHeader = (name: string) => {
    const lower = name.toLowerCase()
    for (const [k, v] of Object.entries(headersObj)) {
      if (k.toLowerCase() === lower && typeof v === 'string') return v.trim()
    }
    return ''
  }

  const refRaw = getHeader('references')
  const referencesIds = refRaw ? refRaw.split(/\s+/).filter(Boolean) : []

  const attachments: MailAttachmentInput[] = []
  const attList = Array.isArray(data.attachments)
    ? (data.attachments as Record<string, unknown>[])
    : []

  if (attList.length > 0) {
    try {
      const listRes = await fetch(
        `https://api.resend.com/emails/receiving/${encodeURIComponent(emailId)}/attachments`,
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'User-Agent': RESEND_USER_AGENT,
          },
          signal: AbortSignal.timeout(12_000),
        },
      )
      if (listRes.ok) {
        const listJson = (await listRes.json()) as { data?: Record<string, unknown>[] }
        for (const item of listJson.data || []) {
          const downloadUrl = typeof item.download_url === 'string' ? item.download_url : ''
          const size = Number(item.size || 0)
          if (!downloadUrl || size > MAX_ATTACHMENT_BYTES) continue
          const fileRes = await fetch(downloadUrl, { signal: AbortSignal.timeout(12_000) })
          if (!fileRes.ok) continue
          const buf = Buffer.from(await fileRes.arrayBuffer())
          if (buf.length > 0 && buf.length <= MAX_ATTACHMENT_BYTES) {
            attachments.push({
              filename: String(item.filename || 'attachment'),
              contentType: String(item.content_type || 'application/octet-stream'),
              content: buf,
            })
          }
        }
      }
    } catch {
      // Non-blocking attachment download
    }
  }

  return {
    id: emailId,
    from: String(data.from || ''),
    to: parseAddressList(data.to as string | string[]),
    cc: parseAddressList(data.cc as string | string[]),
    bcc: parseAddressList(data.bcc as string | string[]),
    replyTo: typeof data.reply_to === 'string' ? data.reply_to : null,
    subject: String(data.subject || '(No subject)'),
    text: String(data.text || ''),
    html: String(data.html || ''),
    messageIdHeader:
      (typeof data.message_id === 'string' ? data.message_id : '') ||
      getHeader('message-id') ||
      null,
    inReplyTo: getHeader('in-reply-to') || null,
    referencesIds,
    createdAt: typeof data.created_at === 'string' ? data.created_at : new Date().toISOString(),
    attachments,
  }
}

export async function sendEnquiryNotificationEmails(enquiry: Enquiry): Promise<void> {
  if (!(process.env.RESEND_API_KEY || '').trim()) return

  const notifyTo = parseAddressList(
    process.env.MAIL_NOTIFY_EMAIL || process.env.RESEND_FROM_EMAIL || 'info@nashivaisafaris.com',
  )
  const guestEmailList = parseAddressList(enquiry.reply)
  const guestEmail = guestEmailList[0] || ''

  const kindLabel = enquiry.kind === 'planner' ? 'Safari Brief' : 'Contact Enquiry'
  const prefs = enquiry.preferences || {}
  const detailLines = [
    `Reference: ${enquiry.refCode}`,
    `Type: ${kindLabel}`,
    `Guest: ${enquiry.name}`,
    `Contact: ${enquiry.reply}`,
    enquiry.packageCode ? `Package: ${enquiry.packageCode}` : '',
    prefs.countries?.length ? `Countries: ${prefs.countries.join(', ')}` : '',
    prefs.month ? `Preferred month: ${prefs.month}` : '',
    prefs.duration ? `Duration: ${prefs.duration}` : '',
    prefs.style ? `Style: ${prefs.style}` : '',
    prefs.budget ? `Budget: ${prefs.budget}` : '',
    enquiry.message ? `\nMessage:\n${enquiry.message}` : '',
  ].filter(Boolean)

  if (notifyTo.length > 0) {
    const ownerSubject = `New ${kindLabel} (${enquiry.refCode}) from ${enquiry.name}`
    const ownerText = `${detailLines.join('\n')}\n\nOpen Admin to reply directly in Mail.`
    const ownerHtml = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:580px;margin:0 auto;padding:24px;background:#FCFBF8;border:1px solid #E5DFD6;border-radius:6px;color:#262421;">
        <p style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#B87352;margin:0 0 6px;">Nashivai Safaris · New ${escapeHtml(kindLabel)}</p>
        <h2 style="font-family:Georgia,serif;font-weight:400;margin:0 0 16px;font-size:24px;color:#1F1D1A;">${escapeHtml(enquiry.name)}</h2>
        <div style="background:#F4F1EC;padding:14px 16px;border-radius:4px;font-size:13.5px;line-height:1.65;">
          ${detailLines.map((l) => `<div>${escapeHtml(l)}</div>`).join('')}
        </div>
        <p style="margin:18px 0 0;font-size:12.5px;color:#635B52;">Reply directly from this email or inside Nashivai Admin Mail.</p>
      </div>`

    try {
      const sentOwner = await sendMailViaResend({
        to: notifyTo,
        subject: ownerSubject,
        bodyText: ownerText,
        bodyHtml: ownerHtml,
        replyTo: guestEmail || undefined,
      })
      await upsertMailMessage({
        messageIdHeader: sentOwner.messageIdHeader,
        folder: 'sent',
        direction: 'outbound',
        source: 'system',
        fromName: sentOwner.fromName,
        fromEmail: sentOwner.fromEmail,
        toEmails: notifyTo,
        subject: ownerSubject,
        bodyText: ownerText,
        bodyHtml: ownerHtml,
        isRead: true,
        enquiryRef: enquiry.refCode,
        resendId: sentOwner.resendId,
      })
    } catch {
      // Non-blocking alert so enquiry creation always succeeds
    }
  }

  if (guestEmail) {
    const firstName = enquiry.name.split(/\s+/)[0] || enquiry.name
    const guestSubject = `Asante, ${firstName}: Your Nashivai Safaris ${kindLabel} (${enquiry.refCode})`
    const guestText = [
      `Hello ${firstName},`,
      '',
      `Asante for reaching out to Nashivai Safaris. Our team in Arusha has received your ${kindLabel.toLowerCase()} (reference ${enquiry.refCode}) and a specialist will reply within 24 hours.`,
      '',
      enquiry.packageCode ? `Requested package: ${enquiry.packageCode}` : '',
      enquiry.message ? `Your note: ${enquiry.message}` : '',
      '',
      'Warm regards,',
      'Nashivai Safaris Team',
      'Arusha, Tanzania',
    ]
      .filter((line) => line !== undefined)
      .join('\n')
    const guestHtml = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:580px;margin:0 auto;padding:28px 24px;background:#FCFBF8;border:1px solid #E5DFD6;border-radius:6px;color:#262421;">
        <p style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#B87352;margin:0 0 8px;">Nashivai Safaris · Arusha, Tanzania</p>
        <h2 style="font-family:Georgia,serif;font-weight:400;margin:0 0 14px;font-size:26px;color:#1F1D1A;">Asante, ${escapeHtml(firstName)}.</h2>
        <p style="font-size:14px;line-height:1.65;color:#46403A;margin:0 0 16px;">
          We have received your ${escapeHtml(kindLabel.toLowerCase())} under reference <strong style="color:#8C4E31;">${escapeHtml(enquiry.refCode)}</strong>. One of our safari specialists in Arusha will reply personally within 24 hours.
        </p>
        <div style="border-top:1px solid #E5DFD6;padding-top:14px;font-size:12.5px;color:#635B52;">
          Reply directly to this email if you would like to add dates, travellers, or special requests.
        </div>
      </div>`

    try {
      const sentGuest = await sendMailViaResend({
        to: [guestEmail],
        subject: guestSubject,
        bodyText: guestText,
        bodyHtml: guestHtml,
      })
      await upsertMailMessage({
        messageIdHeader: sentGuest.messageIdHeader,
        folder: 'sent',
        direction: 'outbound',
        source: 'resend_outbound',
        fromName: sentGuest.fromName,
        fromEmail: sentGuest.fromEmail,
        toEmails: [guestEmail],
        subject: guestSubject,
        bodyText: guestText,
        bodyHtml: guestHtml,
        isRead: true,
        enquiryRef: enquiry.refCode,
        resendId: sentGuest.resendId,
      })
    } catch {
      // Non-blocking guest confirmation
    }
  }
}
