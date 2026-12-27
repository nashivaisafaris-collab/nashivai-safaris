'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  CalendarBlank,
  Check,
  Copy,
  DownloadSimple,
  Envelope,
  EnvelopeOpen,
  EnvelopeSimple,
  FilePdf,
  FloppyDisk,
  MagnifyingGlass,
  MapPin,
  Phone,
  Sparkle,
  Trash,
  Users,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { formatDateShort } from '@/lib/format'
import type { ComposeMailDraft } from '@/lib/mail/types'
import { printEnquiryBriefPdf } from '@/lib/printPdf'
import type {
  ContactInfo,
  Destination,
  Enquiry,
  EnquiryStatus,
  NewsletterSignup,
  Trip,
} from '@/lib/types'
import { CustomSelect, type SelectOption } from '../CustomSelect'
import { useToast } from '../ToastProvider'
import { liveSiteUrl } from './studioHelpers'
import { StudioUnsavedBadge, StudioUnsavedBar } from './StudioUnsavedBar'

const ENQUIRY_STATUS_OPTIONS: SelectOption[] = [
  { value: 'new', label: 'New', dotClassName: 'bg-[#B87352]' },
  { value: 'in_progress', label: 'In Progress', dotClassName: 'bg-[#4B5841]' },
  { value: 'replied', label: 'Replied', dotClassName: 'bg-[#46403A]' },
  { value: 'archived', label: 'Archived', dotClassName: 'bg-[#867E74]' },
]

interface StudioEnquiriesProps {
  enquiries: Enquiry[]
  newsletter: NewsletterSignup[]
  contact?: ContactInfo
  countries?: Destination[]
  trips?: Trip[]
  storefrontHref: string
  initialEnquiryId?: string | null
  initialTab?: 'enquiries' | 'newsletter'
  onClearInitial?: () => void
  onUpdated: (enq: Enquiry) => void
  onDeleted: (id: string) => void
  onNewsletterUpdated?: (list: NewsletterSignup[]) => void
  onNewsletterDeleted?: (email: string) => void
  onReplyInMail?: (draft: ComposeMailDraft) => void
}

const STATUS_FILTERS: { id: 'all' | EnquiryStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'replied', label: 'Replied' },
  { id: 'archived', label: 'Archived' },
]

function statusPillClasses(status: EnquiryStatus): string {
  switch (status) {
    case 'new':
      return 'border-[#B87352]/40 bg-[#B87352]/12 text-[#8C4E31]'
    case 'in_progress':
      return 'border-[#6B7A5E]/40 bg-[#6B7A5E]/12 text-[#4B5841]'
    case 'replied':
      return 'border-[rgba(43,41,38,0.16)] bg-[#EAE4DA] text-[#262421]'
    default:
      return 'border-[rgba(43,41,38,0.1)] bg-[#F4F1EC] text-[#867E74]'
  }
}

