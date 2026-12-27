import { NextResponse } from 'next/server'
import { fetchResendReceivedEmail, verifyResendWebhookSignature } from '@/lib/mail/resend'
import { upsertMailMessage } from '@/lib/mail/store'
import { sanitizeEmailHtml, splitDisplayAddress, stripHtmlToText } from '@/lib/mail/utils'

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
    const toEmails = rawTo.map((v) => splitDisplayAddress(v).email).filter(Boolean)
    const ccEmails = fetched?.cc || []
    const rawHtml = fetched?.html || (typeof data.html === 'string' ? data.html : '')
    const bodyHtml = sanitizeEmailHtml(rawHtml)
    const bodyText =
      fetched?.text || (typeof data.text === 'string' ? data.text : stripHtmlToText(bodyHtml))

    const saved = await upsertMailMessage(
      {
        messageIdHeader:
          fetched?.messageIdHeader ||
          (typeof data.message_id === 'string' ? data.message_id : null),
        inReplyTo: fetched?.inReplyTo || null,
        referencesIds: fetched?.referencesIds || [],
        folder: 'inbox',
        direction: 'inbound',
        source: 'resend_inbound',
        fromName,
        fromEmail,
        toEmails,
        ccEmails,
        replyTo: fetched?.replyTo || null,
        subject: fetched?.subject || String(data.subject || '(No subject)'),
        bodyText,
        bodyHtml,
        isRead: false,
        resendId: emailId || null,
        receivedAt: fetched?.createdAt || new Date(),
      },
      fetched?.attachments || [],
    )

    return NextResponse.json({ ok: true, id: saved.id, threadId: saved.threadId })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to store inbound email.' },
      { status: 500 },
    )
  }
}
