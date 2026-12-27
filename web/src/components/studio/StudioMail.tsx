'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Archive,
  ArrowBendUpLeft,
  ArrowCounterClockwise,
  ArrowsClockwise,
  ArrowSquareOut,
  Check,
  Copy,
  Envelope,
  EnvelopeOpen,
  FileText,
  GearSix,
  MagnifyingGlass,
  Paperclip,
  PaperPlaneRight,
  PencilSimple,
  Star,
  Trash,
  Tray,
  X,
} from '@phosphor-icons/react'
import { formatDateShort } from '@/lib/format'
import type {
  ComposeMailDraft,
  MailConfigStatus,
  MailFolderCounts,
  MailMessage,
  MailThreadSummary,
  MailViewFolder,
} from '@/lib/mail/types'
import { useToast } from '../ToastProvider'
import { SAFARI_MAIL_TEMPLATES } from './StudioMailCompose'

const FOLDERS: { id: MailViewFolder; label: string; icon: typeof Tray }[] = [
  { id: 'inbox', label: 'Inbox', icon: Tray },
  { id: 'starred', label: 'Starred', icon: Star },
  { id: 'sent', label: 'Sent', icon: PaperPlaneRight },
  { id: 'drafts', label: 'Drafts', icon: FileText },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'trash', label: 'Trash', icon: Trash },
  { id: 'all', label: 'All Mail', icon: Envelope },
]

interface StudioMailProps {
  onCompose: (draft: ComposeMailDraft) => void
  onCountsChange: (counts: MailFolderCounts, config: MailConfigStatus | null) => void
  onOpenEnquiryByRef?: (refCode: string) => void
  reloadSignal?: number
}

