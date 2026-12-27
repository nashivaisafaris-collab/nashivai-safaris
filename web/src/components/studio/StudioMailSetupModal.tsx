'use client'

import { useState } from 'react'
import {
  Archive,
  Check,
  Copy,
  Envelope,
  FileText,
  PaperPlaneRight,
  Star,
  Trash,
  Tray,
  X,
} from '@phosphor-icons/react'
import type { MailMessage, MailViewFolder } from '@/lib/mail/types'

export const MAIL_FOLDERS: { id: MailViewFolder; label: string; icon: typeof Tray }[] = [
  { id: 'inbox', label: 'Inbox', icon: Tray },
  { id: 'starred', label: 'Starred', icon: Star },
  { id: 'sent', label: 'Sent', icon: PaperPlaneRight },
  { id: 'drafts', label: 'Drafts', icon: FileText },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'trash', label: 'Trash', icon: Trash },
  { id: 'all', label: 'All Mail', icon: Envelope },
]

export function sourceLabel(source: MailMessage['source']): string {
  switch (source) {
    case 'resend_inbound':
      return 'Resend Inbound'
    case 'resend_outbound':
      return 'Resend'
    case 'imap':
      return 'Yatosha IMAP'
    case 'draft':
      return 'Draft'
    default:
      return 'System'
  }
}

export function senderInitials(label: string): string {
  const cleaned = label.replace(/<[^>]*>/g, '').replace(/["']/g, '').trim()
  if (!cleaned) return '?'
  const beforeAt = cleaned.includes('@') ? cleaned.split('@')[0] : cleaned
  const parts = beforeAt
    .split(/[\s._-]+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length === 0) return cleaned[0].toUpperCase()
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

const AVATAR_TONES = [
  'bg-[#E7D8CB] text-[#7D4327]',
  'bg-[#DCE4D9] text-[#355A39]',
  'bg-[#E2DFD5] text-[#4E483E]',
  'bg-[#DCE1E8] text-[#344A63]',
  'bg-[#EBDCCF] text-[#8B4D2E]',
  'bg-[#E6E0EA] text-[#564166]',
]

export function avatarToneClass(seed: string): string {
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length]
}

export function formatDisplayRecipients(
  emails: string[],
  fallbackEmail = 'info@nashivaisafaris.com',
): string {
  const mapped = emails
    .map((e) => e.trim())
    .filter(Boolean)
    .map((e) => (/\.resend\.app$/i.test(e) ? fallbackEmail : e))
  const unique = Array.from(new Set(mapped))
  return unique.length > 0 ? unique.join(', ') : fallbackEmail
}

export function buildSafeEmailSrcDoc(html: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>
html {
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #ffffff;
}
body {
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
  font-size: 13.5px;
  line-height: 1.62;
  color: #262421;
  background: #ffffff;
  margin: 0;
  padding: 14px 16px 20px;
  max-width: 100%;
  overflow-x: hidden;
  word-break: break-word;
  overflow-wrap: anywhere;
  box-sizing: border-box;
}
*, *::before, *::after {
  box-sizing: border-box;
  max-width: 100%;
}
table, tbody, thead, tfoot, tr, td, th, div {
  min-width: 0 !important;
  max-width: 100% !important;
}
table {
  max-width: 100% !important;
  border-collapse: collapse;
}
img {
  max-width: 100% !important;
  height: auto !important;
}
pre, code {
  white-space: pre-wrap !important;
  word-break: break-word !important;
}
a {
  color: #9A5536;
}
</style></head><body>${html}</body></html>`
}

interface StudioMailSetupModalProps {
  open: boolean
  webhookUrl: string
  onClose: () => void
  onCopyFailed: () => void
}

export function StudioMailSetupModal({
  open,
  webhookUrl,
  onClose,
  onCopyFailed,
}: StudioMailSetupModalProps) {
  const [copiedKey, setCopiedKey] = useState('')

  if (!open) return null

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(''), 1800)
    } catch {
      onCopyFailed()
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mail Hub Setup Guide"
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#1D1C19]/50 backdrop-blur-[2px]"
      />
      <div className="relative z-10 max-h-[88vh] w-full max-w-[600px] overflow-y-auto rounded-[8px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[rgba(43,41,38,0.1)] pb-3">
          <div>
            <h3 className="font-editorial text-[24px] font-semibold text-[#1F1D1A]">
              Mail Hub Setup Guide
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#635B52]">
              Keep Yatosha root MX untouched so client phone email continues uninterrupted.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup guide"
            className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#635B52] hover:bg-[#EAE4DA]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-[13px] text-[#35322E]">
          <div className="rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70 p-3.5">
            <div className="font-semibold text-[#1F1D1A]">1. Resend Inbound Webhook URL</div>
            <div className="mt-2 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1.5 font-mono text-[12px]">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => void copyText(webhookUrl, 'wh')}
                className="tactile inline-flex h-8 items-center gap-1 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-2.5 text-[12px]"
              >
                {copiedKey === 'wh' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === 'wh' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="mt-1.5 text-[12px] text-[#635B52]">
              Subscribe to <code className="font-mono text-[11px]">email.received</code> in Resend Webhooks and copy the signing secret into <code className="font-mono text-[11px]">RESEND_WEBHOOK_SECRET</code>.
            </p>
          </div>

          <div className="rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70 p-3.5">
            <div className="font-semibold text-[#1F1D1A]">2. Yatosha DirectAdmin DNS &amp; Forwarder (Option A)</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] text-[#46403A]">
              <li>Add Resend&apos;s <code className="font-mono text-[11px]">resend._domainkey</code>, <code className="font-mono text-[11px]">rsend</code>, and <code className="font-mono text-[11px]">send</code> records in Yatosha DirectAdmin DNS Management.</li>
              <li>Do NOT edit the root MX record pointing to <code className="font-mono text-[11px]">mail.nashivaisafaris.com</code>.</li>
              <li>In DirectAdmin Forwarders, forward a copy of <code className="font-mono text-[11px]">info@nashivaisafaris.com</code> to your Resend inbound address (<code className="font-mono text-[11px]">*.resend.app</code>).</li>
            </ul>
          </div>

          <div className="rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70 p-3.5">
            <div className="font-semibold text-[#1F1D1A]">3. Yatosha IMAP Two-Way Sync (Option B)</div>
            <p className="mt-1 text-[12.5px] text-[#46403A]">
              Set <code className="font-mono text-[11px]">IMAP_HOST=mail.nashivaisafaris.com</code>, <code className="font-mono text-[11px]">IMAP_PORT=993</code>, <code className="font-mono text-[11px]">IMAP_USER=info@nashivaisafaris.com</code>, and <code className="font-mono text-[11px]">IMAP_PASS</code> in Vercel environment variables (and local <code className="font-mono text-[11px]">.env</code>).
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] text-[#46403A]">
              <li>Admin automatically runs a fast UID-incremental sync when you open Mail or return to the browser tab (no background polling).</li>
              <li>Optional instant push for phone-sent mail: enable &quot;Always Bcc&quot; to <code className="font-mono text-[11px]">info@eoteeza.resend.app</code> in your phone mail app so replies sent on phones appear in Admin Sent immediately via webhook.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
