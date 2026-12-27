import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'
import { getMaxImapUidForFolder, upsertMailMessage } from './store'
import type { MailAttachmentInput, MailFolder } from './types'
import { MAX_ATTACHMENT_BYTES, sanitizeEmailHtml } from './utils'

declare global {
  var __nashivaiImapLastSyncAt: number | undefined
  var __nashivaiImapSyncInflight: Promise<ImapSyncResult> | null | undefined
}

interface ImapSettings {
  host: string
  port: number
  user: string
  pass: string
}

function getImapSettings(): ImapSettings | null {
  const host = (process.env.IMAP_HOST || 'mail.nashivaisafaris.com').trim()
  const port = Number(process.env.IMAP_PORT || 993) || 993
  const user = (process.env.IMAP_USER || '').trim()
  const pass = (process.env.IMAP_PASS || '').trim()
  if (!host || !user || !pass) return null
  return { host, port, user, pass }
}

function createClient(cfg: ImapSettings): ImapFlow {
  return new ImapFlow({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 993,
    auth: { user: cfg.user, pass: cfg.pass },
    logger: false,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  })
}

async function resolveSentMailboxPath(client: ImapFlow): Promise<string | null> {
  const list = await client.list()
  const special = list.find((mb) => mb.specialUse === '\\Sent')
  if (special) return special.path
  const byName = list.find((mb) => /^(INBOX\.)?Sent(\s|$| Items| Messages)/i.test(mb.path))
  return byName ? byName.path : null
}

function extractAddresses(addrObj: unknown): string[] {
  if (!addrObj) return []
  const items = Array.isArray(addrObj) ? addrObj : [addrObj]
  const out: string[] = []
  for (const item of items) {
    const val = (item as { value?: { address?: string }[] })?.value
    if (!Array.isArray(val)) continue
    for (const v of val) {
      if (v?.address) out.push(v.address.trim().toLowerCase())
    }
  }
  return Array.from(new Set(out))
}

export interface ImapSyncResult {
  configured: boolean
  synced: number
  inboxSynced: number
  sentSynced: number
  skipped?: boolean
  error?: string
}

export async function syncImapMailbox(limitPerFolder = 35): Promise<ImapSyncResult> {
  const cfg = getImapSettings()
  if (!cfg) {
    return {
      configured: false,
      synced: 0,
      inboxSynced: 0,
      sentSynced: 0,
      error: 'IMAP credentials are not configured yet (set IMAP_HOST, IMAP_USER, IMAP_PASS).',
    }
  }

  const client = createClient(cfg)
  let inboxSynced = 0
  let sentSynced = 0

  try {
    await client.connect()
    const sentPath = await resolveSentMailboxPath(client)
    const targets: { path: string; folder: MailFolder; direction: 'inbound' | 'outbound' }[] = [
      { path: 'INBOX', folder: 'inbox', direction: 'inbound' },
      ...(sentPath
        ? [{ path: sentPath, folder: 'sent' as MailFolder, direction: 'outbound' as const }]
        : []),
    ]

    for (const target of targets) {
      const lock = await client.getMailboxLock(target.path)
      try {
        const mailbox = client.mailbox && typeof client.mailbox === 'object' ? client.mailbox : null
        const total = mailbox ? mailbox.exists : 0
        if (!total || total <= 0) continue

        const uidNext = mailbox && typeof mailbox.uidNext === 'number' ? mailbox.uidNext : 0
        const maxUid = await getMaxImapUidForFolder(target.path)
        const isIncremental = maxUid > 0

        if (isIncremental && uidNext > 0 && uidNext <= maxUid + 1) {
          continue
        }

        const range = isIncremental
          ? `${maxUid + 1}:*`
          : `${Math.max(1, total - limitPerFolder + 1)}:${total}`

        const fetchOptions = isIncremental ? { uid: true } : undefined

        for await (const msg of client.fetch(
          range,
          {
            uid: true,
            flags: true,
            source: true,
            internalDate: true,
          },
          fetchOptions,
        )) {
          if (!msg.source) continue
          if (isIncremental && typeof msg.uid === 'number' && msg.uid <= maxUid) continue
          const parsed = await simpleParser(msg.source)
          const fromVal = parsed.from?.value?.[0]
          const fromEmail = (fromVal?.address || '').trim().toLowerCase()
          const fromName = (fromVal?.name || '').trim()
          const toEmails = extractAddresses(parsed.to)
          const ccEmails = extractAddresses(parsed.cc)
          const refsRaw = parsed.references
          const referencesIds = Array.isArray(refsRaw)
            ? refsRaw.map((r) => String(r).trim()).filter(Boolean)
            : typeof refsRaw === 'string'
              ? refsRaw.split(/\s+/).filter(Boolean)
              : []

          const attachments: MailAttachmentInput[] = (parsed.attachments || [])
            .filter((att) => att.content && att.content.length <= MAX_ATTACHMENT_BYTES)
            .map((att) => ({
              filename: att.filename || 'attachment',
              contentType: att.contentType || 'application/octet-stream',
              content: att.content,
            }))

          const flags = msg.flags || new Set<string>()
          const isRead = target.folder === 'sent' ? true : flags.has('\\Seen')
          const isStarred = flags.has('\\Flagged')

          await upsertMailMessage(
            {
              messageIdHeader: parsed.messageId || null,
              inReplyTo: parsed.inReplyTo || null,
              referencesIds,
              folder: target.folder,
              direction: target.direction,
              source: 'imap',
              fromName,
              fromEmail,
              toEmails,
              ccEmails,
              subject: parsed.subject || '(No subject)',
              bodyText: parsed.text || '',
              bodyHtml: typeof parsed.html === 'string' ? sanitizeEmailHtml(parsed.html) : '',
              isRead,
              isStarred,
              imapUid: msg.uid,
              imapFolder: target.path,
              receivedAt: parsed.date || msg.internalDate || new Date(),
            },
            attachments,
          )

          if (target.folder === 'inbox') inboxSynced++
          else sentSynced++
        }
      } finally {
        lock.release()
      }
    }

    await client.logout().catch(() => {})
    return {
      configured: true,
      synced: inboxSynced + sentSynced,
      inboxSynced,
      sentSynced,
    }
  } catch (err) {
    await client.logout().catch(() => {})
    return {
      configured: true,
      synced: inboxSynced + sentSynced,
      inboxSynced,
      sentSynced,
      error: err instanceof Error ? err.message : 'IMAP connection failed.',
    }
  }
}

