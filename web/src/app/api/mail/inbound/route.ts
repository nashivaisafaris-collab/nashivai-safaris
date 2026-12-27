import { after, NextResponse } from 'next/server'
import { fetchResendReceivedEmail, verifyResendWebhookSignature } from '@/lib/mail/resend'
import { isMessageIdDeleted, upsertMailMessage } from '@/lib/mail/store'
import { notifyTeamOfMail } from '@/lib/mail/teamNotifications'
import { sanitizeEmailHtml, splitDisplayAddress, stripHtmlToText } from '@/lib/mail/utils'
import { broadcastAdminEvent } from '@/lib/realtime'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (!(process.env.RESEND_WEBHOOK_SECRET || '').trim()) {
    return NextResponse.json(
      { error: 'Inbound webhook secret is not configured.' },
      { status: 503 },
    )
  }

  const rawBody = await req.text()
  if (!verifyResendWebhookSignature(rawBody, req.headers)) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 })
  }

  let event: { type?: string; data?: Record<string, unknown> }
  try {
    event = JSON.parse(rawBody) as { type?: string; data?: Record<string, unknown> }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 })
  }

  if (event.type !== 'email.received') {
    return NextResponse.json({ ok: true, ignored: event.type || 'unknown' })
  }

  const data = event.data || {}
  const emailId = typeof data.email_id === 'string' ? data.email_id.trim() : ''

  try {
    const fetched = emailId ? await fetchResendReceivedEmail(emailId) : null
    const rawFrom = fetched?.from || String(data.from || '')
    const { name: fromName, email: fromEmail } = splitDisplayAddress(rawFrom)
    const rawTo = fetched?.to?.length
      ? fetched.to
      : Array.isArray(data.to)
        ? data.to.map((t) => String(t))
        : typeof data.to === 'string'
          ? [data.to]
          : []
    const inboundAddr = (process.env.MAIL_INBOUND_ADDRESS || '').trim().toLowerCase()
    const ownEmails = new Set(
      [
        process.env.RESEND_FROM_EMAIL || '',
        process.env.IMAP_USER || '',
        process.env.MAIL_NOTIFY_EMAIL || '',
        'info@nashivaisafaris.com',
      ]
        .map((v) => splitDisplayAddress(v).email)
        .filter(Boolean),
    )

    const ownDisplayEmail =
      splitDisplayAddress(process.env.RESEND_FROM_EMAIL || 'info@nashivaisafaris.com').email ||
      'info@nashivaisafaris.com'
    const rawToEmails = rawTo.map((v) => splitDisplayAddress(v).email).filter(Boolean)
    const rawCcEmails = fetched?.cc || []
    const toWithoutRelay = inboundAddr
      ? rawToEmails.filter((a) => a !== inboundAddr && !/\.resend\.app$/i.test(a))
      : rawToEmails.filter((a) => !/\.resend\.app$/i.test(a))
    const toEmails = toWithoutRelay.length > 0 ? toWithoutRelay : [ownDisplayEmail]
    const ccWithoutRelay = inboundAddr
      ? rawCcEmails.filter((a) => a !== inboundAddr && !/\.resend\.app$/i.test(a))
      : rawCcEmails.filter((a) => !/\.resend\.app$/i.test(a))
    const ccEmails = ccWithoutRelay

    const externalRecipients = toEmails.filter(
      (a) => !ownEmails.has(a) && (!inboundAddr || a !== inboundAddr),
    )
    const isOutboundCopy = Boolean(
      fromEmail && ownEmails.has(fromEmail) && externalRecipients.length > 0,
    )

    const rawHtml = fetched?.html || (typeof data.html === 'string' ? data.html : '')
    const bodyHtml = sanitizeEmailHtml(rawHtml)
    const bodyText =
      fetched?.text || (typeof data.text === 'string' ? data.text : stripHtmlToText(bodyHtml))

    const candidateMsgId =
      fetched?.messageIdHeader ||
      (typeof data.message_id === 'string' ? data.message_id : null)

    if (await isMessageIdDeleted(candidateMsgId)) {
      return NextResponse.json({ ok: true, skipped: 'deleted' })
    }

    const subject = fetched?.subject || String(data.subject || '(No subject)')

    const saved = await upsertMailMessage(
      {
        messageIdHeader: candidateMsgId,
        inReplyTo: fetched?.inReplyTo || null,
        referencesIds: fetched?.referencesIds || [],
        folder: isOutboundCopy ? 'sent' : 'inbox',
        direction: isOutboundCopy ? 'outbound' : 'inbound',
        source: 'resend_inbound',
        fromName,
        fromEmail,
        toEmails,
        ccEmails,
        replyTo: fetched?.replyTo || null,
        subject,
        bodyText,
        bodyHtml,
        isRead: isOutboundCopy,
        resendId: emailId || null,
        receivedAt: fetched?.createdAt || new Date(),
      },
      fetched?.attachments || [],
    )

    after(() =>
      broadcastAdminEvent('mail', { folder: isOutboundCopy ? 'sent' : 'inbox' }),
    )
    if (!isOutboundCopy && fromEmail && !ownEmails.has(fromEmail)) {
      after(() =>
        notifyTeamOfMail({
          threadId: saved.threadId,
          fromName,
          fromEmail,
          subject,
        }),
      )
    }

    return NextResponse.json({ ok: true, id: saved.id, threadId: saved.threadId })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to store inbound email.' },
      { status: 500 },
    )
  }
}
