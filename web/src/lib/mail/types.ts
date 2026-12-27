export type MailFolder = 'inbox' | 'sent' | 'drafts' | 'archive' | 'trash'
export type MailViewFolder = MailFolder | 'starred' | 'all'
export type MailDirection = 'inbound' | 'outbound'
export type MailSource = 'resend_inbound' | 'resend_outbound' | 'imap' | 'draft' | 'system'

export interface MailAttachmentMeta {
  id: string
  filename: string
  contentType: string
  sizeBytes: number
}

export interface MailAttachmentInput {
  id?: string
  filename: string
  contentType: string
  content: Buffer
}

export interface MailMessage {
  id: string
  threadId: string
  messageIdHeader: string | null
  inReplyTo: string | null
  referencesIds: string[]
  folder: MailFolder
  direction: MailDirection
  source: MailSource
  fromName: string
  fromEmail: string
  toEmails: string[]
  ccEmails: string[]
  bccEmails: string[]
  replyTo: string | null
  subject: string
  snippet: string
  bodyText: string
  bodyHtml: string
  attachments: MailAttachmentMeta[]
  isRead: boolean
  isStarred: boolean
  enquiryRef: string | null
  imapUid: number | null
  imapFolder: string | null
  resendId: string | null
  receivedAt: string
  createdAt: string
  updatedAt: string
}

export interface MailThreadSummary {
  threadId: string
  latestMessageId: string
  subject: string
  snippet: string
  participants: string[]
  fromName: string
  fromEmail: string
  toEmails: string[]
  folder: MailFolder
  direction: MailDirection
  source: MailSource
  messageCount: number
  unreadCount: number
  isRead: boolean
  isStarred: boolean
  hasAttachments: boolean
  enquiryRef: string | null
  latestAt: string
}

export interface MailFolderCounts {
  inbox: number
  inboxUnread: number
  starred: number
  sent: number
  drafts: number
  archive: number
  trash: number
  all: number
}

export interface MailConfigStatus {
  resendSendReady: boolean
  resendInboundReady: boolean
  imapSyncReady: boolean
  fromEmail: string
  fromName: string
  inboundAddress: string
  imapHost: string
  imapPort: number
  imapUser: string
  databaseReady: boolean
}

export interface ComposeMailDraft {
  draftId?: string
  to: string
  cc?: string
  bcc?: string
  subject: string
  bodyText: string
  replyToMessageId?: string
  threadId?: string
  enquiryRef?: string | null
}
