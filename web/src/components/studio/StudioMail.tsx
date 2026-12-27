'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  ArrowBendUpLeft,
  ArrowLeft,
  ArrowsClockwise,
  ArrowSquareOut,
  CaretDown,
  Check,
  DownloadSimple,
  Envelope,
  EnvelopeOpen,
  FileText,
  GearSix,
  MagnifyingGlass,
  Minus,
  Paperclip,
  PaperPlaneRight,
  PencilSimple,
  Star,
  Trash,
  Tray,
  X,
} from '@phosphor-icons/react'
import { formatMailFullTime, formatMailListTime, formatRelativeShort } from '@/lib/format'
import type {
  ComposeMailDraft,
  MailAttachmentMeta,
  MailConfigStatus,
  MailFolderCounts,
  MailMessage,
  MailThreadSummary,
  MailViewFolder,
} from '@/lib/mail/types'
import { CustomSelect } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { StudioMailAttachmentModal } from './StudioMailAttachmentModal'
import {
  SAFARI_MAIL_TEMPLATE_OPTIONS,
  SAFARI_MAIL_TEMPLATES,
} from './StudioMailCompose'
import {
  avatarToneClass,
  buildSafeEmailSrcDoc,
  formatDisplayRecipients,
  MAIL_FOLDERS,
  senderInitials,
  sourceLabel,
  StudioMailSetupModal,
} from './StudioMailSetupModal'

