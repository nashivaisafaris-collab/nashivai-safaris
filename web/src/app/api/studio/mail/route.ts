import { after, NextResponse } from 'next/server'
import { renderBrandedEmailHtml } from '@/lib/mail/emailTemplate'
import { appendSentToImap } from '@/lib/mail/imap'
import { getMailConfigStatus, sendMailViaResend } from '@/lib/mail/resend'
import {
  deleteMailMessageOrThread,
  getMailFolderCounts,
  getMailMessageById,
  getMailThreadMessages,
  getRecentUnreadMailThreads,
  listMailThreads,
  markEnquiryRepliedByRef,
  upsertMailMessage,
} from '@/lib/mail/store'
import type { MailAttachmentInput, MailViewFolder } from '@/lib/mail/types'
import {
  buildRfc822Message,
  MAX_ATTACHMENT_BYTES,
  parseAddressList,
} from '@/lib/mail/utils'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const VALID_FOLDERS = new Set<MailViewFolder>([
  'inbox',
  'starred',
  'sent',
  'drafts',
  'archive',
  'trash',
  'all',
])

interface OutboundAttachmentBody {
  filename?: string
  contentType?: string
  base64?: string
}

function decodeAttachments(raw: unknown): MailAttachmentInput[] {
  if (!Array.isArray(raw)) return []
  const out: MailAttachmentInput[] = []
  for (const item of raw as OutboundAttachmentBody[]) {
    if (!item || typeof item.base64 !== 'string' || !item.base64.trim()) continue
    const cleanB64 = item.base64.replace(/^data:[^;]+;base64,/, '').trim()
    const buf = Buffer.from(cleanB64, 'base64')
    if (buf.length === 0 || buf.length > MAX_ATTACHMENT_BYTES) continue
    out.push({
      filename: String(item.filename || 'attachment').slice(0, 180),
      contentType: String(item.contentType || 'application/octet-stream').slice(0, 120),
      content: buf,
    })
  }
  return out
}

