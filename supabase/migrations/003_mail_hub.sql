-- Gmail-style Admin Mail Hub tables (Resend outbound/inbound + Yatosha IMAP two-way sync).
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