interface StudioMailProps {
  onCompose: (draft: ComposeMailDraft) => void
  onCountsChange: (counts: MailFolderCounts, config: MailConfigStatus | null) => void
  onOpenEnquiryByRef?: (refCode: string) => void
  reloadSignal?: number
  realtimeLive?: boolean
  initialThreadId?: string | null
  onClearInitialThread?: () => void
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

export function StudioMail({
  onCompose,
  onCountsChange,
  onOpenEnquiryByRef,
  reloadSignal = 0,
  realtimeLive = false,
  initialThreadId = null,
  onClearInitialThread,
}: StudioMailProps) {
  const { toast } = useToast()
  const [folder, setFolder] = useState<MailViewFolder>('inbox')
  const [mailFilter, setMailFilter] = useState<
    'all' | 'read' | 'unread' | 'starred' | 'unstarred' | 'enquiries' | 'attachments'
  >('all')
  const [filterMenuOpen, setFilterMenuOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkBusy, setBulkBusy] = useState(false)
  const filterMenuRef = useRef<HTMLDivElement | null>(null)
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
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [replyOpen, setReplyOpen] = useState(false)
  const [quickReply, setQuickReply] = useState('')
  const [quickTemplateId, setQuickTemplateId] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [previewAttachment, setPreviewAttachment] = useState<MailAttachmentMeta | null>(null)
  const replyInputRef = useRef<HTMLTextAreaElement | null>(null)
  const lastAutoSyncRef = useRef<number>(0)
  const folderRef = useRef<MailViewFolder>(folder)
  const queryRef = useRef<string>(query)
  const configRef = useRef<MailConfigStatus | null>(config)

  useEffect(() => {
    folderRef.current = folder
  }, [folder])
  useEffect(() => {
    queryRef.current = query
  }, [query])
  useEffect(() => {
    configRef.current = config
  }, [config])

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

  useEffect(() => {
    if (replyOpen) {
      window.setTimeout(() => replyInputRef.current?.focus(), 20)
    }
  }, [replyOpen])

  useEffect(() => {
    if (!filterMenuOpen) return
    const onOutside = (e: MouseEvent) => {
      if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) {
        setFilterMenuOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilterMenuOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      document.removeEventListener('keydown', onKey)
    }
  }, [filterMenuOpen])

  const openThread = useCallback(
    async (summary: MailThreadSummary) => {
      setSelectedThreadId(summary.threadId)
      setReplyOpen(false)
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

  useEffect(() => {
    if (!initialThreadId) return
    const match = threads.find((t) => t.threadId === initialThreadId)
    if (match) {
      void openThread(match)
      onClearInitialThread?.()
      return
    }
    setFolder('inbox')
    setSelectedThreadId(initialThreadId)
    setLoadingThread(true)
    fetch(`/api/studio/mail?threadId=${encodeURIComponent(initialThreadId)}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (json: { messages?: MailMessage[]; config?: MailConfigStatus } | null) => {
        if (!json) return
        const loaded = json.messages || []
        setMessages(loaded)
        if (json.config) setConfig(json.config)
        if (loaded.length > 0) {
          setExpandedIds(new Set([loaded[loaded.length - 1].id]))
        }
        const patchRes = await fetch(
          `/api/studio/mail/${encodeURIComponent(initialThreadId)}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scope: 'thread', isRead: true }),
          },
        )
        if (patchRes.ok) {
          const pJson = (await patchRes.json()) as { counts?: MailFolderCounts }
          if (pJson.counts) {
            setCounts(pJson.counts)
            onCountsChange(pJson.counts, json.config || null)
          }
          setThreads((prev) =>
            prev.map((t) =>
              t.threadId === initialThreadId ? { ...t, isRead: true, unreadCount: 0 } : t,
            ),
          )
        }
      })
      .finally(() => {
        setLoadingThread(false)
        onClearInitialThread?.()
      })
  }, [initialThreadId, onClearInitialThread, onCountsChange, openThread, threads])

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
          setReplyOpen(false)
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
        setReplyOpen(false)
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

  const runAutoSync = useCallback(async () => {
    const now = Date.now()
    if (now - lastAutoSyncRef.current < 60_000) return
    lastAutoSyncRef.current = now
    setSyncingImap(true)
    try {
      const res = await fetch('/api/studio/mail/sync?auto=1', { method: 'POST' })
      if (!res.ok) return
      const json = (await res.json()) as {
        configured: boolean
        synced: number
        skipped?: boolean
        error?: string
        counts?: MailFolderCounts
      }
      if (!json.configured || json.error) return
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      setLastSyncedAt(stamp)
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, configRef.current)
      }
      if (json.synced > 0) {
        await fetchThreads(folderRef.current, queryRef.current)
      }
    } catch {
      // Silent background sync on open/focus
    } finally {
      setSyncingImap(false)
    }
  }, [fetchThreads, onCountsChange])

  useEffect(() => {
    void runAutoSync()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runAutoSync()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [runAutoSync])

  const handleManualRefresh = async () => {
    setSyncingImap(true)
    lastAutoSyncRef.current = Date.now()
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
        await fetchThreads(folder, query)
        return
      }
      if (json.error) {
        toast({ title: 'IMAP sync issue', description: json.error, tone: 'error' })
      } else {
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
        if (json.synced > 0) {
          toast({
            title: `Synced ${json.synced} new ${json.synced === 1 ? 'message' : 'messages'}`,
            description: `Inbox: ${json.inboxSynced} · Sent: ${json.sentSynced}`,
            tone: 'success',
          })
        } else {
          toast({ title: 'Mailbox is up to date', tone: 'info' })
        }
      }
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, config)
      }
      await fetchThreads(folder, query)
    } catch {
      toast({ title: 'Could not refresh mailbox', tone: 'error' })
    } finally {
      setSyncingImap(false)
    }
  }

  const activeLatest = messages[messages.length - 1] || null
  const replyTarget = activeLatest
    ? activeLatest.direction === 'inbound'
      ? activeLatest.replyTo || activeLatest.fromEmail
      : activeLatest.toEmails[0] || ''
    : ''

  const handleQuickReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeLatest || !quickReply.trim()) return
    if (!replyTarget) {
      toast({ title: 'No recipient address found for reply', tone: 'warning' })
      return
    }
    const replySubject = /^re:/i.test(activeLatest.subject)
      ? activeLatest.subject
      : `Re: ${activeLatest.subject}`
    setSendingReply(true)
    try {
      const res = await fetch('/api/studio/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: replyTarget,
          subject: replySubject,
          bodyText: quickReply,
          replyToMessageId: activeLatest.id,
          threadId: activeLatest.threadId,
          enquiryRef: activeLatest.enquiryRef,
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
      setQuickTemplateId('')
      setReplyOpen(false)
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

  const openFullComposerForReply = () => {
    if (!activeLatest) return
    onCompose({
      to: replyTarget,
      subject: /^re:/i.test(activeLatest.subject)
        ? activeLatest.subject
        : `Re: ${activeLatest.subject}`,
      bodyText: quickReply,
      replyToMessageId: activeLatest.id,
      threadId: activeLatest.threadId,
      enquiryRef: activeLatest.enquiryRef,
    })
  }

  const selectFolder = (nextFolder: MailViewFolder) => {
    setFolder(nextFolder)
    setMailFilter('all')
    setSelectedIds(new Set())
    setSelectedThreadId(null)
    setMessages([])
    setReplyOpen(false)
  }

  const filteredThreads = useMemo(() => {
    switch (mailFilter) {
      case 'read':
        return threads.filter((t) => t.isRead)
      case 'unread':
        return threads.filter((t) => !t.isRead)
      case 'starred':
        return threads.filter((t) => t.isStarred)
      case 'unstarred':
        return threads.filter((t) => !t.isStarred)
      case 'enquiries':
        return threads.filter((t) => Boolean(t.enquiryRef))
      case 'attachments':
        return threads.filter((t) => t.hasAttachments)
      default:
        return threads
    }
  }, [threads, mailFilter])

  const FILTER_OPTIONS: {
    id: 'all' | 'read' | 'unread' | 'starred' | 'unstarred' | 'enquiries' | 'attachments'
    label: string
    count: number
  }[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: threads.length },
      { id: 'read', label: 'Read', count: threads.filter((t) => t.isRead).length },
      { id: 'unread', label: 'Unread', count: threads.filter((t) => !t.isRead).length },
      { id: 'starred', label: 'Starred', count: threads.filter((t) => t.isStarred).length },
      { id: 'unstarred', label: 'Unstarred', count: threads.filter((t) => !t.isStarred).length },
      { id: 'enquiries', label: 'Enquiries', count: threads.filter((t) => Boolean(t.enquiryRef)).length },
      { id: 'attachments', label: 'Attachments', count: threads.filter((t) => t.hasAttachments).length },
    ],
    [threads],
  )

  const activeFilterLabel =
    mailFilter === 'all'
      ? ''
      : FILTER_OPTIONS.find((o) => o.id === mailFilter)?.label || mailFilter

  const visibleSelectedCount = useMemo(
    () => filteredThreads.filter((t) => selectedIds.has(t.threadId)).length,
    [filteredThreads, selectedIds],
  )
  const allVisibleSelected =
    filteredThreads.length > 0 && visibleSelectedCount === filteredThreads.length
  const someVisibleSelected = visibleSelectedCount > 0 && !allVisibleSelected

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredThreads.map((t) => t.threadId)))
    }
  }

  const toggleSelectOne = (threadId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(threadId)) next.delete(threadId)
      else next.add(threadId)
      return next
    })
  }

  const handleBulkAction = async (
    action: 'read' | 'unread' | 'archive' | 'inbox' | 'trash' | 'delete',
  ) => {
    const ids = Array.from(selectedIds)
    if (ids.length === 0 || bulkBusy) return
    setBulkBusy(true)
    try {
      const res = await fetch('/api/studio/mail/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadIds: ids, action }),
      })
      const json = (await res.json()) as {
        ok?: boolean
        counts?: MailFolderCounts
        error?: string
      }
      if (!res.ok) throw new Error(json.error || 'Bulk update failed')
      const idSet = new Set(ids)
      const labelCount = `${ids.length} ${ids.length === 1 ? 'thread' : 'threads'}`

      if (action === 'read' || action === 'unread') {
        const isRead = action === 'read'
        setThreads((prev) =>
          prev.map((t) =>
            idSet.has(t.threadId) ? { ...t, isRead, unreadCount: isRead ? 0 : 1 } : t,
          ),
        )
        toast({ title: `Marked ${labelCount} ${isRead ? 'read' : 'unread'}`, tone: 'info' })
      } else {
        setThreads((prev) => prev.filter((t) => !idSet.has(t.threadId)))
        if (selectedThreadId && idSet.has(selectedThreadId)) {
          setSelectedThreadId(null)
          setMessages([])
          setReplyOpen(false)
        }
        const msg =
          action === 'delete'
            ? `Permanently deleted ${labelCount}`
            : action === 'trash'
              ? `Moved ${labelCount} to Trash`
              : action === 'archive'
                ? `Archived ${labelCount}`
                : `Moved ${labelCount} to Inbox`
        toast({ title: msg, tone: 'info' })
      }

      setSelectedIds(new Set())
      if (json.counts) {
        setCounts(json.counts)
        onCountsChange(json.counts, config)
      }
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : 'Bulk action failed',
        tone: 'error',
      })
    } finally {
      setBulkBusy(false)
    }
  }

  const selectedSummary = threads.find((t) => t.threadId === selectedThreadId) || null
  const activeFolderLabel = MAIL_FOLDERS.find((f) => f.id === folder)?.label || folder
  const expandedCount = messages.filter((m) => expandedIds.has(m.id)).length
  const singleExpandedCard = expandedCount === 1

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

  const webhookUrl = 'https://nashivaisafaris.com/api/mail/inbound'

  return (
    <div className="flex flex-col gap-2.5 lg:h-[calc(100dvh-88px)] lg:overflow-hidden">
      {/* Top Action Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-3 py-2">
        <div className="relative min-w-[200px] max-w-[440px] flex-1">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#635B52]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mail, guests, or NSH reference..."
            className="h-8.5 w-full rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/70 pr-8 pl-9 text-[13px] text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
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

        <div className="flex flex-wrap items-center gap-1.5">
          {(config?.imapSyncReady || realtimeLive) && (
            <span className="hidden items-center gap-1.5 rounded-full border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] px-2.5 py-1 text-[11px] font-medium text-[#5E5850] sm:inline-flex">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${syncingImap ? 'animate-pulse bg-[#B87352]' : 'bg-[#3F7A4D]'}`}
              />
              <span>
                {syncingImap
                  ? 'Syncing...'
                  : realtimeLive
                    ? 'Live'
                    : lastSyncedAt
                      ? `Synced ${lastSyncedAt}`
                      : 'Auto-sync'}
              </span>
            </span>
          )}

          <button
            type="button"
            disabled={syncingImap || loadingList}
            onClick={() => void handleManualRefresh()}
            title="Check for new messages now"
            className="tactile inline-flex h-8.5 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352] disabled:opacity-55"
          >
            <ArrowsClockwise
              size={14}
              className={syncingImap || loadingList ? 'animate-spin' : ''}
            />
            <span>{syncingImap ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="tactile inline-flex h-8.5 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 text-[12.5px] font-medium text-[#46403A] hover:border-[#B87352] hover:text-[#1F1D1A]"
          >
            <GearSix size={14} />
            <span>Setup Guide</span>
          </button>
        </div>
      </div>

      {/* Mobile Compact Folder Strip */}
      <div className="flex shrink-0 items-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => onCompose({ to: '', subject: '', bodyText: '' })}
          className="tactile inline-flex h-8.5 shrink-0 items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3 text-[12.5px] font-medium text-white shadow-sm hover:bg-[#9F5F41]"
        >
          <PencilSimple size={14} weight="bold" />
          <span>Compose</span>
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-0.5">
          {MAIL_FOLDERS.map((item) => {
            const active = folder === item.id
            const badgeNum = folderCount(item.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectFolder(item.id)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[12px] ${
                  active
                    ? 'border-[#B87352]/40 bg-[#EAE4DA] font-semibold text-[#1F1D1A]'
                    : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] text-[#46403A]'
                }`}
              >
                <span>{item.label}</span>
                {badgeNum > 0 && (
                  <span className="tabular-nums text-[10.5px] text-[#8C4E31]">{badgeNum}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main 3-Pane Gmail-Style Split Workspace */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12 lg:overflow-hidden">
        {/* Left Mail Rail (Desktop) */}
        <aside className="hidden min-h-0 flex-col gap-3 overflow-y-auto rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3 lg:col-span-2 lg:flex">
          <button
            type="button"
            onClick={() => onCompose({ to: '', subject: '', bodyText: '' })}
            className="tactile inline-flex h-9.5 w-full shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#B87352] px-4 text-[13px] font-medium text-white shadow-sm hover:bg-[#9F5F41]"
          >
            <PencilSimple size={15} weight="bold" />
            <span>Compose</span>
          </button>

          <ul className="space-y-0.5">
            {MAIL_FOLDERS.map((item) => {
              const Icon = item.icon
              const active = folder === item.id
              const badgeNum = folderCount(item.id)
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => selectFolder(item.id)}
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

          <div className="mt-auto shrink-0 space-y-2 border-t border-[rgba(43,41,38,0.1)] pt-3">
            <div className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#867E74]">
              Channels
            </div>
            <StatusDot ok={Boolean(config?.resendSendReady)} label="Resend Send" />
            <StatusDot ok={Boolean(config?.resendInboundReady)} label="Resend Inbound" />
            <StatusDot ok={Boolean(config?.imapSyncReady)} label="Yatosha IMAP" />
          </div>
        </aside>

        {/* Thread List */}
        <section
          className={`min-h-[420px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-4 lg:flex lg:min-h-0 ${
            selectedThreadId ? 'hidden' : 'flex'
          }`}
        >
          {/* Thread List Header with Gmail-Style Select All + Filter Dropdown */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] px-3 py-2 text-[12px] text-[#635B52]">
            <div className="flex min-w-0 items-center gap-2">
              <div ref={filterMenuRef} className="relative flex shrink-0 items-center">
                <div className="flex items-center rounded-[4px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] hover:border-[#B87352]">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={allVisibleSelected ? true : someVisibleSelected ? 'mixed' : false}
                    aria-label="Select all visible threads"
                    title="Select all visible threads"
                    onClick={toggleSelectAll}
                    disabled={filteredThreads.length === 0}
                    className="flex h-6.5 w-6.5 items-center justify-center rounded-l-[3px] hover:bg-[#F4F1EC] disabled:opacity-40"
                  >
                    <span
                      className={`flex h-3.5 w-3.5 items-center justify-center rounded-[2.5px] border transition-colors ${
                        allVisibleSelected || someVisibleSelected
                          ? 'border-[#B87352] bg-[#B87352] text-white'
                          : 'border-[rgba(43,41,38,0.34)] bg-[#FCFBF8]'
                      }`}
                    >
                      {allVisibleSelected ? (
                        <Check size={9} weight="bold" />
                      ) : someVisibleSelected ? (
                        <Minus size={9} weight="bold" />
                      ) : null}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={filterMenuOpen}
                    aria-label="Filter conversations"
                    title="Filter conversations"
                    onClick={() => setFilterMenuOpen((open) => !open)}
                    className="flex h-6.5 w-5 items-center justify-center rounded-r-[3px] border-l border-[rgba(43,41,38,0.12)] text-[#5E5850] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]"
                  >
                    <CaretDown size={11} weight="bold" />
                  </button>
                </div>

                {filterMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Filter mail"
                    className="absolute top-[calc(100%+4px)] left-0 z-40 w-44 overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] py-1 shadow-[0_12px_32px_rgba(29,28,25,0.16)]"
                  >
                    {FILTER_OPTIONS.map((opt) => {
                      const isActive = mailFilter === opt.id
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMailFilter(opt.id)
                            setSelectedIds(new Set())
                            setFilterMenuOpen(false)
                          }}
                          className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] transition-colors ${
                            isActive
                              ? 'bg-[#EAE4DA]/80 font-semibold text-[#1F1D1A]'
                              : 'text-[#35322E] hover:bg-[#F4F1EC]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="tabular-nums text-[11px] text-[#867E74]">
                            {opt.count}
                          </span>
                        </button>
                      )
                    })}
                    {selectedIds.size > 0 && (
                      <>
                        <div className="my-1 border-t border-[rgba(43,41,38,0.1)]" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setSelectedIds(new Set())
                            setFilterMenuOpen(false)
                          }}
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] text-[#5E5850] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]"
                        >
                          <span>None</span>
                          <span className="text-[11px] text-[#867E74]">Clear</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <span className="truncate font-semibold text-[#1F1D1A]">
                {selectedIds.size > 0 ? `${selectedIds.size} selected` : activeFolderLabel}
              </span>

              {selectedIds.size === 0 && mailFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => {
                    setMailFilter('all')
                    setSelectedIds(new Set())
                  }}
                  title="Clear filter"
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#B87352]/35 bg-[#B87352]/10 px-2 py-0.5 text-[10.5px] font-medium text-[#8C4E31] hover:border-[#B87352]"
                >
                  <span>{activeFilterLabel}</span>
                  <X size={10} />
                </button>
              )}
            </div>

            {selectedIds.size > 0 ? (
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleBulkAction('read')}
                  title="Mark selected read"
                  aria-label="Mark selected read"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[3px] text-[#46403A] hover:bg-[#EAE4DA] hover:text-[#1F1D1A] disabled:opacity-45"
                >
                  <EnvelopeOpen size={13.5} />
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleBulkAction('unread')}
                  title="Mark selected unread"
                  aria-label="Mark selected unread"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[3px] text-[#46403A] hover:bg-[#EAE4DA] hover:text-[#1F1D1A] disabled:opacity-45"
                >
                  <Envelope size={13.5} />
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    void handleBulkAction(
                      folder === 'archive' || folder === 'trash' ? 'inbox' : 'archive',
                    )
                  }
                  title={
                    folder === 'archive' || folder === 'trash'
                      ? 'Move selected to Inbox'
                      : 'Archive selected'
                  }
                  aria-label={
                    folder === 'archive' || folder === 'trash'
                      ? 'Move selected to Inbox'
                      : 'Archive selected'
                  }
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[3px] text-[#46403A] hover:bg-[#EAE4DA] hover:text-[#1F1D1A] disabled:opacity-45"
                >
                  {folder === 'archive' || folder === 'trash' ? (
                    <Tray size={13.5} />
                  ) : (
                    <Archive size={13.5} />
                  )}
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => void handleBulkAction(folder === 'trash' ? 'delete' : 'trash')}
                  title={
                    folder === 'trash'
                      ? 'Delete selected permanently'
                      : 'Move selected to Trash'
                  }
                  aria-label={
                    folder === 'trash'
                      ? 'Delete selected permanently'
                      : 'Move selected to Trash'
                  }
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[3px] text-[#46403A] hover:bg-[#F5E4E1] hover:text-[#B84A39] disabled:opacity-45"
                >
                  <Trash size={13.5} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  title="Clear selection"
                  aria-label="Clear selection"
                  className="flex h-6.5 w-6.5 items-center justify-center rounded-[3px] text-[#635B52] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <span className="shrink-0 tabular-nums">
                {mailFilter === 'all'
                  ? `${threads.length} ${threads.length === 1 ? 'thread' : 'threads'}`
                  : `${filteredThreads.length} of ${threads.length}`}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1 divide-y divide-[rgba(43,41,38,0.08)] overflow-y-auto">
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
            ) : filteredThreads.length === 0 ? (
              <div className="space-y-2.5 px-5 py-14 text-center">
                <p className="text-[13px] font-medium text-[#262421]">
                  No conversations match this filter
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMailFilter('all')
                    setSelectedIds(new Set())
                  }}
                  className="tactile rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 py-1 text-[12px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
                >
                  Show all
                </button>
              </div>
            ) : (
              filteredThreads.map((t) => {
                const isSelected = selectedThreadId === t.threadId
                const isChecked = selectedIds.has(t.threadId)
                const displaySender = t.fromName || t.fromEmail || t.toEmails[0] || 'Unknown'
                return (
                  <div
                    key={t.threadId}
                    className={`group relative flex items-start gap-2 px-3 py-2.5 transition-colors ${
                      isChecked
                        ? 'bg-[#B87352]/[0.09]'
                        : isSelected
                          ? 'bg-[#EAE4DA]/85'
                          : !t.isRead
                            ? 'bg-[#B87352]/[0.05] hover:bg-[#F4F1EC]'
                            : 'hover:bg-[#F4F1EC]/80'
                    }`}
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      aria-label={`Select ${displaySender}: ${t.subject}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleSelectOne(t.threadId)
                      }}
                      className={`mt-2 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition-colors ${
                        isChecked
                          ? 'border-[#B87352] bg-[#B87352] text-white'
                          : 'border-[rgba(43,41,38,0.24)] bg-[#FCFBF8] hover:border-[#B87352]'
                      }`}
                    >
                      {isChecked && <Check size={10} weight="bold" />}
                    </button>

                    <div className="relative mt-0.5 shrink-0">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[10.5px] font-semibold ${avatarToneClass(displaySender)}`}
                      >
                        {senderInitials(displaySender)}
                      </span>
                      {!t.isRead && (
                        <span
                          aria-label="Unread"
                          className="absolute -top-0.5 -left-0.5 h-2 w-2 rounded-full bg-[#B87352] ring-2 ring-[#FCFBF8]"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => void openThread(t)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate text-[12.5px] ${
                            !t.isRead ? 'font-semibold text-[#1F1D1A]' : 'font-medium text-[#35322E]'
                          }`}
                        >
                          {displaySender}
                          {t.messageCount > 1 && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#635B52]">
                              ({t.messageCount})
                            </span>
                          )}
                        </span>
                        <span
                          title={formatMailFullTime(t.latestAt)}
                          className="shrink-0 tabular-nums text-[10.5px] text-[#635B52] lg:group-hover:opacity-0"
                        >
                          {formatMailListTime(t.latestAt)}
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
                        <p className="min-w-0 flex-1 truncate text-[11.5px] text-[#635B52]">
                          {t.snippet || 'No preview text'}
                        </p>
                        {t.enquiryRef && (
                          <span className="shrink-0 rounded-[2px] border border-[#B87352]/35 bg-[#B87352]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#8C4E31]">
                            {t.enquiryRef}
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="absolute top-2 right-2.5 flex items-center gap-0.5">
                      <div className="hidden items-center gap-0.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]/95 px-0.5 py-0.5 shadow-sm lg:group-hover:flex">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            void patchThread(
                              t.threadId,
                              { folder: folder === 'archive' ? 'inbox' : 'archive' },
                              folder === 'archive' ? 'Moved to Inbox' : 'Archived',
                            )
                          }}
                          title={folder === 'archive' ? 'Move to Inbox' : 'Archive'}
                          aria-label={folder === 'archive' ? 'Move to Inbox' : 'Archive'}
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                        >
                          <Archive size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            void patchThread(t.threadId, { isRead: !t.isRead })
                          }}
                          title={t.isRead ? 'Mark unread' : 'Mark read'}
                          aria-label={t.isRead ? 'Mark unread' : 'Mark read'}
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                        >
                          {t.isRead ? <Envelope size={13} /> : <EnvelopeOpen size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            void deleteThread(t.threadId)
                          }}
                          title={folder === 'trash' ? 'Delete permanently' : 'Move to Trash'}
                          aria-label={folder === 'trash' ? 'Delete permanently' : 'Move to Trash'}
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#F5E4E1] hover:text-[#B84A39]"
                        >
                          <Trash size={13} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => void patchThread(t.threadId, { isStarred: !t.isStarred })}
                        aria-label={t.isStarred ? 'Remove star' : 'Star conversation'}
                        className={`flex h-6 w-6 items-center justify-center rounded-[3px] hover:bg-[#EAE4DA] ${
                          t.isStarred
                            ? 'text-[#B87352]'
                            : 'text-[#867E74] lg:opacity-0 lg:group-hover:opacity-100'
                        }`}
                      >
                        <Star size={13} weight={t.isStarred ? 'fill' : 'regular'} />
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Thread Conversation Reader */}
        <section
          className={`min-h-[480px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-6 lg:flex lg:min-h-0 ${
            selectedThreadId ? 'flex' : 'hidden'
          }`}
        >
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
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 px-4 py-2.5">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedThreadId(null)
                      setMessages([])
                      setReplyOpen(false)
                    }}
                    aria-label={`Back to ${activeFolderLabel}`}
                    className="tactile mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] lg:hidden"
                  >
                    <ArrowLeft size={14} />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-editorial text-[20px] font-semibold leading-snug text-[#1F1D1A]">
                      {activeLatest?.subject || '(No subject)'}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-[#635B52]">
                      <span>
                        {messages.length} {messages.length === 1 ? 'message' : 'messages'}
                      </span>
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
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHtmlMode((prev) => !prev)}
                    className="tactile rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1 text-[11px] font-medium text-[#46403A] hover:border-[#B87352]"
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
                        className="tactile flex h-7.5 w-7.5 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352]"
                      >
                        {selectedSummary.isRead ? (
                          <Envelope size={14} />
                        ) : (
                          <EnvelopeOpen size={14} />
                        )}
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
                        className="tactile flex h-7.5 w-7.5 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352]"
                      >
                        <Archive size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteThread(selectedThreadId)}
                        title={folder === 'trash' ? 'Delete permanently' : 'Move to Trash'}
                        className="tactile flex h-7.5 w-7.5 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B84A39] hover:text-[#B84A39]"
                      >
                        <Trash size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Conversation Messages */}
              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5">
                {messages.map((msg) => {
                  const isExpanded = expandedIds.has(msg.id)
                  const isDraft = msg.folder === 'drafts'
                  const msgSender = msg.fromName || msg.fromEmail || 'Draft'
                  const expandCardToFill = isExpanded && singleExpandedCard
                  return (
                    <article
                      key={msg.id}
                      className={`overflow-hidden rounded-[5px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] ${
                        expandCardToFill ? 'flex min-h-[280px] flex-1 flex-col lg:min-h-0' : 'shrink-0'
                      }`}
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
                        className="flex w-full shrink-0 items-center justify-between gap-3 bg-[#F4F1EC]/50 px-3.5 py-2.5 text-left hover:bg-[#F4F1EC]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <span
                            className={`flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${avatarToneClass(msgSender)}`}
                          >
                            {senderInitials(msgSender)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-[13px] font-semibold text-[#1F1D1A]">
                                {msgSender}
                              </span>
                              {isExpanded && msg.fromEmail && msg.fromName && (
                                <span className="truncate text-[11.5px] text-[#635B52]">
                                  &lt;{msg.fromEmail}&gt;
                                </span>
                              )}
                              <span className="rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-1.5 py-0.5 text-[10px] font-medium text-[#635B52]">
                                {sourceLabel(msg.source)}
                              </span>
                            </div>
                            {!isExpanded ? (
                              <p className="truncate text-[12px] text-[#635B52]">{msg.snippet}</p>
                            ) : (
                              <p className="truncate text-[11.5px] text-[#635B52]">
                                To: {formatDisplayRecipients(msg.toEmails)}
                                {msg.ccEmails.length > 0
                                  ? ` · Cc: ${formatDisplayRecipients(msg.ccEmails, '')}`
                                  : ''}
                              </p>
                            )}
                          </div>
                        </div>
                        <span
                          title={formatMailFullTime(msg.receivedAt)}
                          className="shrink-0 tabular-nums text-[11.5px] text-[#635B52]"
                        >
                          {formatMailFullTime(msg.receivedAt)}
                          {(() => {
                            const rel = formatRelativeShort(msg.receivedAt)
                            return rel ? ` (${rel})` : ''
                          })()}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          className={`border-t border-[rgba(43,41,38,0.08)] ${
                            expandCardToFill
                              ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
                              : 'flex flex-col'
                          }`}
                        >
                          {htmlMode && msg.bodyHtml ? (
                            <iframe
                              sandbox=""
                              scrolling="yes"
                              title={`Email body ${msg.subject}`}
                              srcDoc={buildSafeEmailSrcDoc(msg.bodyHtml)}
                              className={
                                expandCardToFill
                                  ? 'h-full min-h-0 w-full flex-1 border-0 bg-white'
                                  : 'h-[460px] w-full border-0 bg-white'
                              }
                            />
                          ) : (
                            <div
                              className={
                                expandCardToFill ? 'min-h-0 flex-1 overflow-y-auto p-4 pb-6' : 'p-4'
                              }
                            >
                              <pre className="whitespace-pre-wrap font-sans text-[13.5px] leading-relaxed text-[#262421]">
                                {msg.bodyText || msg.snippet || '(Empty message)'}
                              </pre>
                            </div>
                          )}

                          {msg.attachments.length > 0 && (
                            <div className="flex shrink-0 flex-wrap gap-2 border-t border-[rgba(43,41,38,0.08)] bg-[#F4F1EC]/35 px-4 py-2.5">
                              {msg.attachments.map((att) => {
                                const mime = (att.contentType || '').split(';')[0].trim().toLowerCase()
                                const isPdf = mime === 'application/pdf' || att.filename.toLowerCase().endsWith('.pdf')
                                const isImg = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'].includes(mime)
                                const dlUrl = `/api/studio/mail/attachments/${encodeURIComponent(att.id)}`
                                const inlineUrl = `${dlUrl}?inline=1`
                                return (
                                  <div
                                    key={att.id}
                                    className="inline-flex max-w-full items-center overflow-hidden rounded-[5px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] transition-colors hover:border-[#B87352]"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setPreviewAttachment(att)}
                                      title={`Preview ${att.filename}`}
                                      className="flex min-w-0 items-center gap-2 px-2.5 py-1.5 text-left text-[12px] text-[#1F1D1A] hover:bg-[#F4F1EC]/70"
                                    >
                                      {isImg ? (
                                        <img
                                          src={inlineUrl}
                                          alt=""
                                          className="h-6 w-6 shrink-0 rounded-[3px] border border-[rgba(43,41,38,0.12)] object-cover"
                                        />
                                      ) : isPdf ? (
                                        <span className="shrink-0 rounded-[3px] bg-[#B84A39]/14 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#9A3323]">
                                          PDF
                                        </span>
                                      ) : (
                                        <FileText size={14} className="shrink-0 text-[#8C4E31]" />
                                      )}
                                      <span className="max-w-[180px] truncate font-medium">
                                        {att.filename}
                                      </span>
                                      <span className="shrink-0 tabular-nums text-[11px] text-[#635B52]">
                                        ({Math.max(1, Math.round(att.sizeBytes / 1024))} KB)
                                      </span>
                                    </button>
                                    <a
                                      href={dlUrl}
                                      download={att.filename}
                                      title={`Download ${att.filename}`}
                                      aria-label={`Download ${att.filename}`}
                                      className="flex h-full items-center border-l border-[rgba(43,41,38,0.12)] px-2 py-1.5 text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                                    >
                                      <DownloadSimple size={13} />
                                    </a>
                                  </div>
                                )
                              })}
                            </div>
                          )}

                          {isDraft && (
                            <div className="shrink-0 border-t border-[rgba(43,41,38,0.08)] px-4 py-2.5">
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
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  )
                })}
              </div>

              {/* Collapsible Gmail-Style Quick Reply Footer */}
              {!replyOpen ? (
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/75 px-3.5 py-2">
                  <button
                    type="button"
                    onClick={() => setReplyOpen(true)}
                    className="tactile inline-flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3.5 py-1.5 text-left text-[12.5px] text-[#46403A] hover:border-[#B87352] hover:text-[#1F1D1A]"
                  >
                    <ArrowBendUpLeft size={14} className="shrink-0 text-[#8C4E31]" />
                    <span className="truncate">
                      Reply to {replyTarget || 'sender'}...
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={openFullComposerForReply}
                    className="tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-1.5 text-[12px] font-medium text-[#46403A] hover:border-[#B87352] hover:text-[#1F1D1A]"
                  >
                    <PencilSimple size={13} />
                    <span>Full composer</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleQuickReply}
                  className="shrink-0 space-y-2 border-t border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/85 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#635B52]">
                    <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[#262421]">
                      <ArrowBendUpLeft size={14} className="shrink-0 text-[#8C4E31]" />
                      <span className="truncate">Replying to {replyTarget || 'sender'}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="w-[195px]">
                        <CustomSelect
                          size="sm"
                          ariaLabel="Choose reply template"
                          placeholder="Choose template..."
                          value={quickTemplateId}
                          options={SAFARI_MAIL_TEMPLATE_OPTIONS}
                          onChange={(id) => {
                            setQuickTemplateId(id)
                            const tpl = SAFARI_MAIL_TEMPLATES.find((t) => t.id === id)
                            if (tpl) setQuickReply(tpl.body)
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyOpen(false)}
                        aria-label="Collapse reply"
                        title="Collapse reply"
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#635B52] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                  <textarea
                    ref={replyInputRef}
                    rows={3}
                    value={quickReply}
                    onChange={(e) => setQuickReply(e.target.value)}
                    placeholder="Write a reply directly from Admin..."
                    className="w-full resize-none rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3 py-2 text-[13px] text-[#1F1D1A] placeholder-[#867E74] outline-none focus:border-[#B87352]"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={openFullComposerForReply}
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
              )}
            </>
          )}
        </section>
      </div>

      <StudioMailSetupModal
        open={setupOpen}
        webhookUrl={webhookUrl}
        onClose={() => setSetupOpen(false)}
        onCopyFailed={() => toast({ title: 'Copy failed', tone: 'warning' })}
      />

      <StudioMailAttachmentModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  )
}