export async function GET(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const { searchParams } = new URL(req.url)
    const config = getMailConfigStatus()

    if (searchParams.get('countsOnly') === '1') {
      const [counts, recentUnread] = await Promise.all([
        getMailFolderCounts(),
        getRecentUnreadMailThreads(5),
      ])
      return NextResponse.json({ counts, recentUnread, config })
    }

    const threadId = (searchParams.get('threadId') || '').trim()
    if (threadId) {
      const messages = await getMailThreadMessages(threadId)
      return NextResponse.json({ messages, config })
    }

    const rawFolder = (searchParams.get('folder') || 'inbox').trim().toLowerCase()
    const folder: MailViewFolder = VALID_FOLDERS.has(rawFolder as MailViewFolder)
      ? (rawFolder as MailViewFolder)
      : 'inbox'
    const query = (searchParams.get('q') || '').trim()

    const [threads, counts] = await Promise.all([
      listMailThreads({ folder, query, limit: 100 }),
      getMailFolderCounts(),
    ])
    return NextResponse.json({ threads, counts, config })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load mail.' },
      { status: 500 },
    )
  }
}

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = (await req.json()) as Record<string, unknown>
    const isDraft = Boolean(body.draft)
    const draftId = typeof body.draftId === 'string' && body.draftId.trim() ? body.draftId.trim() : undefined
    const toEmails = parseAddressList(body.to as string | string[])
    const ccEmails = parseAddressList(body.cc as string | string[])
    const bccEmails = parseAddressList(body.bcc as string | string[])
    const subject = typeof body.subject === 'string' ? body.subject.trim() : ''
    const bodyText = typeof body.bodyText === 'string' ? body.bodyText : ''
    const replyToMessageId =
      typeof body.replyToMessageId === 'string' && body.replyToMessageId.trim()
        ? body.replyToMessageId.trim()
        : undefined
    const explicitThreadId =
      typeof body.threadId === 'string' && body.threadId.trim() ? body.threadId.trim() : undefined
    const enquiryRef =
      typeof body.enquiryRef === 'string' && body.enquiryRef.trim()
        ? body.enquiryRef.trim().toUpperCase()
        : null
    const attachments = decodeAttachments(body.attachments)
    const config = getMailConfigStatus()

    if (isDraft) {
      const savedDraft = await upsertMailMessage(
        {
          id: draftId,
          threadId: explicitThreadId,
          folder: 'drafts',
          direction: 'outbound',
          source: 'draft',
          fromName: config.fromName,
          fromEmail: config.fromEmail,
          toEmails,
          ccEmails,
          bccEmails,
          subject: subject || '(No subject)',
          bodyText,
          bodyHtml: renderBrandedEmailHtml({
            bodyText,
            subject: subject || '(No subject)',
            enquiryRef,
          }),
          isRead: true,
          enquiryRef,
          receivedAt: new Date(),
        },
        attachments,
      )
      return NextResponse.json({ ok: true, message: savedDraft })
    }

    if (toEmails.length === 0) {
      return NextResponse.json(
        { error: 'Add at least one valid recipient email address.' },
        { status: 400 },
      )
    }
    if (!bodyText.trim()) {
      return NextResponse.json({ error: 'Write a message before sending.' }, { status: 400 })
    }
    if (!config.resendSendReady) {
      return NextResponse.json(
        { error: 'RESEND_API_KEY is not configured yet. Save as draft or add your Resend key.' },
        { status: 503 },
      )
    }

    let inReplyTo: string | null = null
    let referencesIds: string[] = []
    let resolvedThreadId = explicitThreadId

    if (replyToMessageId) {
      const parent = await getMailMessageById(replyToMessageId)
      if (parent) {
        resolvedThreadId = resolvedThreadId || parent.threadId
        if (parent.messageIdHeader) {
          inReplyTo = parent.messageIdHeader
          referencesIds = Array.from(
            new Set([...parent.referencesIds, parent.messageIdHeader]),
          )
        }
      }
    }

    const finalSubject = subject || '(No subject)'
    const bodyHtml = renderBrandedEmailHtml({
      bodyText,
      subject: finalSubject,
      enquiryRef,
    })

    const sent = await sendMailViaResend({
      to: toEmails,
      cc: ccEmails,
      bcc: bccEmails,
      subject: finalSubject,
      bodyText,
      bodyHtml,
      inReplyTo,
      referencesIds,
      attachments,
    })

    const savedMessage = await upsertMailMessage(
      {
        threadId: resolvedThreadId,
        messageIdHeader: sent.messageIdHeader,
        inReplyTo,
        referencesIds,
        folder: 'sent',
        direction: 'outbound',
        source: 'resend_outbound',
        fromName: sent.fromName,
        fromEmail: sent.fromEmail,
        toEmails,
        ccEmails,
        bccEmails,
        subject: finalSubject,
        bodyText,
        bodyHtml,
        isRead: true,
        enquiryRef,
        resendId: sent.resendId,
        receivedAt: new Date(),
      },
      attachments,
    )

    if (draftId) {
      await deleteMailMessageOrThread({ id: draftId }).catch(() => {})
    }

    // Best-effort mirror to Yatosha Sent folder so replies show on client phones too
    if (config.imapSyncReady) {
      const rawRfc = buildRfc822Message({
        fromName: sent.fromName,
        fromEmail: sent.fromEmail,
        toEmails,
        ccEmails,
        subject: finalSubject,
        bodyText,
        bodyHtml,
        messageIdHeader: sent.messageIdHeader,
        inReplyTo,
        referencesIds,
        attachments,
      })
      after(async () => {
        await appendSentToImap(rawRfc)
      })
    }

    await markEnquiryRepliedByRef(savedMessage.enquiryRef)
    const counts = await getMailFolderCounts()

    return NextResponse.json({ ok: true, message: savedMessage, counts }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to send email.' },
      { status: 500 },
    )
  }
}