function parseReplyContact(reply: string) {
  const clean = reply.trim()
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
  const digits = clean.replace(/\D/g, '')
  const isPhone = !isEmail && digits.length >= 7
  return { clean, isEmail, isPhone, digits }
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) => r.map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"').join(','))
    .join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function StudioEnquiries({
  enquiries,
  newsletter,
  contact: officeContact,
  countries = [],
  trips = [],
  storefrontHref,
  initialEnquiryId,
  initialTab = 'enquiries',
  onClearInitial,
  onUpdated,
  onDeleted,
  onNewsletterUpdated,
  onNewsletterDeleted,
  onReplyInMail,
}: StudioEnquiriesProps) {
  const { toast } = useToast()
  const [subTab, setSubTab] = useState<'enquiries' | 'newsletter'>(initialTab)
  const [filter, setFilter] = useState<'all' | EnquiryStatus>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>(initialEnquiryId || enquiries[0]?.id || '')
  const [statusDraft, setStatusDraft] = useState<EnquiryStatus>('new')
  const [notesDraft, setNotesDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const countryById = useMemo(
    () => new Map(countries.map((c) => [c.id, c])),
    [countries],
  )
  const tripById = useMemo(
    () => new Map(trips.map((t) => [t.id.toUpperCase(), t])),
    [trips],
  )

  const copyQuick = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      toast({ title: `Copied ${label}`, description: text, tone: 'success' })
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600)
    } catch {
      toast({ title: 'Could not copy to clipboard', tone: 'error' })
    }
  }

  useEffect(() => {
    if (initialEnquiryId) {
      setSubTab('enquiries')
      setFilter('all')
      setQuery('')
      setSelectedId(initialEnquiryId)
      onClearInitial?.()
    } else if (initialTab === 'newsletter') {
      setSubTab('newsletter')
      onClearInitial?.()
    }
  }, [initialEnquiryId, initialTab, onClearInitial])

  const filteredEnquiries = useMemo(() => {
    const q = query.trim().toLowerCase()
    return enquiries.filter((e) => {
      if (filter !== 'all' && e.status !== filter) return false
      if (!q) return true
      return `${e.name} ${e.reply} ${e.refCode} ${e.packageCode || ''} ${e.message}`
        .toLowerCase()
        .includes(q)
    })
  }, [enquiries, filter, query])

  const filteredNewsletter = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return newsletter
    return newsletter.filter((n) => `${n.name} ${n.email}`.toLowerCase().includes(q))
  }, [newsletter, query])

  const selected = useMemo(
    () => enquiries.find((e) => e.id === selectedId) || filteredEnquiries[0] || null,
    [enquiries, selectedId, filteredEnquiries],
  )

  useEffect(() => {
    setStatusDraft(selected?.status || 'new')
    setNotesDraft(selected?.adminNotes || '')
    setConfirmDeleteId(null)
  }, [selected?.id, selected?.status, selected?.adminNotes])

  const enquiryDirty = Boolean(
    selected && (statusDraft !== selected.status || notesDraft !== (selected.adminNotes || '')),
  )

  const discardEnquiryChanges = () => {
    if (!selected) return
    setStatusDraft(selected.status)
    setNotesDraft(selected.adminNotes || '')
    toast({ title: 'Enquiry changes cancelled', tone: 'info' })
  }

  const patchEnquiry = async (
    id: string,
    patch: { status?: EnquiryStatus; isRead?: boolean; adminNotes?: string },
    successMsg: string,
  ) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/studio/enquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw new Error('Update failed')
      const updated = (await res.json()) as Enquiry
      onUpdated(updated)
      toast({ title: successMsg, tone: 'success' })
    } catch {
      toast({ title: 'Could not save enquiry update', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const removeEnquiry = async (id: string) => {
    setSaving(true)
    try {
      const res = await fetch(`/api/studio/enquiries/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      onDeleted(id)
      setConfirmDeleteId(null)
      toast({ title: 'Enquiry deleted', tone: 'info' })
    } catch {
      toast({ title: 'Could not delete enquiry', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const markSubscriberRead = async (email?: string) => {
    try {
      const res = await fetch('/api/studio/newsletter', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(email ? { email } : {}),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as NewsletterSignup[]
      onNewsletterUpdated?.(updated)
      toast({ title: email ? 'Marked read' : 'All signups marked read', tone: 'success' })
    } catch {
      toast({ title: 'Could not update newsletter state', tone: 'error' })
    }
  }

  const removeSubscriber = async (email: string) => {
    try {
      const res = await fetch(`/api/studio/newsletter?email=${encodeURIComponent(email)}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Failed')
      onNewsletterDeleted?.(email)
      toast({ title: 'Subscriber removed', tone: 'info' })
    } catch {
      toast({ title: 'Could not remove subscriber', tone: 'error' })
    }
  }

  const exportCsv = () => {
    if (subTab === 'enquiries') {
      downloadCsv('nashivai-enquiries.csv', [
        ['Ref', 'Submitted', 'Status', 'Type', 'Name', 'Contact', 'Package', 'Message', 'Notes'],
        ...filteredEnquiries.map((e) => [
          e.refCode,
          e.submittedAt,
          e.status,
          e.kind,
          e.name,
          e.reply,
          e.packageCode || '',
          e.message,
          e.adminNotes || '',
        ]),
      ])
    } else {
      downloadCsv('nashivai-newsletter.csv', [
        ['Name', 'Email', 'Subscribed'],
        ...filteredNewsletter.map((n) => [n.name, n.email, n.requestedAt]),
      ])
    }
  }

  const copySubscriberEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email)
      setCopiedEmail(email)
      toast({ title: 'Email copied', description: email, tone: 'success' })
      window.setTimeout(() => {
        setCopiedEmail((prev) => (prev === email ? null : prev))
      }, 1500)
    } catch {
      toast({ title: 'Could not copy email', tone: 'error' })
    }
  }

  const unreadEnquiryCount = enquiries.filter((e) => !e.isRead).length

  return (
    <div className="space-y-5">
      {/* Inbox Toolbar: Sub-tabs + Search + Export */}
      <div className="space-y-3.5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label="Inbox queues"
            className="inline-flex items-center gap-1 self-start rounded-[4px] bg-[#EAE4DA]/80 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'enquiries'}
              onClick={() => setSubTab('enquiries')}
              className={`tactile inline-flex items-center gap-1.5 rounded-[3px] px-3.5 py-1.5 text-[13px] ${
                subTab === 'enquiries'
                  ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                  : 'font-light text-[#5E5850] hover:text-[#262421]'
              }`}
            >
              <span>Enquiries ({enquiries.length})</span>
              {unreadEnquiryCount > 0 && (
                <span className="rounded-full bg-[#B87352] px-1.5 py-0.5 tabular-nums text-[10px] leading-none text-white">
                  {unreadEnquiryCount}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'newsletter'}
              onClick={() => setSubTab('newsletter')}
              className={`tactile rounded-[3px] px-3.5 py-1.5 text-[13px] ${
                subTab === 'newsletter'
                  ? 'bg-[#FCFBF8] font-medium text-[#262421] shadow-[0_1px_2px_rgba(29,28,25,0.08)]'
                  : 'font-light text-[#5E5850] hover:text-[#262421]'
              }`}
            >
              Newsletter ({newsletter.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-[260px] sm:flex-none">
              <MagnifyingGlass
                size={14}
                weight="light"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#867E74]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  subTab === 'enquiries' ? 'Search enquiries...' : 'Search subscribers...'
                }
                className="h-9 w-full rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/55 pr-8 pl-8.5 text-[13px] font-light text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-[#867E74] hover:text-[#262421]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={exportCsv}
              disabled={
                subTab === 'enquiries'
                  ? filteredEnquiries.length === 0
                  : filteredNewsletter.length === 0
              }
              className="tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352] disabled:opacity-45"
            >
              <DownloadSimple size={14} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {subTab === 'enquiries' && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[rgba(43,41,38,0.08)] pt-3">
            {STATUS_FILTERS.map((sf) => {
              const active = filter === sf.id
              const count =
                sf.id === 'all'
                  ? enquiries.length
                  : enquiries.filter((e) => e.status === sf.id).length
              return (
                <button
                  key={sf.id}
                  type="button"
                  onClick={() => setFilter(sf.id)}
                  className={`tactile inline-flex items-center gap-1.5 rounded-[3px] border px-3 py-1.5 text-[12px] ${
                    active
                      ? 'border-[#1D1C19] bg-[#1D1C19] font-normal text-[#FCFBF8]'
                      : 'border-[rgba(43,41,38,0.14)] bg-[#F4F1EC]/55 font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:bg-[#FCFBF8]'
                  }`}
                >
                  <span>{sf.label}</span>
                  <span className="tabular-nums text-[11px] opacity-75">{count}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Enquiries Split Pane */}
      {subTab === 'enquiries' ? (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left Queue */}
          <div className="min-w-0 max-h-[660px] overflow-y-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-2.5 lg:col-span-5">
            {filteredEnquiries.length === 0 ? (
              <div className="px-4 py-14 text-center text-[13.5px] font-light text-[#867E74]">
                No enquiries in this queue.
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredEnquiries.map((enq) => {
                  const active = enq.id === selected?.id
                  const enqCountries = enq.preferences?.countries || []
                  return (
                    <button
                      key={enq.id}
                      type="button"
                      onClick={() => setSelectedId(enq.id)}
                      className={`tactile relative w-full overflow-hidden rounded-[4px] border p-3.5 text-left transition-colors duration-150 ${
                        active
                          ? 'border-[#B87352]/65 bg-[#F4F1EC] shadow-[inset_3px_0_0_#B87352]'
                          : !enq.isRead
                            ? 'border-[#B87352]/25 bg-[#FCFBF8] hover:bg-[#F4F1EC]/70'
                            : 'border-[rgba(43,41,38,0.08)] bg-transparent hover:bg-[#F4F1EC]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {!enq.isRead && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#B87352]" />
                          )}
                          <span className="truncate text-[14px] font-semibold text-[#1F1D1A]">
                            {enq.name}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-[2px] border px-2 py-0.5 text-[10.5px] font-medium capitalize ${statusPillClasses(enq.status)}`}
                        >
                          {enq.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 tabular-nums text-[11.5px] text-[#635B52]">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-[2px] bg-[#EAE4DA]/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#46403A]">
                            {enq.refCode}
                          </span>
                          <span className="text-[11px] text-[#635B52]">
                            {enq.kind === 'planner' ? 'Safari brief' : 'Contact'}
                          </span>
                          {enq.packageCode && (
                            <span className="rounded-[2px] bg-[#B87352]/12 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-[#8C4E31]">
                              {enq.packageCode}
                            </span>
                          )}
                        </div>
                        <span>{formatDateShort(enq.submittedAt)}</span>
                      </div>
                      {enqCountries.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {enqCountries.slice(0, 3).map((cid) => {
                            const f = getCountryFlagSrc(cid, countryById.get(cid)?.flag)
                            return (
                              <span
                                key={cid}
                                className="inline-flex items-center gap-1 rounded-[2px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] px-1.5 py-0.5 text-[11px] text-[#46403A]"
                              >
                                {f ? (
                                  <img
                                    src={f}
                                    alt=""
                                    className="h-2.5 w-3.5 rounded-[1px] object-cover"
                                  />
                                ) : null}
                                <span>{getCountryName(cid)}</span>
                              </span>
                            )
                          })}
                          {enq.preferences?.month && (
                            <span className="text-[11px] text-[#635B52]">
                              · {enq.preferences.month}
                            </span>
                          )}
                        </div>
                      )}
                      <p className="mt-1.5 line-clamp-2 text-[12.5px] text-[#46403A]">
                        {enq.message || enq.reply}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right Detail & Triage Reader */}
          <div className="min-w-0 overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] lg:col-span-7">
            {!selected ? (
              <div className="py-16 text-center text-[14px] text-[#635B52]">
                Select an enquiry to view details.
              </div>
            ) : (
              (() => {
                const contact = parseReplyContact(selected.reply)
                const attachedTrip = selected.packageCode
                  ? tripById.get(selected.packageCode.toUpperCase())
                  : undefined
                const prefCountries = selected.preferences.countries || []
                const prefPlaces = selected.preferences.places || []
                const mailSubject = `Your Nashivai Safaris ${selected.kind === 'planner' ? 'Safari Brief' : 'Enquiry'} (${selected.refCode})`
                const mailBody = `Hello ${selected.name.split(/\s+/)[0] || selected.name},\n\nAsante for reaching out to Nashivai Safaris regarding reference ${selected.refCode}.\n\n`

                return (
                  <div>
                    {/* Elevated Top Guest Identity & Triage Header */}
                    <div className="border-b border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/75 p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-[2px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#46403A]">
                              {selected.kind === 'planner' ? 'Safari Brief' : 'Contact Message'}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyQuick(selected.refCode, 'ref', 'reference')}
                              title="Copy reference code"
                              className="tactile inline-flex items-center gap-1 rounded-[2px] border border-[#B87352]/40 bg-[#B87352]/12 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-[#8C4E31] hover:border-[#B87352]"
                            >
                              <span>{selected.refCode}</span>
                              {copiedKey === 'ref' ? <Check size={11} /> : <Copy size={11} />}
                            </button>
                            <span className="tabular-nums text-[12px] text-[#635B52]">
                              {formatDateShort(selected.submittedAt)}
                            </span>
                          </div>

                          <h2 className="mt-2 font-editorial text-[24px] font-semibold leading-tight text-[#1F1D1A]">
                            {selected.name}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-[#46403A]">
                            <span>{selected.reply}</span>
                            <button
                              type="button"
                              onClick={() => copyQuick(selected.reply, 'reply', 'contact')}
                              className="tactile inline-flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-[11.5px] text-[#635B52] hover:bg-[#EAE4DA] hover:text-[#1F1D1A]"
                            >
                              {copiedKey === 'reply' ? (
                                <Check size={12} className="text-[#4B5841]" />
                              ) : (
                                <Copy size={12} />
                              )}
                              <span>{copiedKey === 'reply' ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <CustomSelect
                            size="md"
                            ariaLabel="Enquiry status"
                            value={statusDraft}
                            disabled={saving}
                            options={ENQUIRY_STATUS_OPTIONS}
                            onChange={(val) => setStatusDraft(val as EnquiryStatus)}
                            className="w-[152px]"
                          />

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              patchEnquiry(
                                selected.id,
                                { isRead: !selected.isRead },
                                selected.isRead ? 'Marked unread' : 'Marked read',
                              )
                            }
                            className="tactile inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
                          >
                            {selected.isRead ? <Envelope size={14} /> : <EnvelopeOpen size={14} />}
                            {selected.isRead ? 'Mark unread' : 'Mark read'}
                          </button>
                        </div>
                      </div>

                      {/* Quick Specialist Action Bar */}
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[rgba(43,41,38,0.08)] pt-4">
                        {contact.isEmail && (
                          <>
                            {onReplyInMail ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onReplyInMail({
                                    to: contact.clean,
                                    subject: mailSubject,
                                    bodyText: mailBody,
                                    enquiryRef: selected.refCode,
                                  })
                                }
                                className="tactile inline-flex items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#9F5F41]"
                              >
                                <EnvelopeSimple size={14} />
                                <span>Reply in Mail</span>
                              </button>
                            ) : null}
                            <a
                              href={`mailto:${encodeURIComponent(contact.clean)}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(mailBody)}`}
                              className="tactile inline-flex items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-2 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
                            >
                              <EnvelopeSimple size={14} />
                              <span>{onReplyInMail ? 'Email app' : 'Reply by email'}</span>
                            </a>
                          </>
                        )}
                        {contact.isPhone && (
                          <>
                            <a
                              href={`https://wa.me/${contact.digits}?text=${encodeURIComponent(mailBody)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tactile inline-flex items-center gap-1.5 rounded-[4px] bg-[#B87352] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#9F5F41]"
                            >
                              <WhatsappLogo size={14} />
                              <span>Reply on WhatsApp</span>
                            </a>
                            <a
                              href={`tel:${contact.clean}`}
                              className="tactile inline-flex items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-2 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352]"
                            >
                              <Phone size={14} />
                              <span>Call</span>
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            printEnquiryBriefPdf({
                              enquiry: {
                                ...selected,
                                status: statusDraft,
                                adminNotes: notesDraft,
                              },
                              contact: officeContact,
                              tripTitle: attachedTrip?.title,
                              includeAdminNotes: true,
                            })
                          }
                          className="tactile inline-flex items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3.5 py-2 text-[12.5px] font-medium text-[#1F1D1A] hover:border-[#B87352] hover:text-[#B87352]"
                        >
                          <FilePdf size={15} className="text-[#B87352]" />
                          <span>Print / Save PDF</span>
                        </button>
                        {selected.packageCode && (
                          <a
                            href={liveSiteUrl(storefrontHref, `/safaris/${selected.packageCode}`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="tactile inline-flex items-center gap-1 rounded-[4px] border border-[#B87352]/35 bg-[#B87352]/10 px-3 py-2 font-mono text-[12px] font-medium text-[#8C4E31] hover:border-[#B87352]"
                          >
                            <span>View {selected.packageCode}</span>
                            <ArrowUpRight size={12} />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Structured Detail Content */}
                    <div className="space-y-5 p-5 sm:p-6">
                      {selected.kind === 'planner' && (
                        <div className="space-y-4">
                          {/* Countries & Reserves Visual Chips */}
                          <div className="grid gap-4 rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/55 p-4 sm:grid-cols-2">
                            <div>
                              <div className="text-[11px] font-semibold tracking-[0.05em] uppercase text-[#635B52]">
                                Countries
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {prefCountries.length > 0 ? (
                                  prefCountries.map((cid) => {
                                    const f = getCountryFlagSrc(cid, countryById.get(cid)?.flag)
                                    return (
                                      <span
                                        key={cid}
                                        className="inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1 text-[12.5px] font-medium text-[#1F1D1A]"
                                      >
                                        {f ? (
                                          <img
                                            src={f}
                                            alt=""
                                            className="h-3 w-4.5 rounded-[1px] border border-black/10 object-cover"
                                          />
                                        ) : null}
                                        <span>{getCountryName(cid)}</span>
                                      </span>
                                    )
                                  })
                                ) : (
                                  <span className="text-[13px] text-[#635B52]">Flexible</span>
                                )}
                              </div>
                            </div>

                            <div>
                              <div className="text-[11px] font-semibold tracking-[0.05em] uppercase text-[#635B52]">
                                Parks &amp; Reserves
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {prefPlaces.length > 0 ? (
                                  prefPlaces.map((place) => (
                                    <span
                                      key={place}
                                      className="inline-flex items-center gap-1 rounded-[3px] border border-[#B87352]/30 bg-[#B87352]/10 px-2.5 py-1 text-[12.5px] font-medium text-[#8C4E31]"
                                    >
                                      <MapPin size={11} className="shrink-0 text-[#B87352]" />
                                      <span>{place}</span>
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[13px] text-[#635B52]">
                                    Specialist curated
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* 3-Column Structured Trip Specs */}
                          <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] p-3.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.05em] uppercase text-[#635B52]">
                                <CalendarBlank size={12} className="text-[#B87352]" />
                                <span>Window &amp; length</span>
                              </div>
                              <div className="mt-1.5 text-[13.5px] font-medium text-[#1F1D1A]">
                                {selected.preferences.month || 'Flexible'}
                              </div>
                              <div className="mt-0.5 text-[12.5px] text-[#46403A]">
                                {selected.preferences.duration || 'Flexible duration'}
                              </div>
                            </div>

                            <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] p-3.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.05em] uppercase text-[#635B52]">
                                <Users size={12} className="text-[#B87352]" />
                                <span>Travellers</span>
                              </div>
                              <div className="mt-1.5 text-[13.5px] font-medium text-[#1F1D1A]">
                                {selected.preferences.group || 'Private'}
                              </div>
                              <div className="mt-0.5 tabular-nums text-[12.5px] text-[#46403A]">
                                {selected.preferences.adults ?? 2} adults
                                {selected.preferences.children
                                  ? `, ${selected.preferences.children} children`
                                  : ''}
                              </div>
                            </div>

                            <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#FCFBF8] p-3.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.05em] uppercase text-[#635B52]">
                                <Sparkle size={12} className="text-[#B87352]" />
                                <span>Style &amp; budget</span>
                              </div>
                              <div className="mt-1.5 text-[13.5px] font-medium text-[#1F1D1A]">
                                {selected.preferences.style || 'Flexible'}
                              </div>
                              <div className="mt-0.5 tabular-nums text-[12.5px] text-[#46403A]">
                                {selected.preferences.budget || 'Flexible'}
                              </div>
                            </div>
                          </div>

                          {selected.packageCode && (
                            <div className="flex items-center justify-between gap-2 rounded-[4px] border border-[#B87352]/25 bg-[#B87352]/[0.06] px-4 py-2.5 text-[13px]">
                              <div>
                                <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#8C4E31]">
                                  Base safari:{' '}
                                </span>
                                <span className="font-mono font-semibold text-[#1F1D1A]">
                                  {selected.packageCode}
                                </span>
                                {attachedTrip ? (
                                  <span className="text-[#46403A]"> · {attachedTrip.title}</span>
                                ) : null}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {selected.message && (
                        <div>
                          <div className="mb-1.5 text-[11px] font-semibold tracking-[0.05em] uppercase text-[#635B52]">
                            Guest Message
                          </div>
                          <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] border-l-[3px] border-l-[#B87352] bg-[#F4F1EC]/75 p-4 text-[14px] leading-relaxed text-[#1F1D1A] whitespace-pre-line">
                            {selected.message}
                          </div>
                        </div>
                      )}

                      <div className="border-t border-[rgba(43,41,38,0.1)] pt-5">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor="studio-admin-notes"
                          className="block text-[12.5px] font-medium text-[#262421]"
                        >
                          Specialist Internal Notes
                        </label>
                        <StudioUnsavedBadge dirty={enquiryDirty} />
                      </div>
                      <textarea
                        id="studio-admin-notes"
                        rows={3}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        placeholder="Record camp availability, bush flight holds, or quote notes..."
                        className="w-full rounded-[4px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] p-3 text-[13.5px] font-normal text-[#1F1D1A] placeholder-[#6E665D] outline-none transition-colors duration-150 focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15"
                      />
                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {enquiryDirty && (
                            <>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={discardEnquiryChanges}
                                className="tactile rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3.5 py-2 text-[13px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  patchEnquiry(
                                    selected.id,
                                    { status: statusDraft, adminNotes: notesDraft, isRead: true },
                                    'Enquiry updated',
                                  )
                                }
                                className="tactile inline-flex items-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-50"
                              >
                                <FloppyDisk size={15} />
                                Save live
                              </button>
                            </>
                          )}
                        </div>

                        {confirmDeleteId === selected.id ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[12.5px] text-[#B84A39]">Confirm delete?</span>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => removeEnquiry(selected.id)}
                              className="tactile rounded-[3px] bg-[#B84A39] px-3 py-1.5 text-[12px] text-white"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="tactile rounded-[3px] border border-[rgba(43,41,38,0.16)] px-2.5 py-1.5 text-[12px] text-[#5E5850]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(selected.id)}
                            className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.14)] px-3 py-1.5 text-[12.5px] text-[#5E5850] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                          >
                            <Trash size={14} />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    </div>
                  </div>
                )
              })()
            )}
          </div>
        </div>
      ) : (
        /* Newsletter Subscribers Tab */
        <div className="overflow-x-auto rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
          {filteredNewsletter.length === 0 ? (
            <div className="px-6 py-14 text-center text-[13.5px] font-light text-[#867E74]">
              No newsletter subscribers matched your search.
            </div>
          ) : (
            <table className="w-full min-w-[600px] border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[rgba(43,41,38,0.12)] text-[12px] font-light text-[#867E74]">
                  <th className="px-5 py-3 font-normal">Subscriber</th>
                  <th className="px-4 py-3 font-normal">Email</th>
                  <th className="px-4 py-3 font-normal">Subscribed</th>
                  <th className="px-5 py-3 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(43,41,38,0.08)]">
                {filteredNewsletter.map((sub) => (
                  <tr key={sub.email} className="hover:bg-[#F4F1EC]/55">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {!sub.isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#B87352]" />
                        )}
                        <span className="font-medium text-[#262421]">
                          {sub.name || 'Safari Reader'}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-light text-[#5E5850]">{sub.email}</td>
                    <td className="px-4 py-3.5 tabular-nums text-[12.5px] font-light text-[#867E74]">
                      {formatDateShort(sub.requestedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copySubscriberEmail(sub.email)}
                          className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2.5 py-1 text-[12px] text-[#262421] hover:border-[#B87352]"
                        >
                          {copiedEmail === sub.email ? (
                            <Check size={12} className="text-[#4B5841]" />
                          ) : (
                            <Copy size={12} />
                          )}
                          <span>Copy</span>
                        </button>
                        <a
                          href={`mailto:${encodeURIComponent(sub.email)}`}
                          className="tactile inline-flex items-center gap-1 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-2.5 py-1 text-[12px] text-[#5E5850] hover:border-[#B87352] hover:text-[#B87352]"
                        >
                          <EnvelopeSimple size={13} />
                          <span>Email</span>
                        </a>
                        {!sub.isRead && (
                          <button
                            type="button"
                            onClick={() => markSubscriberRead(sub.email)}
                            className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2 py-1 text-[11.5px] text-[#4B5841] hover:border-[#6B7A5E]"
                          >
                            Mark read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeSubscriber(sub.email)}
                          aria-label={`Remove ${sub.email}`}
                          className="tactile rounded-[3px] border border-[rgba(43,41,38,0.14)] p-1 text-[#867E74] hover:border-[#B84A39]/40 hover:text-[#B84A39]"
                        >
                          <Trash size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {selected && (
        <StudioUnsavedBar
          dirty={enquiryDirty}
          saving={saving}
          message={`Enquiry ${selected.refCode} has unsaved changes`}
          saveLabel="Save live"
          onCancel={discardEnquiryChanges}
          onSave={() =>
            patchEnquiry(
              selected.id,
              { status: statusDraft, adminNotes: notesDraft, isRead: true },
              'Enquiry updated',
            )
          }
        />
      )}
    </div>
  )
}
