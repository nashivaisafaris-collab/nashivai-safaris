import { randomBytes } from 'node:crypto'
import { getPgPool, isPostgresConfigured } from '@/lib/db'
import type {
  MailAttachmentInput,
  MailAttachmentMeta,
  MailDirection,
  MailFolder,
  MailFolderCounts,
  MailMessage,
  MailSource,
  MailThreadSummary,
  MailViewFolder,
} from './types'
import {
  buildSnippet,
  extractEnquiryRef,
  MAX_ATTACHMENT_BYTES,
  normalizeMessageId,
  normalizeSubject,
} from './utils'

declare global {
  var __nashivaiMailTablesReady: boolean | undefined
}

const MAIL_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS mail_messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  message_id_header TEXT NULL UNIQUE,
  in_reply_to TEXT NULL,
  references_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  folder TEXT NOT NULL DEFAULT 'inbox' CHECK (folder IN ('inbox', 'sent', 'drafts', 'archive', 'trash')),
  direction TEXT NOT NULL DEFAULT 'inbound' CHECK (direction IN ('inbound', 'outbound')),
  source TEXT NOT NULL DEFAULT 'resend_inbound' CHECK (source IN ('resend_inbound', 'resend_outbound', 'imap', 'draft', 'system')),
  from_name TEXT NOT NULL DEFAULT '',
  from_email TEXT NOT NULL DEFAULT '',
  to_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  cc_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  bcc_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
  reply_to TEXT NULL,
  subject TEXT NOT NULL DEFAULT '(No subject)',
  snippet TEXT NOT NULL DEFAULT '',
  body_text TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT '',
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_starred BOOLEAN NOT NULL DEFAULT FALSE,
  enquiry_ref TEXT NULL,
  imap_uid INTEGER NULL,
  imap_folder TEXT NULL,
  resend_id TEXT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mail_messages_folder_date ON mail_messages (folder, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_mail_messages_thread ON mail_messages (thread_id, received_at ASC);
CREATE INDEX IF NOT EXISTS idx_mail_messages_unread ON mail_messages (is_read, folder);
CREATE UNIQUE INDEX IF NOT EXISTS idx_mail_messages_imap_uid
  ON mail_messages (imap_folder, imap_uid)
  WHERE imap_uid IS NOT NULL;

CREATE TABLE IF NOT EXISTS mail_attachments (
  id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL REFERENCES mail_messages(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  content BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mail_attachments_message ON mail_attachments (message_id);

CREATE TABLE IF NOT EXISTS mail_deleted_ids (
  message_id_header TEXT PRIMARY KEY,
  deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mail_sync_cursors (
  imap_folder TEXT PRIMARY KEY,
  last_uid INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  ALTER TABLE mail_deleted_ids ENABLE ROW LEVEL SECURITY;
  ALTER TABLE mail_sync_cursors ENABLE ROW LEVEL SECURITY;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;
`

export async function ensureMailTablesReady(): Promise<boolean> {
  if (!isPostgresConfigured()) return false
  if (globalThis.__nashivaiMailTablesReady) return true
  const pool = getPgPool()
  await pool.query(MAIL_SCHEMA_SQL)
  globalThis.__nashivaiMailTablesReady = true
  return true
}

function asIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString()
  if (typeof value === 'string' && value) return new Date(value).toISOString()
  return new Date().toISOString()
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((v) => String(v)) : []
}

function mapMailRow(row: Record<string, unknown>): MailMessage {
  return {
    id: String(row.id),
    threadId: String(row.thread_id),
    messageIdHeader: row.message_id_header ? String(row.message_id_header) : null,
    inReplyTo: row.in_reply_to ? String(row.in_reply_to) : null,
    referencesIds: asStringArray(row.references_ids),
    folder: (String(row.folder || 'inbox') as MailFolder),
    direction: (String(row.direction || 'inbound') as MailDirection),
    source: (String(row.source || 'resend_inbound') as MailSource),
    fromName: String(row.from_name || ''),
    fromEmail: String(row.from_email || ''),
    toEmails: asStringArray(row.to_emails),
    ccEmails: asStringArray(row.cc_emails),
    bccEmails: asStringArray(row.bcc_emails),
    replyTo: row.reply_to ? String(row.reply_to) : null,
    subject: String(row.subject || '(No subject)'),
    snippet: String(row.snippet || ''),
    bodyText: String(row.body_text || ''),
    bodyHtml: String(row.body_html || ''),
    attachments: Array.isArray(row.attachments) ? (row.attachments as MailAttachmentMeta[]) : [],
    isRead: Boolean(row.is_read),
    isStarred: Boolean(row.is_starred),
    enquiryRef: row.enquiry_ref ? String(row.enquiry_ref) : null,
    imapUid: typeof row.imap_uid === 'number' ? row.imap_uid : row.imap_uid !== null && row.imap_uid !== undefined ? Number(row.imap_uid) : null,
    imapFolder: row.imap_folder ? String(row.imap_folder) : null,
    resendId: row.resend_id ? String(row.resend_id) : null,
    receivedAt: asIso(row.received_at),
    createdAt: asIso(row.created_at),
    updatedAt: asIso(row.updated_at),
  }
}

export function emptyMailCounts(): MailFolderCounts {
  return {
    inbox: 0,
    inboxUnread: 0,
    starred: 0,
    sent: 0,
    drafts: 0,
    archive: 0,
    trash: 0,
    all: 0,
  }
}

export async function getMailFolderCounts(): Promise<MailFolderCounts> {
  if (!(await ensureMailTablesReady())) return emptyMailCounts()
  const pool = getPgPool()
  const { rows } = await pool.query(`
    WITH thread_stats AS (
      SELECT
        thread_id,
        BOOL_OR(folder = 'inbox') AS has_inbox,
        BOOL_OR(folder = 'inbox' AND NOT is_read) AS has_inbox_unread,
        BOOL_OR(is_starred AND folder <> 'trash') AS has_starred,
        BOOL_OR(folder = 'sent') AS has_sent,
        BOOL_OR(folder = 'drafts') AS has_drafts,
        BOOL_OR(folder = 'archive') AS has_archive,
        BOOL_OR(folder = 'trash') AS has_trash,
        BOOL_OR(folder <> 'trash') AS has_non_trash
      FROM mail_messages
      GROUP BY thread_id
    )
    SELECT
      COUNT(*) FILTER (WHERE has_inbox)::int AS inbox,
      COUNT(*) FILTER (WHERE has_inbox_unread)::int AS inbox_unread,
      COUNT(*) FILTER (WHERE has_starred)::int AS starred,
      COUNT(*) FILTER (WHERE has_sent)::int AS sent,
      COUNT(*) FILTER (WHERE has_drafts)::int AS drafts,
      COUNT(*) FILTER (WHERE has_archive)::int AS archive,
      COUNT(*) FILTER (WHERE has_trash)::int AS trash,
      COUNT(*) FILTER (WHERE has_non_trash)::int AS all_count
    FROM thread_stats
  `)
  const r = rows[0] || {}
  return {
    inbox: Number(r.inbox || 0),
    inboxUnread: Number(r.inbox_unread || 0),
    starred: Number(r.starred || 0),
    sent: Number(r.sent || 0),
    drafts: Number(r.drafts || 0),
    archive: Number(r.archive || 0),
    trash: Number(r.trash || 0),
    all: Number(r.all_count || 0),
  }
}

export async function listMailThreads(opts: {
  folder?: MailViewFolder
  query?: string
  limit?: number
}): Promise<MailThreadSummary[]> {
  if (!(await ensureMailTablesReady())) return []
  const pool = getPgPool()
  const folder: MailViewFolder = opts.folder || 'inbox'
  const limit = Math.max(1, Math.min(200, Number(opts.limit || 80)))
  const search = (opts.query || '').trim().toLowerCase()

  const values: unknown[] = []
  let whereFolder = ''
  if (folder === 'starred') {
    whereFolder = "folder <> 'trash'"
  } else if (folder === 'all') {
    whereFolder = "folder <> 'trash'"
  } else {
    values.push(folder)
    whereFolder = `folder = $${values.length}`
  }

  let searchClause = ''
  if (search) {
    values.push(`%${search}%`)
    const p = `$${values.length}`
    searchClause = `AND (
      LOWER(from_name) LIKE ${p}
      OR LOWER(from_email) LIKE ${p}
      OR LOWER(to_emails::text) LIKE ${p}
      OR LOWER(subject) LIKE ${p}
      OR LOWER(snippet) LIKE ${p}
      OR LOWER(COALESCE(enquiry_ref, '')) LIKE ${p}
    )`
  }

  // Pull matching thread_ids first, then aggregate across full thread rows in those threads
  const { rows } = await pool.query(
    `
    SELECT *
    FROM mail_messages
    WHERE thread_id IN (
      SELECT thread_id
      FROM mail_messages
      WHERE ${whereFolder} ${searchClause}
      GROUP BY thread_id
      ${folder === 'starred' ? 'HAVING BOOL_OR(is_starred)' : ''}
      ORDER BY MAX(received_at) DESC
      LIMIT ${limit}
    )
    ORDER BY received_at ASC
    `,
    values,
  )

  const byThread = new Map<string, MailMessage[]>()
  for (const raw of rows) {
    const msg = mapMailRow(raw)
    const list = byThread.get(msg.threadId)
    if (list) list.push(msg)
    else byThread.set(msg.threadId, [msg])
  }

  const summaries: MailThreadSummary[] = []
  for (const [threadId, msgs] of byThread.entries()) {
    const matchingMsgs =
      folder === 'starred' || folder === 'all'
        ? msgs.filter((m) => m.folder !== 'trash')
        : msgs.filter((m) => m.folder === folder)
    if (matchingMsgs.length === 0) continue

    const latest = matchingMsgs[matchingMsgs.length - 1]
    const unreadCount = matchingMsgs.filter((m) => !m.isRead).length
    const isStarred = msgs.some((m) => m.isStarred && m.folder !== 'trash')
    const hasAttachments = msgs.some((m) => m.attachments.length > 0)
    const enquiryRef = [...msgs].reverse().find((m) => m.enquiryRef)?.enquiryRef || null

    const participantSet = new Set<string>()
    for (const m of msgs) {
      if (m.fromName || m.fromEmail) participantSet.add(m.fromName || m.fromEmail)
    }

    summaries.push({
      threadId,
      latestMessageId: latest.id,
      subject: latest.subject || '(No subject)',
      snippet: latest.snippet,
      participants: Array.from(participantSet).slice(0, 4),
      fromName: latest.fromName,
      fromEmail: latest.fromEmail,
      toEmails: latest.toEmails,
      folder: latest.folder,
      direction: latest.direction,
      source: latest.source,
      messageCount: msgs.filter((m) => m.folder !== 'trash' || folder === 'trash').length,
      unreadCount,
      isRead: unreadCount === 0,
      isStarred,
      hasAttachments,
      enquiryRef,
      latestAt: latest.receivedAt,
    })
  }

  return summaries.sort(
    (a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime(),
  )
}

export async function getMailThreadMessages(threadId: string): Promise<MailMessage[]> {
  if (!(await ensureMailTablesReady())) return []
  const pool = getPgPool()
  const { rows } = await pool.query(
    'SELECT * FROM mail_messages WHERE thread_id = $1 ORDER BY received_at ASC, created_at ASC',
    [threadId],
  )
  return rows.map(mapMailRow)
}

export async function getMailMessageById(id: string): Promise<MailMessage | null> {
  if (!(await ensureMailTablesReady())) return null
  const pool = getPgPool()
  const { rows } = await pool.query('SELECT * FROM mail_messages WHERE id = $1 LIMIT 1', [id])
  return rows[0] ? mapMailRow(rows[0]) : null
}

export async function resolveThreadId(opts: {
  inReplyTo?: string | null
  referencesIds?: string[]
  subject: string
}): Promise<string> {
  if (!(await ensureMailTablesReady())) {
    return `thr-${Date.now()}-${randomBytes(4).toString('hex')}`
  }
  const pool = getPgPool()
  const headerIds = [opts.inReplyTo, ...(opts.referencesIds || [])]
    .map((v) => String(v || '').trim())
    .filter(Boolean)

  if (headerIds.length > 0) {
    const { rows } = await pool.query<{ thread_id: string }>(
      'SELECT thread_id FROM mail_messages WHERE message_id_header = ANY($1::text[]) LIMIT 1',
      [headerIds],
    )
    if (rows[0]?.thread_id) return rows[0].thread_id
  }

  const ref = extractEnquiryRef(opts.subject)
  if (ref) {
    const { rows } = await pool.query<{ thread_id: string }>(
      'SELECT thread_id FROM mail_messages WHERE enquiry_ref = $1 ORDER BY received_at DESC LIMIT 1',
      [ref],
    )
    if (rows[0]?.thread_id) return rows[0].thread_id
  }

  const normalized = normalizeSubject(opts.subject)
  if (normalized && normalized.length >= 4 && normalized !== '(no subject)') {
    const { rows } = await pool.query<{ thread_id: string; subject: string }>(
      `SELECT thread_id, subject FROM mail_messages
       WHERE received_at >= NOW() - INTERVAL '90 days'
       ORDER BY received_at DESC
       LIMIT 200`,
    )
    for (const r of rows) {
      if (normalizeSubject(r.subject) === normalized) return r.thread_id
    }
  }

  return `thr-${Date.now()}-${randomBytes(4).toString('hex')}`
}

export interface UpsertMailMessageInput {
  id?: string
  threadId?: string
  messageIdHeader?: string | null
  inReplyTo?: string | null
  referencesIds?: string[]
  folder: MailFolder
  direction: MailDirection
  source: MailSource
  fromName: string
  fromEmail: string
  toEmails: string[]
  ccEmails?: string[]
  bccEmails?: string[]
  replyTo?: string | null
  subject: string
  bodyText: string
  bodyHtml: string
  isRead: boolean
  isStarred?: boolean
  enquiryRef?: string | null
  imapUid?: number | null
  imapFolder?: string | null
  resendId?: string | null
  receivedAt?: string | Date
}

async function findSelfEchoTarget(
  client: { query: (sql: string, params?: unknown[]) => Promise<{ rows: { id: string }[] }> },
  input: UpsertMailMessageInput,
  cleanSubject: string,
  receivedAt: Date,
): Promise<string | null> {
  if (input.direction !== 'inbound') return null
  const fromLower = (input.fromEmail || '').trim().toLowerCase()
  if (!fromLower || input.toEmails.length === 0) return null
  const selfAddressed = input.toEmails.every((addr) => {
    const lower = addr.trim().toLowerCase()
    return lower === fromLower || /\.resend\.app$/i.test(lower)
  })
  if (!selfAddressed) return null

  const { rows } = await client.query(
    `SELECT id FROM mail_messages
     WHERE direction = 'outbound'
       AND source IN ('system', 'resend_outbound')
       AND LOWER(from_email) = $1
       AND LOWER(subject) = LOWER($2)
       AND received_at BETWEEN $3::timestamptz - INTERVAL '30 minutes'
                           AND $3::timestamptz + INTERVAL '30 minutes'
     ORDER BY received_at DESC
     LIMIT 1`,
    [fromLower, cleanSubject, receivedAt.toISOString()],
  )
  return rows[0]?.id || null
}

export async function upsertMailMessage(
  input: UpsertMailMessageInput,
  binaryAttachments: MailAttachmentInput[] = [],
): Promise<MailMessage> {
  await ensureMailTablesReady()
  const pool = getPgPool()
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const cleanSubject = (input.subject || '(No subject)').trim() || '(No subject)'
    const enquiryRef =
      input.enquiryRef ||
      extractEnquiryRef(`${cleanSubject}\n${input.bodyText || ''}`)
    const threadId =
      input.threadId ||
      (await resolveThreadId({
        inReplyTo: input.inReplyTo,
        referencesIds: input.referencesIds,
        subject: cleanSubject,
      }))
    const id = input.id || `msg-${Date.now()}-${randomBytes(4).toString('hex')}`
    const snippet = buildSnippet(input.bodyText, input.bodyHtml)
    const receivedAt = input.receivedAt ? new Date(input.receivedAt) : new Date()

    const safeAttachments = binaryAttachments.filter(
      (att) => att.content && att.content.length > 0 && att.content.length <= MAX_ATTACHMENT_BYTES,
    )
    const metaList: MailAttachmentMeta[] = safeAttachments.map((att) => ({
      id: att.id || `att-${Date.now()}-${randomBytes(4).toString('hex')}`,
      filename: (att.filename || 'attachment').slice(0, 200),
      contentType: (att.contentType || 'application/octet-stream').slice(0, 120),
      sizeBytes: att.content.length,
    }))

    // Deduplicate cleanly by normalized message_id_header so Resend Inbound & IMAP never create duplicates
    // and never resurrect trashed or archived messages back into Inbox.
    let row: Record<string, unknown>
    const normalizedMsgId = normalizeMessageId(input.messageIdHeader)
    const canonicalMsgIdHeader = normalizedMsgId ? `<${normalizedMsgId}>` : null

    if (normalizedMsgId) {
      const existing = await client.query<{ id: string }>(
        `SELECT id FROM mail_messages
         WHERE LOWER(TRIM(BOTH '<> ' FROM COALESCE(message_id_header, ''))) = $1
         LIMIT 1`,
        [normalizedMsgId],
      )

      if (existing.rows[0]?.id) {
        const { rows } = await client.query(
          `UPDATE mail_messages SET
             imap_uid = COALESCE(mail_messages.imap_uid, $2),
             imap_folder = COALESCE(mail_messages.imap_folder, $3),
             resend_id = COALESCE(mail_messages.resend_id, $4),
             enquiry_ref = COALESCE(mail_messages.enquiry_ref, $5),
             is_read = CASE WHEN $6 = 'imap' AND mail_messages.folder = 'inbox' THEN $7 ELSE mail_messages.is_read END,
             is_starred = CASE WHEN $6 = 'imap' THEN (mail_messages.is_starred OR $8) ELSE mail_messages.is_starred END,
             body_html = CASE WHEN LENGTH(mail_messages.body_html) = 0 THEN $9 ELSE mail_messages.body_html END,
             body_text = CASE WHEN LENGTH(mail_messages.body_text) = 0 THEN $10 ELSE mail_messages.body_text END,
             updated_at = NOW()
           WHERE id = $1
           RETURNING *`,
          [
            existing.rows[0].id,
            input.imapUid ?? null,
            input.imapFolder || null,
            input.resendId || null,
            enquiryRef || null,
            input.source,
            Boolean(input.isRead),
            Boolean(input.isStarred),
            input.bodyHtml || '',
            input.bodyText || '',
          ],
        )
        row = rows[0]
      } else {
        const echoId = await findSelfEchoTarget(client, input, cleanSubject, receivedAt)
        if (echoId) {
          const { rows } = await client.query(
            `UPDATE mail_messages SET
               folder = CASE WHEN folder = 'sent' THEN 'inbox' ELSE folder END,
               message_id_header = $2,
               imap_uid = COALESCE(imap_uid, $3),
               imap_folder = COALESCE(imap_folder, $4),
               updated_at = NOW()
             WHERE id = $1
             RETURNING *`,
            [
              echoId,
              canonicalMsgIdHeader,
              input.imapUid ?? null,
              input.imapFolder || null,
            ],
          )
          row = rows[0]
        } else {
          const { rows } = await client.query(
            `INSERT INTO mail_messages (
              id, thread_id, message_id_header, in_reply_to, references_ids,
              folder, direction, source, from_name, from_email,
              to_emails, cc_emails, bcc_emails, reply_to, subject,
              snippet, body_text, body_html, attachments, is_read, is_starred,
              enquiry_ref, imap_uid, imap_folder, resend_id, received_at
            ) VALUES (
              $1,$2,$3,$4,$5::jsonb,
              $6,$7,$8,$9,$10,
              $11::jsonb,$12::jsonb,$13::jsonb,$14,$15,
              $16,$17,$18,$19::jsonb,$20,$21,
              $22,$23,$24,$25,$26
            )
            ON CONFLICT (message_id_header) DO UPDATE SET
              imap_uid = COALESCE(mail_messages.imap_uid, EXCLUDED.imap_uid),
              imap_folder = COALESCE(mail_messages.imap_folder, EXCLUDED.imap_folder),
              resend_id = COALESCE(mail_messages.resend_id, EXCLUDED.resend_id),
              enquiry_ref = COALESCE(mail_messages.enquiry_ref, EXCLUDED.enquiry_ref),
              is_read = CASE WHEN EXCLUDED.source = 'imap' AND mail_messages.folder = 'inbox' THEN EXCLUDED.is_read ELSE mail_messages.is_read END,
              is_starred = CASE WHEN EXCLUDED.source = 'imap' THEN (mail_messages.is_starred OR EXCLUDED.is_starred) ELSE mail_messages.is_starred END,
              body_html = CASE WHEN LENGTH(mail_messages.body_html) = 0 THEN EXCLUDED.body_html ELSE mail_messages.body_html END,
              body_text = CASE WHEN LENGTH(mail_messages.body_text) = 0 THEN EXCLUDED.body_text ELSE mail_messages.body_text END,
              updated_at = NOW()
            RETURNING *`,
            [
              id,
              threadId,
              canonicalMsgIdHeader,
              input.inReplyTo || null,
              JSON.stringify(input.referencesIds || []),
              input.folder,
              input.direction,
              input.source,
              input.fromName || '',
              input.fromEmail || '',
              JSON.stringify(input.toEmails || []),
              JSON.stringify(input.ccEmails || []),
              JSON.stringify(input.bccEmails || []),
              input.replyTo || null,
              cleanSubject,
              snippet,
              input.bodyText || '',
              input.bodyHtml || '',
              JSON.stringify(metaList),
              Boolean(input.isRead),
              Boolean(input.isStarred),
              enquiryRef || null,
              input.imapUid ?? null,
              input.imapFolder || null,
              input.resendId || null,
              receivedAt.toISOString(),
            ],
          )
          row = rows[0]
        }
      }
    } else {
      const { rows } = await client.query(
        `INSERT INTO mail_messages (
          id, thread_id, message_id_header, in_reply_to, references_ids,
          folder, direction, source, from_name, from_email,
          to_emails, cc_emails, bcc_emails, reply_to, subject,
          snippet, body_text, body_html, attachments, is_read, is_starred,
          enquiry_ref, imap_uid, imap_folder, resend_id, received_at
        ) VALUES (
          $1,$2,NULL,$3,$4::jsonb,
          $5,$6,$7,$8,$9,
          $10::jsonb,$11::jsonb,$12::jsonb,$13,$14,
          $15,$16,$17,$18::jsonb,$19,$20,
          $21,$22,$23,$24,$25
        )
        ON CONFLICT (id) DO UPDATE SET
          to_emails = EXCLUDED.to_emails,
          cc_emails = EXCLUDED.cc_emails,
          bcc_emails = EXCLUDED.bcc_emails,
          subject = EXCLUDED.subject,
          snippet = EXCLUDED.snippet,
          body_text = EXCLUDED.body_text,
          body_html = EXCLUDED.body_html,
          enquiry_ref = COALESCE(EXCLUDED.enquiry_ref, mail_messages.enquiry_ref),
          updated_at = NOW()
        RETURNING *`,
        [
          id,
          threadId,
          input.inReplyTo || null,
          JSON.stringify(input.referencesIds || []),
          input.folder,
          input.direction,
          input.source,
          input.fromName || '',
          input.fromEmail || '',
          JSON.stringify(input.toEmails || []),
          JSON.stringify(input.ccEmails || []),
          JSON.stringify(input.bccEmails || []),
          input.replyTo || null,
          cleanSubject,
          snippet,
          input.bodyText || '',
          input.bodyHtml || '',
          JSON.stringify(metaList),
          Boolean(input.isRead),
          Boolean(input.isStarred),
          enquiryRef || null,
          input.imapUid ?? null,
          input.imapFolder || null,
          input.resendId || null,
          receivedAt.toISOString(),
        ],
      )
      row = rows[0]
    }

    const storedId = String(row.id)
    if (storedId === id && safeAttachments.length > 0) {
      for (let i = 0; i < safeAttachments.length; i++) {
        const meta = metaList[i]
        const raw = safeAttachments[i]
        await client.query(
          `INSERT INTO mail_attachments (id, message_id, filename, content_type, size_bytes, content)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO NOTHING`,
          [meta.id, storedId, meta.filename, meta.contentType, meta.sizeBytes, raw.content],
        )
      }
    }

    await client.query('COMMIT')
    return mapMailRow(row)
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

export async function patchMailMessage(
  id: string,
  patch: { isRead?: boolean; isStarred?: boolean; folder?: MailFolder },
): Promise<MailMessage | null> {
  await ensureMailTablesReady()
  const pool = getPgPool()
  const sets: string[] = ['updated_at = NOW()']
  const vals: unknown[] = []
  if (typeof patch.isRead === 'boolean') {
    vals.push(patch.isRead)
    sets.push(`is_read = $${vals.length}`)
  }
  if (typeof patch.isStarred === 'boolean') {
    vals.push(patch.isStarred)
    sets.push(`is_starred = $${vals.length}`)
  }
  if (patch.folder) {
    vals.push(patch.folder)
    sets.push(`folder = $${vals.length}`)
  }
  vals.push(id)
  const { rows } = await pool.query(
    `UPDATE mail_messages SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`,
    vals,
  )
  return rows[0] ? mapMailRow(rows[0]) : null
}

export async function patchMailThread(
  threadId: string,
  patch: { isRead?: boolean; isStarred?: boolean; folder?: MailFolder },
): Promise<MailMessage[]> {
  await ensureMailTablesReady()
  const pool = getPgPool()
  const sets: string[] = ['updated_at = NOW()']
  const vals: unknown[] = []
  if (typeof patch.isRead === 'boolean') {
    vals.push(patch.isRead)
    sets.push(`is_read = $${vals.length}`)
  }
  if (typeof patch.isStarred === 'boolean') {
    vals.push(patch.isStarred)
    sets.push(`is_starred = $${vals.length}`)
  }
  if (patch.folder) {
    vals.push(patch.folder)
    sets.push(`folder = $${vals.length}`)
  }
  vals.push(threadId)
  const { rows } = await pool.query(
    `UPDATE mail_messages SET ${sets.join(', ')} WHERE thread_id = $${vals.length} RETURNING *`,
    vals,
  )
  return rows.map(mapMailRow)
}

export interface AffectedMailRef {
  id: string
  imapFolder: string | null
  imapUid: number | null
  messageIdHeader: string | null
  folder: MailFolder
}

export async function deleteMailMessageOrThread(opts: {
  id?: string
  threadId?: string
}): Promise<{ action: 'trashed' | 'deleted'; count: number; affectedMessages: AffectedMailRef[] }> {
  await ensureMailTablesReady()
  const pool = getPgPool()

  if (opts.threadId) {
    const check = await pool.query<{
      id: string
      folder: string
      imap_folder: string | null
      imap_uid: number | null
      message_id_header: string | null
    }>(
      'SELECT id, folder, imap_folder, imap_uid, message_id_header FROM mail_messages WHERE thread_id = $1',
      [opts.threadId],
    )
    if (check.rowCount === 0) return { action: 'deleted', count: 0, affectedMessages: [] }
    const affectedMessages: AffectedMailRef[] = check.rows.map((r) => ({
      id: r.id,
      imapFolder: r.imap_folder,
      imapUid: r.imap_uid !== null && r.imap_uid !== undefined ? Number(r.imap_uid) : null,
      messageIdHeader: r.message_id_header,
      folder: r.folder as MailFolder,
    }))
    const allInTrash = check.rows.every((r) => r.folder === 'trash')
    if (allInTrash) {
      for (const r of check.rows) {
        const norm = normalizeMessageId(r.message_id_header)
        if (norm) {
          await pool.query(
            'INSERT INTO mail_deleted_ids (message_id_header) VALUES ($1) ON CONFLICT DO NOTHING',
            [norm],
          )
        }
      }
      const res = await pool.query('DELETE FROM mail_messages WHERE thread_id = $1', [
        opts.threadId,
      ])
      return { action: 'deleted', count: res.rowCount || 0, affectedMessages }
    }
    const res = await pool.query(
      "UPDATE mail_messages SET folder = 'trash', updated_at = NOW() WHERE thread_id = $1",
      [opts.threadId],
    )
    return { action: 'trashed', count: res.rowCount || 0, affectedMessages }
  }

  if (opts.id) {
    const check = await pool.query<{
      id: string
      folder: string
      imap_folder: string | null
      imap_uid: number | null
      message_id_header: string | null
    }>(
      'SELECT id, folder, imap_folder, imap_uid, message_id_header FROM mail_messages WHERE id = $1 LIMIT 1',
      [opts.id],
    )
    const row = check.rows[0]
    if (!row) return { action: 'deleted', count: 0, affectedMessages: [] }
    const affectedMessages: AffectedMailRef[] = [
      {
        id: row.id,
        imapFolder: row.imap_folder,
        imapUid: row.imap_uid !== null && row.imap_uid !== undefined ? Number(row.imap_uid) : null,
        messageIdHeader: row.message_id_header,
        folder: row.folder as MailFolder,
      },
    ]
    if (row.folder === 'trash' || row.folder === 'drafts') {
      const norm = normalizeMessageId(row.message_id_header)
      if (norm) {
        await pool.query(
          'INSERT INTO mail_deleted_ids (message_id_header) VALUES ($1) ON CONFLICT DO NOTHING',
          [norm],
        )
      }
      const res = await pool.query('DELETE FROM mail_messages WHERE id = $1', [opts.id])
      return { action: 'deleted', count: res.rowCount || 0, affectedMessages }
    }
    const res = await pool.query(
      "UPDATE mail_messages SET folder = 'trash', updated_at = NOW() WHERE id = $1",
      [opts.id],
    )
    return { action: 'trashed', count: res.rowCount || 0, affectedMessages }
  }

  return { action: 'deleted', count: 0, affectedMessages: [] }
}

export async function markEnquiryRepliedByRef(refCode: string | null | undefined) {
  if (!refCode || !(await ensureMailTablesReady())) return
  try {
    const pool = getPgPool()
    await pool.query(
      `UPDATE enquiries
       SET status = CASE WHEN status = 'new' THEN 'replied' ELSE status END,
           is_read = TRUE,
           updated_at = NOW()
       WHERE UPPER(ref_code) = UPPER($1)`,
      [refCode.trim()],
    )
  } catch {
    // Non-blocking convenience sync
  }
}

export async function getMailAttachmentById(id: string): Promise<{
  filename: string
  contentType: string
  content: Buffer
} | null> {
  if (!(await ensureMailTablesReady())) return null
  const pool = getPgPool()
  const { rows } = await pool.query<{
    filename: string
    content_type: string
    content: Buffer
  }>('SELECT filename, content_type, content FROM mail_attachments WHERE id = $1 LIMIT 1', [id])
  if (!rows[0]) return null
  return {
    filename: rows[0].filename,
    contentType: rows[0].content_type,
    content: rows[0].content,
  }
}

export async function isMessageIdDeleted(messageIdHeader: string | null | undefined): Promise<boolean> {
  const norm = normalizeMessageId(messageIdHeader)
  if (!norm || !(await ensureMailTablesReady())) return false
  const pool = getPgPool()
  const { rows } = await pool.query(
    'SELECT 1 FROM mail_deleted_ids WHERE message_id_header = $1 LIMIT 1',
    [norm],
  )
  return Boolean(rows[0])
}

export async function recordImapSyncCursor(imapFolder: string, maxUid: number): Promise<void> {
  if (!imapFolder || !Number.isFinite(maxUid) || maxUid <= 0) return
  if (!(await ensureMailTablesReady())) return
  const pool = getPgPool()
  await pool.query(
    `INSERT INTO mail_sync_cursors (imap_folder, last_uid, updated_at)
     VALUES ($1, $2, NOW())
     ON CONFLICT (imap_folder) DO UPDATE SET
       last_uid = GREATEST(mail_sync_cursors.last_uid, EXCLUDED.last_uid),
       updated_at = NOW()`,
    [imapFolder, Math.floor(maxUid)],
  )
}

export async function getMaxImapUidForFolder(imapFolder: string): Promise<number> {
  if (!(await ensureMailTablesReady())) return 0
  const pool = getPgPool()
  const [msgRes, curRes] = await Promise.all([
    pool.query<{ max_uid: number | null }>(
      'SELECT MAX(imap_uid)::int AS max_uid FROM mail_messages WHERE imap_folder = $1',
      [imapFolder],
    ),
    pool.query<{ last_uid: number | null }>(
      'SELECT last_uid::int AS last_uid FROM mail_sync_cursors WHERE imap_folder = $1 LIMIT 1',
      [imapFolder],
    ),
  ])
  return Math.max(Number(msgRes.rows[0]?.max_uid || 0), Number(curRes.rows[0]?.last_uid || 0))
}

export type BulkMailAction =
  | 'read'
  | 'unread'
  | 'star'
  | 'unstar'
  | 'archive'
  | 'inbox'
  | 'trash'
  | 'delete'

export async function bulkUpdateMailThreads(
  threadIds: string[],
  action: BulkMailAction,
): Promise<{ action: BulkMailAction; count: number; affectedMessages: AffectedMailRef[] }> {
  const cleanIds = Array.from(
    new Set(
      threadIds
        .map((v) => String(v || '').trim())
        .filter((v) => v.length > 0 && v.length <= 120),
    ),
  ).slice(0, 100)

  if (cleanIds.length === 0) {
    return { action, count: 0, affectedMessages: [] }
  }

  await ensureMailTablesReady()
  const pool = getPgPool()

  const found = await pool.query<{
    id: string
    folder: string
    imap_folder: string | null
    imap_uid: number | null
    message_id_header: string | null
  }>(
    `SELECT id, folder, imap_folder, imap_uid, message_id_header
     FROM mail_messages
     WHERE thread_id = ANY($1::text[])`,
    [cleanIds],
  )

  const affectedMessages: AffectedMailRef[] = found.rows.map((r) => ({
    id: r.id,
    imapFolder: r.imap_folder,
    imapUid: r.imap_uid !== null && r.imap_uid !== undefined ? Number(r.imap_uid) : null,
    messageIdHeader: r.message_id_header,
    folder: r.folder as MailFolder,
  }))

  if (affectedMessages.length === 0) {
    return { action, count: 0, affectedMessages: [] }
  }

  if (action === 'read' || action === 'unread') {
    const res = await pool.query(
      'UPDATE mail_messages SET is_read = $2, updated_at = NOW() WHERE thread_id = ANY($1::text[])',
      [cleanIds, action === 'read'],
    )
    return { action, count: res.rowCount || 0, affectedMessages }
  }

  if (action === 'star' || action === 'unstar') {
    const res = await pool.query(
      'UPDATE mail_messages SET is_starred = $2, updated_at = NOW() WHERE thread_id = ANY($1::text[])',
      [cleanIds, action === 'star'],
    )
    return { action, count: res.rowCount || 0, affectedMessages }
  }

  if (action === 'archive' || action === 'inbox' || action === 'trash') {
    const res = await pool.query(
      'UPDATE mail_messages SET folder = $2, updated_at = NOW() WHERE thread_id = ANY($1::text[])',
      [cleanIds, action],
    )
    return { action, count: res.rowCount || 0, affectedMessages }
  }

  const normalizedDeleted = Array.from(
    new Set(
      found.rows
        .map((r) => normalizeMessageId(r.message_id_header))
        .filter((v): v is string => Boolean(v)),
    ),
  )
  if (normalizedDeleted.length > 0) {
    await pool.query(
      `INSERT INTO mail_deleted_ids (message_id_header)
       SELECT UNNEST($1::text[])
       ON CONFLICT DO NOTHING`,
      [normalizedDeleted],
    )
  }
  const res = await pool.query('DELETE FROM mail_messages WHERE thread_id = ANY($1::text[])', [
    cleanIds,
  ])
  return { action, count: res.rowCount || 0, affectedMessages }
}

export async function getRecentUnreadMailThreads(limit = 5): Promise<MailThreadSummary[]> {
  if (!(await ensureMailTablesReady())) return []
  const allInbox = await listMailThreads({ folder: 'inbox', limit: 60 })
  return allInbox.filter((t) => !t.isRead).slice(0, limit)
}
