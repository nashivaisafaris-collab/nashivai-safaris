'use client'

import { useState } from 'react'
import { Bell, CheckCheck, Inbox, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { EnquiryRecord, NewsletterRecord } from '@/types/admin'

interface NotificationsMenuProps {
  enquiries: EnquiryRecord[]
  newsletter: NewsletterRecord[]
  onOpenInbox: (enquiryId?: string) => void
  onMarkedRead: () => void
}

export function NotificationsMenu({
  enquiries,
  newsletter,
  onOpenInbox,
  onMarkedRead,
}: NotificationsMenuProps) {
  const [busy, setBusy] = useState(false)

  const unreadItems = [
    ...enquiries
      .filter((e) => !e.isRead)
      .map((e) => ({
        key: 'enq:' + e.id,
        id: e.id,
        kind: e.kind === 'planner' ? 'Safari plan' : 'Contact enquiry',
        title: e.name,
        sub: e.package_code ? `${e.refCode || 'Enquiry'} · ${e.package_code}` : e.refCode || e.reply,
        at: e.submitted_at,
        type: 'enquiry' as const,
      })),
    ...newsletter
      .filter((n) => !n.isRead)
      .map((n) => ({
        key: 'news:' + n.email,
        id: undefined,
        kind: 'Newsletter',
        title: n.name,
        sub: n.email,
        at: n.requested_at,
        type: 'newsletter' as const,
      })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())

  const count = unreadItems.length

  async function markAllRead() {
    if (!count || busy) return
    setBusy(true)
    try {
      const res = await fetch('/api/admin/notifications/mark-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (res.ok) onMarkedRead()
    } finally {
      setBusy(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="studio-press relative size-8"
          aria-label={count ? `${count} unread notifications` : 'Notifications'}
        >
          <Bell className="size-4" />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white tabular-nums">
              {count > 9 ? '9+' : count}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 origin-top-right">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0 text-xs font-semibold">
            Notifications {count > 0 ? `(${count} unread)` : ''}
          </DropdownMenuLabel>
          {count > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 text-[11px]"
              disabled={busy}
              onClick={markAllRead}
            >
              <CheckCheck className="mr-1 size-3" />
              Mark all read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator />
        {count === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-muted-foreground">
            You’re all caught up. New safari plans, contact messages, and newsletter signups appear here.
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            {unreadItems.slice(0, 8).map((item) => (
              <DropdownMenuItem
                key={item.key}
                className="flex cursor-pointer items-start gap-2.5 px-2.5 py-2"
                onClick={() => onOpenInbox(item.id)}
              >
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-amber-600/12 text-amber-800 dark:text-amber-300">
                  {item.type === 'enquiry' ? <Inbox className="size-3.5" /> : <Mail className="size-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">{item.title}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                      {new Date(item.at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {item.kind} · {item.sub}
                  </p>
                </div>
              </DropdownMenuItem>
            ))}
          </div>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="justify-center text-xs font-medium" onClick={() => onOpenInbox()}>
          Open Enquiries Inbox
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
