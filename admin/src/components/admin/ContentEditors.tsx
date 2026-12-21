'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { fieldClass, useAdminSave } from '@/lib/adminApi'
import type { AdminApiPayload, ContactSettings } from '@/types/admin'

const contactFields: [keyof ContactSettings, string, string][] = [
  ['phone', 'Main phone (header, footer, call button)', '+255 766 531 943'],
  ['whatsapp', 'WhatsApp number (digits only, with country code)', '255766531943'],
  ['officePhone', 'Office phone (contact page)', '+255 747 746 327'],
  ['email', 'Email address', 'info@nashivaisafaris.com'],
  ['address', 'Arusha office address', 'AICC, East Africa Road, Arusha, Tanzania'],
  ['usOffice', 'United States office (blank to hide)', 'Puyallup, Washington'],
  ['usPhone', 'United States phone', '+1 (253) 651-2946'],
  ['instagram', 'Instagram link (https://…)', 'https://www.instagram.com/…'],
  ['linkedin', 'LinkedIn link (https://…)', 'https://www.linkedin.com/company/…'],
  ['tripadvisor', 'Tripadvisor link (https://…)', 'https://www.tripadvisor.com/…'],
]

export function ContactSettingsForm({ data, onSaved }: { data: AdminApiPayload; onSaved: () => void }) {
  const [value, setValue] = useState<ContactSettings>(data.settings.contact)
  const { save, busy, message } = useAdminSave(onSaved)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Contact Details &amp; Social Links</CardTitle>
        <CardDescription>Updates the top bar, Start Here panel, footer, contact page, and Tripadvisor links live.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="grid gap-4 text-sm sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            save('settings/contact', { ...value, revision: data.settings.revisions.contact })
          }}
        >
          {contactFields.map(([key, label, placeholder]) => (
            <label key={key} className={key === 'address' || key === 'tripadvisor' ? 'sm:col-span-2' : ''}>
              {label}
              <Input
                value={value[key]}
                placeholder={placeholder}
                required={['phone', 'whatsapp', 'email', 'address'].includes(key)}
                type={key === 'email' ? 'email' : key.match(/instagram|linkedin|tripadvisor/) ? 'url' : 'text'}
                onChange={(e) => setValue({ ...value, [key]: e.target.value })}
              />
            </label>
          ))}
          <div className="flex items-center gap-3 sm:col-span-2">
            <Button className="studio-press" disabled={busy}>
              {busy ? 'Saving…' : 'Save contact details'}
            </Button>
            <span role="status" className="text-xs text-muted-foreground">{message}</span>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export function FaqEditor({ data, onSaved }: { data: AdminApiPayload; onSaved: () => void }) {
  const [items, setItems] = useState(() => data.faq.map((q, i) => ({ q, a: data.faqAnswers[i] || '' })))
  const { save, busy, message } = useAdminSave(onSaved)

  const edit = (i: number, patch: Partial<{ q: string; a: string }>) =>
    setItems(items.map((row, j) => (j === i ? { ...row, ...patch } : row)))

  const addItem = () => setItems([...items, { q: '', a: '' }])
  const removeItem = (i: number) => {
    if (items.length <= 1) return
    setItems(items.filter((_, j) => j !== i))
  }

  return (
    <form
      className="space-y-4 text-sm"
      onSubmit={(e) => {
        e.preventDefault()
        save('settings/faq', {
          revision: data.settings.revisions.faq,
          items: items.map((r) => ({
            q: r.q.replace(/\s*\n\s*/g, ' ').trim(),
            a: r.a.replace(/\s*\n\s*/g, ' ').trim(),
          })),
        })
      }}
    >
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base">Frequently Asked Questions ({items.length})</CardTitle>
            <CardDescription>Edit, add, or remove questions shown on /faq and the homepage.</CardDescription>
          </div>
          <Button type="button" size="sm" variant="outline" className="studio-press" onClick={addItem} disabled={items.length >= 60}>
            <Plus className="size-3.5" /> Add question
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((row, i) => (
            <div key={i} className="grid gap-2 border-t pt-4 first:border-0 first:pt-0">
              <div className="flex items-end gap-2">
                <label className="min-w-0 flex-1">
                  <span className="text-xs font-medium text-muted-foreground">Q{i + 1}</span>
                  <Input
                    required
                    minLength={3}
                    maxLength={200}
                    placeholder="Enter question..."
                    value={row.q}
                    onChange={(e) => edit(i, { q: e.target.value })}
                  />
                </label>
                {items.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeItem(i)}
                    aria-label={`Remove question ${i + 1}`}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                )}
              </div>
              <label>
                <span className="sr-only">Answer {i + 1}</span>
                <textarea
                  required
                  minLength={3}
                  maxLength={1500}
                  rows={2}
                  placeholder="Write a clear answer..."
                  className={fieldClass}
                  value={row.a}
                  onChange={(e) => edit(i, { a: e.target.value })}
                />
              </label>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="sticky bottom-0 flex items-center gap-3 rounded-lg border bg-background/95 px-4 py-3 backdrop-blur-sm">
        <Button className="studio-press" disabled={busy}>{busy ? 'Saving…' : 'Save FAQs'}</Button>
        <span role="status" className="text-xs text-muted-foreground">{message}</span>
      </div>
    </form>
  )
}