function StatusDot({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2 text-[11.5px]">
      <span className="truncate text-[#5E5850]">{label}</span>
      <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-[#262421]">
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${ok ? 'bg-[#3F7A4D]' : 'bg-[#C4906E]'}`}
        />
        <span>{ok ? 'Ready' : 'Setup'}</span>
      </span>
    </div>
  )
}

function sourceLabel(source: MailMessage['source']): string {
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

export function StudioMail({
  onCompose,
  onCountsChange,
  onOpenEnquiryByRef,
  reloadSignal = 0,
}: StudioMailProps) {
  const { toast } = useToast()
  const [folder, setFolder] = useState<MailViewFolder>('inbox')
  const [query, setQuery] = useState('')
  const [threads, setThreads] = useState<MailThreadSummary[]>([])
  const [counts, setCounts] = useState<MailFolderCounts | null>(null)
  const [config, setConfig] = useState<MailConfigStatus | null>(null)
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null)
  const [messages, setMessages] = useState<MailMessage[]>([])
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [htmlMode, setHtmlMode] = useState(true)
  const [loadingList, setLoadingList] = useState(true)
  const [loadingThread, setLoadingThread] = useState(false)
  const [syncingImap, setSyncingImap] = useState(false)
  const [quickReply, setQuickReply] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [copiedKey, setCopiedKey] = useState('')

  const fetchThreads = useCallback(
    async (targetFolder: MailViewFolder, searchQuery: string) => {
      setLoadingList(true)
      try {
        const params = new URLSearchParams({ folder: targetFolder })
        if (searchQuery.trim()) params.set('q', searchQuery.trim())
        const res = await fetch(`/api/studio/mail?${params.toString()}`, { cache: 'no-store' })
        if (!res.ok) throw new Error('Failed to load mail')
        const json = (await res.json()) as {
          threads: MailThreadSummary[]
          counts: MailFolderCounts
          config: MailConfigStatus
        }
        setThreads(json.threads || [])
        setCounts(json.counts)
        setConfig(json.config)
        onCountsChange(json.counts, json.config)
      } catch {
        toast({ title: 'Could not load mailbox', tone: 'error' })
      } finally {
        setLoadingList(false)
      }
    },
    [onCountsChange, toast],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchThreads(folder, query)
    }, query ? 220 : 0)
    return () => window.clearTimeout(timer)
  }, [folder, query, reloadSignal, fetchThreads])

  const openThread = useCallback(
    async (summary: MailThreadSummary) => {
      setSelectedThreadId(summary.threadId)
      setQuickReply('')
      setLoadingThread(true)
      try {
        const res = await fetch(
          `/api/studio/mail?threadId=${encodeURIComponent(summary.threadId)}`,
          { cache: 'no-store' },
        )
        if (!res.ok) throw new Error('Failed to load conversation')
        const json = (await res.json()) as {
          messages: MailMessage[]
          config: MailConfigStatus
        }
        const loaded = json.messages || []
        setMessages(loaded)
        setConfig(json.config)
        if (loaded.length > 0) {
          setExpandedIds(new Set([loaded[loaded.length - 1].id]))
        }
        if (!summary.isRead) {
          const patchRes = await fetch(
            `/api/studio/mail/${encodeURIComponent(summary.threadId)}`,
            {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ scope: 'thread', isRead: true }),
            },
          )
          if (patchRes.ok) {
            const pJson = (await patchRes.json()) as { counts?: MailFolderCounts }
            setThreads((prev) =>
              prev.map((t) =>
                t.threadId === summary.threadId ? { ...t, isRead: true, unreadCount: 0 } : t,
              ),
            )
            if (pJson.counts) {
              setCounts(pJson.counts)
              onCountsChange(pJson.counts, json.config)
            }
          }
        }
      } catch {
        toast({ title: 'Could not open thread', tone: 'error' })
      } finally {
        setLoadingThread(false)
      }
    },
    [onCountsChange, toast],
  )

  const patchThread = async (
    threadId: string,
    patch: { isRead?: boolean; isStarred?: boolean; folder?: MailViewFolder },
    toastMsg?: string,
  ) => {
    try {
      const res = await fetch(`/api/studio/mail/${encodeURIComponent(threadId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'thread', ...patch }),
      })
      if (!res.ok) throw new Error('Update failed')
      const json = (await res.json()) as { counts?: MailFolderCounts }
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, config)
      }
      if (patch.folder && patch.folder !== folder) {
        setThreads((prev) => prev.filter((t) => t.threadId !== threadId))
        if (selectedThreadId === threadId) {
          setSelectedThreadId(null)
          setMessages([])
        }
      } else {
        setThreads((prev) =>
          prev.map((t) =>
            t.threadId === threadId
              ? {
                  ...t,
                  ...(typeof patch.isRead === 'boolean'
                    ? { isRead: patch.isRead, unreadCount: patch.isRead ? 0 : 1 }
                    : {}),
                  ...(typeof patch.isStarred === 'boolean' ? { isStarred: patch.isStarred } : {}),
                }
              : t,
          ),
        )
        if (selectedThreadId === threadId && typeof patch.isStarred === 'boolean') {
          setMessages((prev) => prev.map((m) => ({ ...m, isStarred: patch.isStarred! })))
        }
      }
      if (toastMsg) toast({ title: toastMsg, tone: 'info' })
    } catch {
      toast({ title: 'Could not update conversation', tone: 'error' })
    }
  }

  const deleteThread = async (threadId: string) => {
    try {
      const res = await fetch(
        `/api/studio/mail/${encodeURIComponent(threadId)}?scope=thread`,
        { method: 'DELETE' },
      )
      if (!res.ok) throw new Error('Delete failed')
      const json = (await res.json()) as {
        action: 'trashed' | 'deleted'
        counts?: MailFolderCounts
      }
      setThreads((prev) => prev.filter((t) => t.threadId !== threadId))
      if (selectedThreadId === threadId) {
        setSelectedThreadId(null)
        setMessages([])
      }
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, config)
      }
      toast({
        title: json.action === 'deleted' ? 'Conversation deleted permanently' : 'Moved to Trash',
        tone: 'info',
      })
    } catch {
      toast({ title: 'Could not delete conversation', tone: 'error' })
    }
  }

  const handleSyncImap = async () => {
    setSyncingImap(true)
    try {
      const res = await fetch('/api/studio/mail/sync', { method: 'POST' })
      const json = (await res.json()) as {
        configured: boolean
        synced: number
        inboxSynced: number
        sentSynced: number
        error?: string
        counts?: MailFolderCounts
      }
      if (!json.configured) {
        toast({
          title: 'IMAP not configured yet',
          description: 'Open Setup Guide to add Yatosha IMAP credentials.',
          tone: 'warning',
        })
        setSetupOpen(true)
        return
      }
      if (json.error) {
        toast({ title: 'IMAP sync issue', description: json.error, tone: 'error' })
      } else {
        toast({
          title: `Synced ${json.synced} messages from Yatosha`,
          description: `Inbox: ${json.inboxSynced} · Sent: ${json.sentSynced}`,
          tone: 'success',
        })
      }
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, config)
      }
      await fetchThreads(folder, query)
    } catch {
      toast({ title: 'Could not reach IMAP sync endpoint', tone: 'error' })
    } finally {
      setSyncingImap(false)
    }
  }

  const handleQuickReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (messages.length === 0 || !quickReply.trim()) return
    const latest = messages[messages.length - 1]
    const replyTarget =
      latest.direction === 'inbound'
        ? latest.replyTo || latest.fromEmail
        : latest.toEmails[0] || ''
    if (!replyTarget) {
      toast({ title: 'No recipient address found for reply', tone: 'warning' })
      return
    }
    const replySubject = /^re:/i.test(latest.subject) ? latest.subject : `Re: ${latest.subject}`
    setSendingReply(true)
    try {
      const res = await fetch('/api/studio/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: replyTarget,
          subject: replySubject,
          bodyText: quickReply,
          replyToMessageId: latest.id,
          threadId: latest.threadId,
          enquiryRef: latest.enquiryRef,
        }),
      })
      const json = (await res.json()) as {
        message?: MailMessage
        counts?: MailFolderCounts
        error?: string
      }
      if (!res.ok || !json.message) throw new Error(json.error || 'Could not send reply')
      setMessages((prev) => [...prev, json.message!])
      setExpandedIds((prev) => new Set([...prev, json.message!.id]))
      setQuickReply('')
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, config)
      }
      toast({ title: 'Reply sent via Resend', tone: 'success' })
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Reply failed', tone: 'error' })
    } finally {
      setSendingReply(false)
    }
  }

  const copyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(''), 1800)
    } catch {
      toast({ title: 'Copy failed', tone: 'warning' })
    }
  }

  const selectedSummary = threads.find((t) => t.threadId === selectedThreadId) || null
  const activeLatest = messages[messages.length - 1] || null

  function folderCount(id: MailViewFolder): number {
    if (!counts) return 0
    if (id === 'inbox') return counts.inboxUnread
    if (id === 'starred') return counts.starred
    if (id === 'sent') return counts.sent
    if (id === 'drafts') return counts.drafts
    if (id === 'archive') return counts.archive
    if (id === 'trash') return counts.trash
    return counts.all
  }

  const webhookUrl =
    typeof window !== 'undefined' && window.location.hostname === 'nashivaisafaris.com'
      ? 'https://nashivaisafaris.com/api/mail/inbound'
      : 'https://nashivaisafaris.com/api/mail/inbound'

  return (
    <div className="flex min-h-[calc(100dvh-110px)] flex-col gap-3">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-3.5 py-2.5">
        <div className="relative min-w-[220px] flex-1 max-w-[440px]">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#635B52]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mail, guests, or NSH reference..."
            className="h-9 w-full rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/70 pr-8 pl-9 text-[13px] text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#635B52] hover:text-[#1F1D1A]"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncingImap}
            onClick={handleSyncImap}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352] disabled:opacity-55"
          >
            <ArrowsClockwise size={14} className={syncingImap ? 'animate-spin' : ''} />
            <span>{syncingImap ? 'Syncing IMAP...' : 'Sync IMAP'}</span>
          </button>

          <button
            type="button"
            onClick={() => void fetchThreads(folder, query)}
            disabled={loadingList}
            aria-label="Refresh mail"
            title="Refresh mailbox"
            className="tactile flex h-9 w-9 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352]"
          >
            <ArrowCounterClockwise size={15} className={loadingList ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 text-[12.5px] font-medium text-[#46403A] hover:border-[#B87352] hover:text-[#1F1D1A]"
          >
            <GearSix size={14} />
            <span>Setup Guide</span>
          </button>
        </div>
      </div>

      {/* Main 3-Pane Gmail-Style Layout */}
      <div className="grid flex-1 gap-3 lg:grid-cols-12">
        {/* Left Mail Rail */}
        <aside className="flex flex-col gap-3 rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 lg:col-span-2">
          <button
            type="button"
            onClick={() =>
              onCompose({
                to: '',
                subject: '',
                bodyText: '',
              })
            }
            className="tactile inline-flex h-10 w-full items-center justify-center gap-2 rounded-[5px] bg-[#B87352] px-4 text-[13px] font-medium text-white shadow-sm hover:bg-[#9F5F41]"
          >
            <PencilSimple size={15} weight="bold" />
            <span>Compose</span>
          </button>

          <ul className="space-y-0.5">
            {FOLDERS.map((item) => {
              const Icon = item.icon
              const active = folder === item.id
              const badgeNum = folderCount(item.id)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setFolder(item.id)
                      setSelectedThreadId(null)
                      setMessages([])
                    }}
                    className={`tactile flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-[13px] ${
                      active
                        ? 'bg-[#EAE4DA] font-semibold text-[#1F1D1A]'
                        : 'font-normal text-[#46403A] hover:bg-[#F4F1EC]'
                    }`}
                  >
                    <Icon
                      size={16}
                      weight={active ? 'fill' : 'regular'}
                      className={active ? 'text-[#9A5536]' : 'text-[#635B52]'}
                    />
                    <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
                    {badgeNum > 0 && (
                      <span
                        className={
                          item.id === 'inbox'
                            ? 'rounded-full bg-[#B87352] px-1.5 py-0.5 tabular-nums text-[10.5px] font-semibold text-white'
                            : 'tabular-nums text-[11px] text-[#635B52]'
                        }
                      >
                        {badgeNum}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="mt-auto space-y-2 border-t border-[rgba(43,41,38,0.1)] pt-3">
            <div className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#867E74]">
              Channels
            </div>
            <StatusDot ok={Boolean(config?.resendSendReady)} label="Resend Send" />
            <StatusDot ok={Boolean(config?.resendInboundReady)} label="Resend Inbound" />
            <StatusDot ok={Boolean(config?.imapSyncReady)} label="Yatosha IMAP" />
          </div>
        </aside>

        {/* Thread List */}
        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.1)] px-3.5 py-2.5 text-[12px] text-[#635B52]">
            <span className="font-semibold capitalize text-[#1F1D1A]">
              {FOLDERS.find((f) => f.id === folder)?.label || folder}
            </span>
            <span className="tabular-nums">{threads.length} threads</span>
          </div>

          <div className="flex-1 divide-y divide-[rgba(43,41,38,0.08)] overflow-y-auto">
            {loadingList ? (
              <div className="px-4 py-12 text-center text-[13px] text-[#635B52]">
                Loading conversations...
              </div>
            ) : threads.length === 0 ? (
              <div className="space-y-2 px-5 py-14 text-center">
                <Envelope size={26} weight="light" className="mx-auto text-[#867E74]" />
                <p className="text-[13.5px] font-medium text-[#262421]">No messages here yet</p>
                <p className="text-[12px] leading-relaxed text-[#635B52]">
                  {config && !config.resendSendReady && !config.imapSyncReady
                    ? 'Connect Resend and Yatosha IMAP in Setup Guide to start syncing mail.'
                    : 'Incoming emails from Resend Inbound and Yatosha IMAP will appear here.'}
                </p>
              </div>
            ) : (
              threads.map((t) => {
                const isSelected = selectedThreadId === t.threadId
                return (
                  <div
                    key={t.threadId}
                    className={`flex items-start gap-2 px-3 py-2.5 transition-colors ${
                      isSelected
                        ? 'bg-[#EAE4DA]/80'
                        : !t.isRead
                          ? 'bg-[#B87352]/[0.05] hover:bg-[#F4F1EC]'
                          : 'hover:bg-[#F4F1EC]/75'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        void patchThread(t.threadId, { isStarred: !t.isStarred })
                      }
                      aria-label={t.isStarred ? 'Remove star' : 'Star conversation'}
                      className="mt-0.5 shrink-0 p-0.5 text-[#867E74] hover:text-[#B87352]"
                    >
                      <Star
                        size={14}
                        weight={t.isStarred ? 'fill' : 'regular'}
                        className={t.isStarred ? 'text-[#B87352]' : ''}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void openThread(t)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-[13px] ${
                            !t.isRead ? 'font-semibold text-[#1F1D1A]' : 'font-medium text-[#35322E]'
                          }`}
                        >
                          {t.fromName || t.fromEmail || t.toEmails[0] || 'Unknown'}
                          {t.messageCount > 1 && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#635B52]">
                              ({t.messageCount})
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 tabular-nums text-[11px] text-[#635B52]">
                          {formatDateShort(t.latestAt)}
                        </span>
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span
                          className={`truncate text-[12.5px] ${
                            !t.isRead ? 'font-semibold text-[#1F1D1A]' : 'text-[#262421]'
                          }`}
                        >
                          {t.subject}
                        </span>
                        {t.hasAttachments && (
                          <Paperclip size={11} className="shrink-0 text-[#635B52]" />
                        )}
                      </div>

                      <div className="mt-0.5 flex items-center gap-1.5">
                        <p className="min-w-0 flex-1 truncate text-[12px] text-[#635B52]">
                          {t.snippet || 'No preview text'}
                        </p>
                        {t.enquiryRef && (
                          <span className="shrink-0 rounded-[2px] border border-[#B87352]/35 bg-[#B87352]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8C4E31]">
                            {t.enquiryRef}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Thread Conversation Reader */}
        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-6">
          {!selectedThreadId || loadingThread ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center text-[13px] text-[#635B52]">
              {loadingThread ? 'Loading thread...' : 'Select a conversation to read and reply.'}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-1 items-center justify-center px-6 py-16 text-[13px] text-[#635B52]">
              No messages found in this thread.
            </div>
          ) : (
            <>
              {/* Thread Action Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-editorial text-[21px] font-semibold leading-snug text-[#1F1D1A]">
                    {activeLatest?.subject || '(No subject)'}
                  </h2>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[#635B52]">
                    <span>{messages.length} {messages.length === 1 ? 'message' : 'messages'}</span>
                    {activeLatest?.enquiryRef && (
                      <button
                        type="button"
                        onClick={() => onOpenEnquiryByRef?.(activeLatest.enquiryRef!)}
                        className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[#B87352]/40 bg-[#B87352]/10 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#8C4E31] hover:border-[#B87352]"
                      >
                        <span>{activeLatest.enquiryRef}</span>
                        <ArrowSquareOut size={11} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setHtmlMode((prev) => !prev)
                    }
                    className="tactile rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2 py-1 text-[11px] font-medium text-[#46403A] hover:border-[#B87352]"
                  >
                    {htmlMode ? 'Plain text' : 'Rich HTML'}
                  </button>

                  {selectedSummary && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          void patchThread(
                            selectedThreadId,
                            { isRead: !selectedSummary.isRead },
                            selectedSummary.isRead ? 'Marked unread' : 'Marked read',
                          )
                        }
                        title={selectedSummary.isRead ? 'Mark unread' : 'Mark read'}
                        className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352]"
                      >
                        {selectedSummary.isRead ? <Envelope size={14} /> : <EnvelopeOpen size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void patchThread(
                            selectedThreadId,
                            { folder: folder === 'archive' ? 'inbox' : 'archive' },
                            folder === 'archive' ? 'Moved to Inbox' : 'Archived',
                          )
                        }
                        title={folder === 'archive' ? 'Move to Inbox' : 'Archive'}
                        className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352]"
                      >
                        <Archive size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteThread(selectedThreadId)}
                        title={folder === 'trash' ? 'Delete permanently' : 'Move to Trash'}
                        className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B84A39] hover:text-[#B84A39]"
                      >
                        <Trash size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Conversation Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.map((msg) => {
                  const isExpanded = expandedIds.has(msg.id)
                  const isDraft = msg.folder === 'drafts'
                  return (
                    <article
                      key={msg.id}
                      className="overflow-hidden rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedIds((prev) => {
                            const next = new Set(prev)
                            if (next.has(msg.id)) next.delete(msg.id)
                            else next.add(msg.id)
                            return next
                          })
                        }
                        className="flex w-full items-center justify-between gap-3 bg-[#F4F1EC]/50 px-3.5 py-2.5 text-left hover:bg-[#F4F1EC]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[13px] font-semibold text-[#1F1D1A]">
                              {msg.fromName || msg.fromEmail || 'Draft'}
                            </span>
                            <span className="rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-1.5 py-0.5 text-[10px] font-medium text-[#635B52]">
                              {sourceLabel(msg.source)}
                            </span>
                          </div>
                          {!isExpanded ? (
                            <p className="truncate text-[12px] text-[#635B52]">{msg.snippet}</p>
                          ) : (
                            <p className="truncate text-[11.5px] text-[#635B52]">
                              To: {msg.toEmails.join(', ') || 'None'}
                              {msg.ccEmails.length > 0 ? ` · Cc: ${msg.ccEmails.join(', ')}` : ''}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 tabular-nums text-[11.5px] text-[#635B52]">
                          {formatDateShort(msg.receivedAt)}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="space-y-3 border-t border-[rgba(43,41,38,0.08)] p-4">
                          {htmlMode && msg.bodyHtml ? (
                            <iframe
                              sandbox=""
                              title={`Email body ${msg.subject}`}
                              srcDoc={`<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Inter,Arial,sans-serif;font-size:13.5px;line-height:1.6;color:#262421;margin:0;padding:4px;word-break:break-word;}img{max-width:100%;height:auto;}</style></head><body>${msg.bodyHtml}</body></html>`}
                              className="min-h-[180px] w-full rounded-[3px] border-0 bg-white"
                            />
                          ) : (
                            <pre className="whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-[#262421]">
                              {msg.bodyText || msg.snippet || '(Empty message)'}
                            </pre>
                          )}

                          {msg.attachments.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 border-t border-[rgba(43,41,38,0.08)] pt-3">
                              {msg.attachments.map((att) => (
                                <a
                                  key={att.id}
                                  href={`/api/studio/mail/attachments/${encodeURIComponent(att.id)}`}
                                  className="tactile inline-flex items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-2.5 py-1.5 text-[12px] text-[#1F1D1A] hover:border-[#B87352]"
                                >
                                  <Paperclip size={12} className="text-[#8C4E31]" />
                                  <span className="max-w-[200px] truncate">{att.filename}</span>
                                  <span className="tabular-nums text-[11px] text-[#635B52]">
                                    ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                                  </span>
                                </a>
                              ))}
                            </div>
                          )}

                          {isDraft && (
                            <button
                              type="button"
                              onClick={() =>
                                onCompose({
                                  draftId: msg.id,
                                  to: msg.toEmails.join(', '),
                                  cc: msg.ccEmails.join(', '),
                                  bcc: msg.bccEmails.join(', '),
                                  subject: msg.subject,
                                  bodyText: msg.bodyText,
                                  threadId: msg.threadId,
                                  enquiryRef: msg.enquiryRef,
                                })
                              }
                              className="tactile inline-flex items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#9F5F41]"
                            >
                              <PencilSimple size={13} />
                              <span>Resume draft</span>
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>

              {/* Inline Quick Reply */}
              <form
                onSubmit={handleQuickReply}
                className="space-y-2 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/75 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#635B52]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#262421]">
                    <ArrowBendUpLeft size={14} className="text-[#8C4E31]" />
                    <span>Quick reply</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SAFARI_MAIL_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          setQuickReply((prev) => (prev.trim() ? `${prev.trim()}\n\n${tpl.body}` : tpl.body))
                        }
                        className="rounded-full border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-0.5 text-[11px] text-[#46403A] hover:border-[#B87352] hover:text-[#1F1D1A]"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={3}
                  value={quickReply}
                  onChange={(e) => setQuickReply(e.target.value)}
                  placeholder="Write a reply directly from Admin..."
                  className="w-full resize-none rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3 py-2 text-[13px] text-[#1F1D1A] placeholder-[#867E74] outline-none focus:border-[#B87352]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeLatest) return
                      const replyTo =
                        activeLatest.direction === 'inbound'
                          ? activeLatest.replyTo || activeLatest.fromEmail
                          : activeLatest.toEmails[0] || ''
                      onCompose({
                        to: replyTo,
                        subject: /^re:/i.test(activeLatest.subject)
                          ? activeLatest.subject
                          : `Re: ${activeLatest.subject}`,
                        bodyText: quickReply,
                        replyToMessageId: activeLatest.id,
                        threadId: activeLatest.threadId,
                        enquiryRef: activeLatest.enquiryRef,
                      })
                    }}
                    className="text-[12px] font-medium text-[#5E5850] hover:text-[#B87352]"
                  >
                    Open full composer (CC / attachments)
                  </button>
                  <button
                    type="submit"
                    disabled={sendingReply || !quickReply.trim()}
                    className="tactile inline-flex h-8.5 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-50"
                  >
                    <PaperPlaneRight size={13} weight="fill" />
                    <span>{sendingReply ? 'Sending...' : 'Send reply'}</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {/* Setup & DNS Guide Modal */}
      {setupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mail Hub Setup Guide"
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
        >
          <div
            onClick={() => setSetupOpen(false)}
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
                onClick={() => setSetupOpen(false)}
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
                <div className="font-semibold text-[#1F1D1A]">2. Yatosha cPanel DNS &amp; Forwarder (Option A)</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12.5px] text-[#46403A]">
                  <li>Add Resend&apos;s <code className="font-mono text-[11px]">resend._domainkey</code> and <code className="font-mono text-[11px]">send.nashivaisafaris.com</code> records in Yatosha Zone Editor.</li>
                  <li>Do NOT edit the root MX record pointing to <code className="font-mono text-[11px]">mail.nashivaisafaris.com</code>.</li>
                  <li>In cPanel Forwarders, forward a copy of <code className="font-mono text-[11px]">info@nashivaisafaris.com</code> to your Resend inbound address (<code className="font-mono text-[11px]">*.resend.app</code>).</li>
                </ul>
              </div>

              <div className="rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/70 p-3.5">
                <div className="font-semibold text-[#1F1D1A]">3. Yatosha IMAP Two-Way Sync (Option B)</div>
                <p className="mt-1 text-[12.5px] text-[#46403A]">
                  Set <code className="font-mono text-[11px]">IMAP_HOST=mail.nashivaisafaris.com</code>, <code className="font-mono text-[11px]">IMAP_PORT=993</code>, <code className="font-mono text-[11px]">IMAP_USER=info@nashivaisafaris.com</code>, and <code className="font-mono text-[11px]">IMAP_PASS</code> in Vercel environment variables (and local <code className="font-mono text-[11px]">.env</code>) so replies sent from phones sync into Admin.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
