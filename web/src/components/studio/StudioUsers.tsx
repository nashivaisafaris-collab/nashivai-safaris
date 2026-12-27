'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, PaperPlaneTilt, Trash, UserPlus } from '@phosphor-icons/react'
import { formatMailFullTime, formatMailListTime } from '@/lib/format'
import type { AdminUser } from '@/lib/types'
import { useToast } from '../ToastProvider'
import { avatarToneClass, senderInitials } from './StudioMailSetupModal'
import { StudioUnsavedBar } from './StudioUnsavedBar'

const INPUT_CLASS =
  'h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13.5px] text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]'

const INLINE_INPUT_CLASS =
  'w-full rounded-[3px] border border-transparent bg-transparent px-2 py-1 text-[#1F1D1A] outline-none transition-colors duration-150 hover:border-[rgba(43,41,38,0.14)] focus:border-[#B87352] focus:bg-[#FCFBF8]'

interface UserDraft {
  name: string
  email: string
  notifyEnquiries: boolean
  notifyMail: boolean
}

function TogglePill({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string
  active: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`tactile inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[12px] font-medium transition-colors disabled:opacity-50 ${
        active
          ? 'border-[#B87352]/45 bg-[#B87352]/12 text-[#8C4E31]'
          : 'border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] text-[#635B52] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
      }`}
    >
      {active && <Check size={11} weight="bold" />}
      <span>{label}</span>
    </button>
  )
}

function isSameDraft(user: AdminUser, draft: UserDraft): boolean {
  return (
    draft.name.trim() === user.name.trim() &&
    draft.email.trim().toLowerCase() === user.email.trim().toLowerCase() &&
    draft.notifyEnquiries === user.notifyEnquiries &&
    draft.notifyMail === user.notifyMail
  )
}