export async function syncImapMailboxAuto(options?: {
  force?: boolean
  minIntervalMs?: number
  limitPerFolder?: number
}): Promise<ImapSyncResult> {
  if (!getImapSettings()) {
    return {
      configured: false,
      synced: 0,
      inboxSynced: 0,
      sentSynced: 0,
      error: 'IMAP credentials are not configured yet (set IMAP_HOST, IMAP_USER, IMAP_PASS).',
    }
  }

  if (globalThis.__nashivaiImapSyncInflight) {
    return globalThis.__nashivaiImapSyncInflight
  }

  const minIntervalMs = options?.minIntervalMs ?? 60_000
  const lastAt = globalThis.__nashivaiImapLastSyncAt ?? 0
  if (!options?.force && lastAt > 0 && Date.now() - lastAt < minIntervalMs) {
    return {
      configured: true,
      synced: 0,
      inboxSynced: 0,
      sentSynced: 0,
      skipped: true,
    }
  }

  const promise = syncImapMailbox(options?.limitPerFolder ?? 35)
    .then((result) => {
      if (!result.error) {
        globalThis.__nashivaiImapLastSyncAt = Date.now()
      }
      return result
    })
    .finally(() => {
      globalThis.__nashivaiImapSyncInflight = null
    })

  globalThis.__nashivaiImapSyncInflight = promise
  return promise
}

export async function appendSentToImap(rawRfc822: Buffer): Promise<boolean> {
  const cfg = getImapSettings()
  if (!cfg) return false
  const client = createClient(cfg)
  try {
    await client.connect()
    const sentPath = (await resolveSentMailboxPath(client)) || 'Sent'
    await client.append(sentPath, rawRfc822, ['\\Seen'])
    await client.logout().catch(() => {})
    return true
  } catch {
    await client.logout().catch(() => {})
    return false
  }
}

export async function mirrorFlagsToImap(
  imapFolder: string,
  imapUid: number,
  patch: { isRead?: boolean; isStarred?: boolean },
): Promise<void> {
  const cfg = getImapSettings()
  if (!cfg || !imapFolder || !imapUid) return
  const client = createClient(cfg)
  try {
    await client.connect()
    const lock = await client.getMailboxLock(imapFolder)
    try {
      if (typeof patch.isRead === 'boolean') {
        if (patch.isRead) await client.messageFlagsAdd({ uid: imapUid }, ['\\Seen'], { uid: true })
        else await client.messageFlagsRemove({ uid: imapUid }, ['\\Seen'], { uid: true })
      }
      if (typeof patch.isStarred === 'boolean') {
        if (patch.isStarred) {
          await client.messageFlagsAdd({ uid: imapUid }, ['\\Flagged'], { uid: true })
        } else {
          await client.messageFlagsRemove({ uid: imapUid }, ['\\Flagged'], { uid: true })
        }
      }
    } finally {
      lock.release()
    }
    await client.logout().catch(() => {})
  } catch {
    await client.logout().catch(() => {})
  }
}
