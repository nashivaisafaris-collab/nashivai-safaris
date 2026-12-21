'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  CheckCheck,
  Download,
  ExternalLink,
  Inbox,
  Mail,
  MessageCircle,
  Phone,
  Search,
  Send,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { fieldClass, storefrontUrl } from '@/lib/adminApi'
import type { EnquiryRecord, EnquiryStatus, NewsletterRecord } from '@/types/admin'

interface InboxViewProps {
  enquiries: EnquiryRecord[]
  newsletter: NewsletterRecord[]
  initialEnquiryId?: string | null
  onClearInitial?: () => void
  onChanged: () => void
}

const STATUS_META: Record<EnquiryStatus, { label: string; badge: 'default' | 'secondary' | 'outline' }> = {
  new: { label: 'New', badge: 'default' },
  in_progress: { label: 'In progress', badge: 'secondary' },
  replied: { label: 'Replied', badge: 'outline' },
  archived: { label: 'Archived', badge: 'outline' },
}

function contactActions(reply: string) {
  const clean = reply.trim()
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)
  const digits = clean.replace(/\D/g, '')
  const isPhone = !isEmail && digits.length >= 7
  return { isEmail, isPhone, digits, clean }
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
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function InboxView({
  enquiries,
  newsletter,
  initialEnquiryId,
  onClearInitial,
  onChanged,
}: InboxViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialEnquiryId || null)
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all')
  const [query, setQuery] = useState('')
  const [notesDraft, setNotesDraft] = useState('')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')

  const selected = useMemo(
    () => enquiries.find((e) => e.id === selectedId) || null,
    [enquiries, selectedId],
  )

  useEffect(() => {
    if (initialEnquiryId) {
      setSelectedId(initialEnquiryId)
      onClearInitial?.()
    }
  }, [initialEnquiryId, onClearInitial])

  useEffect(() => {
    if (!selected) return
    setNotesDraft(selected.adminNotes || '')
    setFeedback('')
    if (!selected.isRead) {
      fetch(`/api/admin/enquiries/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isRead: true }),
      }).then((r) => {
        if (r.ok) onChanged()
      })
    }
  }, [selected?.id])

  const unreadCount = enquiries.filter((e) => !e.isRead).length + newsletter.filter((n) => !n.isRead).length

  const filteredEnquiries = useMemo(() => {
    const q = query.trim().toLowerCase()
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false
      if (!q) return true
      return `${e.name} ${e.reply} ${e.refCode || ''} ${e.package_code || ''} ${e.message}`
        .toLowerCase()
        .includes(q)
    })
  }, [enquiries, statusFilter, query])

  async function updateEnquiry(id: string, patch: { status?: EnquiryStatus; isRead?: boolean; adminNotes?: string }) {
    setSaving(true)
    setFeedback('')
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) throw Error()
      setFeedback('Saved')
      onChanged()
    } catch {
      setFeedback('Could not save update')
    } finally {
      setSaving(false)
    }
  }

  async function deleteEnquiry(id: string) {
    if (!confirm('Delete this enquiry permanently?')) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setSelectedId(null)
        onChanged()
      }
    } finally {
      setSaving(false)
    }
  }

  async function deleteSubscriber(email: string) {
    if (!confirm(`Remove ${email} from newsletter subscribers?`)) return
    const res = await fetch(`/api/admin/newsletter/${encodeURIComponent(email)}`, { method: 'DELETE' })
    if (res.ok) onChanged()
  }

  async function markAllRead() {
    const res = await fetch('/api/admin/notifications/mark-read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
    if (res.ok) onChanged()
  }

  function exportEnquiries() {
    downloadCsv('nashivai-enquiries.csv', [
      ['Ref', 'Submitted', 'Status', 'Type', 'Name', 'Contact', 'Package', 'Message', 'Specialist Notes'],
      ...filteredEnquiries.map((e) => [
        e.refCode || '',
        e.submitted_at,
        e.status,
        e.kind,
        e.name,
        e.reply,
        e.package_code || '',
        e.message,
        e.adminNotes || '',
      ]),
    ])
  }

  function exportNewsletter() {
    downloadCsv('nashivai-newsletter.csv', [
      ['Name', 'Email', 'Subscribed'],
      ...newsletter.map((n) => [n.name, n.email, n.requested_at]),
    ])
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-col gap-3 border-b sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guest, email, reference, or package..."
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" className="studio-press" onClick={markAllRead}>
                <CheckCheck className="size-3.5" />
                Mark all read ({unreadCount})
              </Button>
            )}
            <Button variant="outline" size="sm" className="studio-press" onClick={exportEnquiries} disabled={!filteredEnquiries.length}>
              <Download className="size-3.5" />
              Export CSV
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <Tabs defaultValue="enquiries" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger value="enquiries">Enquiries ({enquiries.length})</TabsTrigger>
                <TabsTrigger value="newsletter">Newsletter ({newsletter.length})</TabsTrigger>
              </TabsList>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'new', 'in_progress', 'replied', 'archived'] as const).map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={statusFilter === st ? 'default' : 'ghost'}
                    className="studio-press h-7 px-2.5 text-xs capitalize"
                    onClick={() => setStatusFilter(st)}
                  >
                    {st === 'all' ? 'All' : STATUS_META[st].label}
                  </Button>
                ))}
              </div>
            </div>

            <TabsContent value="enquiries">
              {filteredEnquiries.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-14 text-center">
                  <Inbox className="size-8 text-muted-foreground/40" />
                  <h3 className="mt-3 text-sm font-semibold">No matching enquiries</h3>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Safari plan submissions and contact messages appear here immediately for triage and follow-up.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Guest</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead className="pr-4 text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEnquiries.map((e) => (
                        <TableRow
                          key={e.id}
                          className={`cursor-pointer ${!e.isRead ? 'bg-amber-500/[0.04]' : ''}`}
                          onClick={() => setSelectedId(e.id)}
                        >
                          <TableCell className="pl-4">
                            <div className="flex items-start gap-2.5">
                              <span
                                className={`mt-1.5 size-2 shrink-0 rounded-full ${!e.isRead ? 'bg-amber-500' : 'bg-transparent'}`}
                                aria-hidden="true"
                              />
                              <div>
                                <div className="font-semibold">{e.name}</div>
                                <div className="text-xs text-muted-foreground">{e.reply}</div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {e.refCode || '—'}
                            {e.package_code ? <Badge variant="outline" className="ml-2 text-[10px]">{e.package_code}</Badge> : null}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[11px]">
                              {e.kind === 'planner' ? 'Safari plan' : 'Contact'}
                            </Badge>
                          </TableCell>
                          <TableCell onClick={(ev) => ev.stopPropagation()}>
                            <Select
                              value={e.status}
                              onValueChange={(val) => updateEnquiry(e.id, { status: val as EnquiryStatus, isRead: true })}
                            >
                              <SelectTrigger className="h-7 w-[118px] text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="new">New</SelectItem>
                                <SelectItem value="in_progress">In progress</SelectItem>
                                <SelectItem value="replied">Replied</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {new Date(e.submitted_at).toLocaleString()}
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <Button variant="ghost" size="sm" onClick={() => setSelectedId(e.id)}>
                              Open
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="newsletter" className="space-y-3">
              {newsletter.length > 0 && (
                <div className="flex justify-end">
                  <Button variant="outline" size="sm" className="studio-press" onClick={exportNewsletter}>
                    <Download className="size-3.5" />
                    Export subscribers CSV
                  </Button>
                </div>
              )}
              {newsletter.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-14 text-center">
                  <Send className="size-8 text-muted-foreground/40" />
                  <h3 className="mt-3 text-sm font-semibold">No newsletter subscribers yet</h3>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Signups from the footer newsletter form appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-4">Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Subscribed</TableHead>
                        <TableHead className="pr-4 text-right">Remove</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {newsletter.map((n) => (
                        <TableRow key={n.email}>
                          <TableCell className="pl-4 font-medium">{n.name}</TableCell>
                          <TableCell className="text-muted-foreground">{n.email}</TableCell>
                          <TableCell className="text-xs text-muted-foreground tabular-nums">
                            {new Date(n.requested_at).toLocaleString()}
                          </TableCell>
                          <TableCell className="pr-4 text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              onClick={() => deleteSubscriber(n.email)}
                              aria-label={`Remove ${n.email}`}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Enquiry Detail Sheet */}
      <Sheet open={Boolean(selected)} onOpenChange={(o) => !o && setSelectedId(null)}>
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
          {selected && (() => {
            const c = contactActions(selected.reply)
            return (
              <>
                <SheetHeader className="border-b px-6 py-5 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">
                      {selected.kind === 'planner' ? 'Safari plan' : 'Contact enquiry'}
                    </Badge>
                    {selected.refCode && (
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {selected.refCode}
                      </Badge>
                    )}
                    {selected.package_code && (
                      <Badge variant="outline" className="font-mono text-[11px]">
                        <a
                          href={storefrontUrl(`/safaris/${selected.package_code.toLowerCase()}`)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          {selected.package_code}
                          <ExternalLink className="size-2.5" />
                        </a>
                      </Badge>
                    )}
                  </div>
                  <SheetTitle className="mt-1 text-lg">{selected.name}</SheetTitle>
                  <SheetDescription>{selected.reply}</SheetDescription>
                </SheetHeader>

                {/* Quick Reply & Status Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-6 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {c.isEmail && (
                      <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
                        <a href={`mailto:${encodeURIComponent(c.clean)}?subject=${encodeURIComponent('Nashivai Safaris · ' + (selected.refCode || 'Your Safari Plan'))}`}>
                          <Mail className="size-3.5" /> Email
                        </a>
                      </Button>
                    )}
                    {c.isPhone && (
                      <>
                        <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
                          <a href={`https://wa.me/${c.digits}`} target="_blank" rel="noreferrer">
                            <MessageCircle className="size-3.5" /> WhatsApp
                          </a>
                        </Button>
                        <Button size="sm" variant="outline" className="h-8 text-xs" asChild>
                          <a href={`tel:${c.clean}`}>
                            <Phone className="size-3.5" /> Call
                          </a>
                        </Button>
                      </>
                    )}
                  </div>
                  <Select
                    value={selected.status}
                    disabled={saving}
                    onValueChange={(val) => updateEnquiry(selected.id, { status: val as EnquiryStatus })}
                  >
                    <SelectTrigger className="h-8 w-[124px] bg-background text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="in_progress">In progress</SelectItem>
                      <SelectItem value="replied">Replied</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <ScrollArea className="flex-1">
                  <div className="space-y-5 p-6 text-sm">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Guest Message
                      </h4>
                      <p className="mt-1.5 whitespace-pre-wrap rounded-lg border bg-muted/25 p-3.5 text-sm leading-relaxed">
                        {selected.message || 'No additional message provided.'}
                      </p>
                    </div>

                    {selected.preferences && Object.keys(selected.preferences).length > 0 && (
                      <>
                        <Separator />
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Trip Preferences
                          </h4>
                          <dl className="grid grid-cols-2 gap-2.5 text-xs">
                            {Object.entries(selected.preferences).map(([k, v]) =>
                              v !== undefined && v !== null && (!Array.isArray(v) || v.length > 0) ? (
                                <div key={k} className="rounded-lg border p-2.5">
                                  <dt className="font-medium capitalize text-muted-foreground">{k}</dt>
                                  <dd className="mt-0.5 font-semibold text-foreground">
                                    {Array.isArray(v) ? v.join(', ') : String(v)}
                                  </dd>
                                </div>
                              ) : null,
                            )}
                          </dl>
                        </div>
                      </>
                    )}

                    <Separator />
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Specialist Notes (Internal)
                        <textarea
                          className={fieldClass}
                          rows={3}
                          maxLength={3000}
                          value={notesDraft}
                          placeholder="Record lodge availability, quote sent date, or follow-up reminders..."
                          onChange={(e) => setNotesDraft(e.target.value)}
                        />
                      </label>
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            className="studio-press"
                            disabled={saving}
                            onClick={() => updateEnquiry(selected.id, { adminNotes: notesDraft })}
                          >
                            {saving ? 'Saving…' : 'Save notes'}
                          </Button>
                          {feedback && <span className="text-xs text-muted-foreground">{feedback}</span>}
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={saving}
                          onClick={() => deleteEnquiry(selected.id)}
                        >
                          <Trash2 className="size-3.5" /> Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                </ScrollArea>
              </>
            )
          })()}
        </SheetContent>
      </Sheet>
    </div>
  )
}