export function StudioUsers() {
  const { toast } = useToast()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [databaseReady, setDatabaseReady] = useState(true)
  const [emailReady, setEmailReady] = useState(true)
  const [loading, setLoading] = useState(true)

  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newEnquiries, setNewEnquiries] = useState(true)
  const [newMail, setNewMail] = useState(true)
  const [adding, setAdding] = useState(false)

  const [drafts, setDrafts] = useState<Record<string, UserDraft>>({})
  const [saving, setSaving] = useState(false)
  const [resendingId, setResendingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/studio/users', { cache: 'no-store' })
      if (!res.ok) throw new Error('Could not load users')
      const json = (await res.json()) as {
        users: AdminUser[]
        databaseReady: boolean
        emailReady: boolean
      }
      setUsers(json.users || [])
      setDatabaseReady(Boolean(json.databaseReady))
      setEmailReady(Boolean(json.emailReady))
    } catch {
      toast({ title: 'Could not load users', tone: 'error' })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const changedUsers = useMemo(
    () =>
      users.filter((user) => {
        const draft = drafts[user.id]
        return draft ? !isSameDraft(user, draft) : false
      }),
    [users, drafts],
  )
  const isDirty = changedUsers.length > 0

  const getDraft = (user: AdminUser): UserDraft =>
    drafts[user.id] || {
      name: user.name,
      email: user.email,
      notifyEnquiries: user.notifyEnquiries,
      notifyMail: user.notifyMail,
    }

  const updateDraft = (user: AdminUser, patch: Partial<UserDraft>) => {
    setDrafts((prev) => {
      const base = prev[user.id] || {
        name: user.name,
        email: user.email,
        notifyEnquiries: user.notifyEnquiries,
        notifyMail: user.notifyMail,
      }
      const next = { ...base, ...patch }
      if (isSameDraft(user, next)) {
        const copy = { ...prev }
        delete copy[user.id]
        return copy
      }
      return { ...prev, [user.id]: next }
    })
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!databaseReady || !newEmail.trim() || adding) return
    setAdding(true)
    try {
      const res = await fetch('/api/studio/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName.trim(),
          email: newEmail.trim(),
          notifyEnquiries: newEnquiries,
          notifyMail: newMail,
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        user?: AdminUser
        welcomeSent?: boolean
        error?: string
      }
      if (!res.ok || !json.user) {
        toast({ title: json.error || 'Could not add user', tone: 'error' })
        return
      }
      setUsers((prev) => [...prev, json.user!])
      setNewName('')
      setNewEmail('')
      setNewEnquiries(true)
      setNewMail(true)
      toast({
        title: `Added ${json.user.name}`,
        description: json.welcomeSent
          ? 'Welcome email sent with Admin link.'
          : 'Saved. Welcome email not sent (Resend not configured here).',
        tone: 'success',
      })
    } catch {
      toast({ title: 'Could not add user', tone: 'error' })
    } finally {
      setAdding(false)
    }
  }

  const handleSave = async () => {
    if (!isDirty || saving) return
    for (const user of changedUsers) {
      const draft = drafts[user.id]
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim().toLowerCase())) {
        toast({ title: `Enter a valid email address for ${draft.name || user.name}.`, tone: 'error' })
        return
      }
    }
    setSaving(true)
    try {
      const updatedMap = new Map<string, AdminUser>()
      for (const user of changedUsers) {
        const draft = drafts[user.id]
        const res = await fetch(`/api/studio/users/${encodeURIComponent(user.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: draft.name.trim(),
            email: draft.email.trim().toLowerCase(),
            notifyEnquiries: draft.notifyEnquiries,
            notifyMail: draft.notifyMail,
          }),
        })
        const json = (await res.json().catch(() => ({}))) as { user?: AdminUser; error?: string }
        if (!res.ok || !json.user) {
          throw new Error(json.error || `Could not update ${user.email}`)
        }
        updatedMap.set(user.id, json.user)
      }
      setUsers((prev) => prev.map((u) => updatedMap.get(u.id) || u))
      setDrafts({})
      toast({ title: 'Users updated', tone: 'success' })
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Could not save users', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    setDrafts({})
    toast({ title: 'Changes discarded', tone: 'info' })
  }

  const handleResendWelcome = async (user: AdminUser) => {
    setResendingId(user.id)
    try {
      const res = await fetch(`/api/studio/users/${encodeURIComponent(user.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'welcome' }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        user?: AdminUser
        welcomeSent?: boolean
        error?: string
      }
      if (!res.ok) throw new Error(json.error || 'Could not resend welcome email')
      if (json.user) {
        setUsers((prev) => prev.map((u) => (u.id === json.user!.id ? json.user! : u)))
      }
      toast({
        title: json.welcomeSent ? `Welcome email sent to ${user.email}` : 'Welcome email not sent',
        description: json.welcomeSent ? undefined : 'Resend is not configured or this is an own mailbox address.',
        tone: json.welcomeSent ? 'success' : 'warning',
      })
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Could not resend', tone: 'error' })
    } finally {
      setResendingId(null)
    }
  }

  const handleDelete = async (user: AdminUser) => {
    setDeletingId(user.id)
    try {
      const res = await fetch(`/api/studio/users/${encodeURIComponent(user.id)}`, { method: 'DELETE' })
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(json.error || 'Could not remove user')
      }
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
      setDrafts((prev) => {
        const copy = { ...prev }
        delete copy[user.id]
        return copy
      })
      setConfirmDeleteId(null)
      toast({ title: `Removed ${user.name || user.email}`, tone: 'info' })
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Could not remove user', tone: 'error' })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAdd}
        className="rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-4"
      >
        <div className="grid items-center gap-2.5 sm:grid-cols-[1fr_1.4fr_auto_auto]">
          <input
            type="text"
            value={newName}
            disabled={!databaseReady || adding}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name"
            aria-label="User name"
            className={INPUT_CLASS}
          />
          <input
            type="email"
            required
            value={newEmail}
            disabled={!databaseReady || adding}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="name@example.com"
            aria-label="User email"
            className={INPUT_CLASS}
          />
          <div className="flex items-center gap-1.5">
            <TogglePill
              label="Enquiries"
              active={newEnquiries}
              disabled={!databaseReady || adding}
              onClick={() => setNewEnquiries((v) => !v)}
            />
            <TogglePill
              label="Mail"
              active={newMail}
              disabled={!databaseReady || adding}
              onClick={() => setNewMail((v) => !v)}
            />
          </div>
          <button
            type="submit"
            disabled={!databaseReady || adding || !newEmail.trim()}
            className="tactile inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[4px] bg-[#B87352] px-4 text-[13px] font-medium text-white hover:bg-[#9F5F41] disabled:opacity-50"
          >
            <UserPlus size={15} weight="bold" />
            <span>{adding ? 'Adding...' : 'Add user'}</span>
          </button>
        </div>

        {!databaseReady && (
          <p className="mt-2.5 text-[12px] text-[#9A5536]">
            Users require a PostgreSQL database (DATABASE_URL). Connect Postgres to add recipients.
          </p>
        )}
        {databaseReady && !emailReady && (
          <p className="mt-2.5 text-[12px] text-[#9A5536]">
            Resend is not configured in this environment, so emails will not send.
          </p>
        )}
      </form>

      <section className="overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(43,41,38,0.1)] px-4 py-2.5 text-[12px]">
          <span className="font-semibold text-[#1F1D1A] tabular-nums">
            {users.length} {users.length === 1 ? 'user' : 'users'}
          </span>
          <span className="text-[#635B52]">
            Alerts: enquiries instantly, mail at most every 15 min
          </span>
        </div>

        {loading ? (
          <div className="px-4 py-12 text-center text-[13px] text-[#635B52]">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="px-5 py-14 text-center text-[13px] text-[#635B52]">
            No users yet. Add a teammate above to email them when enquiries or mail arrive.
          </div>
        ) : (
          <div className="divide-y divide-[rgba(43,41,38,0.08)]">
            {users.map((user) => {
              const draft = getDraft(user)
              const rowChanged = !isSameDraft(user, draft)
              const avatarLabel = draft.name || draft.email || 'User'
              return (
                <div
                  key={user.id}
                  className={`flex flex-wrap items-center gap-3 px-4 py-3 transition-colors ${
                    rowChanged ? 'bg-[#B87352]/[0.05]' : 'hover:bg-[#F4F1EC]/55'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold ${avatarToneClass(avatarLabel)}`}
                  >
                    {senderInitials(avatarLabel)}
                  </span>

                  <div className="grid min-w-[200px] flex-1 gap-1 sm:grid-cols-[0.85fr_1.15fr] sm:gap-2">
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => updateDraft(user, { name: e.target.value })}
                      aria-label={`Name for ${user.email}`}
                      className={`${INLINE_INPUT_CLASS} text-[13.5px] font-medium`}
                    />
                    <input
                      type="email"
                      value={draft.email}
                      onChange={(e) => updateDraft(user, { email: e.target.value })}
                      aria-label={`Email for ${user.name || user.email}`}
                      className={`${INLINE_INPUT_CLASS} text-[13px] text-[#46403A]`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <TogglePill
                      label="Enquiries"
                      active={draft.notifyEnquiries}
                      onClick={() => updateDraft(user, { notifyEnquiries: !draft.notifyEnquiries })}
                    />
                    <TogglePill
                      label="Mail"
                      active={draft.notifyMail}
                      onClick={() => updateDraft(user, { notifyMail: !draft.notifyMail })}
                    />
                  </div>

                  <span
                    title={user.lastNotifiedAt ? formatMailFullTime(user.lastNotifiedAt) : undefined}
                    className="w-[138px] shrink-0 text-[11.5px] tabular-nums text-[#635B52]"
                  >
                    {user.lastNotifiedAt
                      ? `Last alert ${formatMailListTime(user.lastNotifiedAt)}`
                      : 'No alerts yet'}
                  </span>

                  <div className="ml-auto flex shrink-0 items-center gap-1.5">
                    {confirmDeleteId === user.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === user.id}
                          onClick={() => setConfirmDeleteId(null)}
                          className="tactile h-8 rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-2.5 text-[12px] font-medium text-[#46403A] hover:text-[#1F1D1A]"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === user.id}
                          onClick={() => void handleDelete(user)}
                          className="tactile h-8 rounded-[4px] bg-[#B84A39] px-2.5 text-[12px] font-medium text-white hover:bg-[#9C3B2C] disabled:opacity-50"
                        >
                          {deletingId === user.id ? 'Removing...' : 'Delete'}
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={resendingId === user.id}
                          onClick={() => void handleResendWelcome(user)}
                          title="Resend welcome email"
                          aria-label={`Resend welcome email to ${user.email}`}
                          className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B87352] hover:text-[#1F1D1A] disabled:opacity-45"
                        >
                          <PaperPlaneTilt size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(user.id)}
                          title="Remove user"
                          aria-label={`Remove ${user.email}`}
                          className="tactile flex h-8 w-8 items-center justify-center rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#46403A] hover:border-[#B84A39] hover:text-[#B84A39]"
                        >
                          <Trash size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <StudioUnsavedBar
        dirty={isDirty}
        saving={saving}
        message={`${changedUsers.length} unsaved ${changedUsers.length === 1 ? 'change' : 'changes'}`}
        onCancel={handleCancel}
        onSave={() => void handleSave()}
      />
    </div>
  )
}
