'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { fieldClass, useAdminSave } from '@/lib/adminApi'
import type { AdminApiPayload, HeroSlide, PolicyEntry } from '@/types/admin'
import { PhotoField } from './GuidesView'

export function HeroSlidesEditor({ data, onSaved }: { data: AdminApiPayload; onSaved: () => void }) {
  const [slides, setSlides] = useState<HeroSlide[]>(() => data.settings.heroSlides)
  const [active, setActive] = useState(0)
  const { save, busy, message } = useAdminSave(onSaved)
  const current = slides[active]
  const edit = (patch: Partial<HeroSlide>) =>
    setSlides(slides.map((s, i) => (i === active ? { ...s, ...patch } : s)))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Homepage Hero Slides (4)</CardTitle>
        <CardDescription>Edit the 4 opening banner scenes, headlines, and photos shown on /.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            save('settings/hero', { slides, revision: data.settings.revisions.hero })
          }}
        >
          <div className="flex flex-wrap gap-2">
            {slides.map((_, i) => (
              <Button key={i} type="button" size="sm" variant={active === i ? 'default' : 'outline'}
                className="studio-press" onClick={() => setActive(i)}>
                Slide {i + 1}
              </Button>
            ))}
          </div>
          <label className="block">Eyebrow / kicker
            <Input required maxLength={60} value={current.kicker}
              onChange={(e) => edit({ kicker: e.target.value })} />
          </label>
          <label className="block">Headline <span className="text-xs text-muted-foreground">(line break splits onto two lines)</span>
            <textarea required rows={2} maxLength={120} className={fieldClass} value={current.headline}
              onChange={(e) => edit({ headline: e.target.value })} />
          </label>
          <label className="block">Description
            <textarea required rows={2} maxLength={320} className={fieldClass} value={current.description}
              onChange={(e) => edit({ description: e.target.value })} />
          </label>
          <PhotoField photos={data.photos} pic={current.pic} change={(pic) => edit({ pic })} />
          <div className="flex items-center gap-3">
            <Button className="studio-press" disabled={busy || slides.some((s) => !s.pic)}>
              {busy ? 'Saving…' : 'Save hero slides'}
            </Button>
            <span role="status" className="text-xs text-muted-foreground">{message}</span>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

const policyLabels: [string, string][] = [
  ['booking', 'Booking & cancellation'],
  ['terms', 'Terms & conditions'],
  ['privacy', 'Privacy notice'],
]

export function PoliciesEditor({ data, onSaved }: { data: AdminApiPayload; onSaved: () => void }) {
  const [policies, setPolicies] = useState<Record<string, PolicyEntry>>(() => data.settings.policies)
  const [active, setActive] = useState('booking')
  const { save, busy, message } = useAdminSave(onSaved)
  const current = policies[active]
  const edit = (patch: Partial<PolicyEntry>) => setPolicies({ ...policies, [active]: { ...current, ...patch } })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Legal &amp; Booking Policies</CardTitle>
        <CardDescription>Updates /booking, /terms, and /privacy live on the storefront.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            save('settings/policies', { policies, revision: data.settings.revisions.policies })
          }}
        >
          <div className="flex flex-wrap gap-2">
            {policyLabels.map(([id, label]) => (
              <Button key={id} type="button" size="sm" variant={active === id ? 'default' : 'outline'}
                className="studio-press" onClick={() => setActive(id)}>
                {label}
              </Button>
            ))}
          </div>
          <label className="block">Page title
            <Input required maxLength={100} value={current.title} onChange={(e) => edit({ title: e.target.value })} />
          </label>
          <label className="block">First section heading
            <Input required maxLength={100} value={current.heading1} onChange={(e) => edit({ heading1: e.target.value })} />
          </label>
          <label className="block">First section copy
            <textarea required rows={3} maxLength={2000} className={fieldClass} value={current.body1}
              onChange={(e) => edit({ body1: e.target.value })} />
          </label>
          <label className="block">Second section heading
            <Input required maxLength={100} value={current.heading2} onChange={(e) => edit({ heading2: e.target.value })} />
          </label>
          <label className="block">Second section copy
            <textarea required rows={3} maxLength={2000} className={fieldClass} value={current.body2}
              onChange={(e) => edit({ body2: e.target.value })} />
          </label>
          <div className="flex items-center gap-3">
            <Button className="studio-press" disabled={busy}>{busy ? 'Saving…' : 'Save policies'}</Button>
            <span role="status" className="text-xs text-muted-foreground">{message}</span>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export function ArticleEditSheet({
  article,
  isNew,
  photos,
  revision,
  onClose,
  onSaved,
}: {
  article: [string, string, string, number] | null
  isNew?: boolean
  photos: Record<string, string>
  revision: number
  onClose: () => void
  onSaved: () => void
}) {
  const [title, setTitle] = useState(article?.[1] || '')
  const [body, setBody] = useState(article?.[2] || '')
  const [pic, setPic] = useState(article?.[3] || Number(Object.keys(photos)[0] || 72))
  const { save, busy, message } = useAdminSave(() => {
    onClose()
    onSaved()
  })

  return (
    <Sheet open={Boolean(article)} onOpenChange={(open) => { if (!open && !busy) onClose() }}>
      {article && (
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{isNew ? 'New Journal Story' : `Edit ${article[0]}`}</SheetTitle>
            <SheetDescription>
              {isNew ? 'Publishes directly to /journal.' : `Updates /journal/${article[0].toLowerCase()} live.`}
            </SheetDescription>
          </SheetHeader>
          <form
            className="space-y-4 px-5 pb-6 text-sm"
            onSubmit={(e) => {
              e.preventDefault()
              if (isNew) {
                save('settings/articles', { title: title.trim(), body: body.trim(), pic, revision }, 'POST')
              } else {
                save(`settings/articles/${article[0]}`, { title: title.trim(), body: body.trim(), pic, revision }, 'PATCH')
              }
            }}
          >
            <label className="block">Story title
              <Input required minLength={3} maxLength={160} placeholder="e.g. Dawn Over the Mara River"
                value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <PhotoField photos={photos} pic={pic} change={setPic} />
            <label className="block">Body text <span className="text-xs text-muted-foreground">(blank line starts a new paragraph)</span>
              <textarea required rows={12} maxLength={15000} className={fieldClass} value={body}
                onChange={(e) => setBody(e.target.value)} />
            </label>
            <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-3">
              <Button className="studio-press" disabled={busy || !pic}>
                {busy ? 'Saving…' : isNew ? 'Publish story' : 'Save story'}
              </Button>
              {!isNew && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={busy}
                  onClick={() => {
                    if (confirm(`Remove article ${article[0]} from /journal?`)) {
                      save(`settings/articles/${article[0]}`, undefined, 'DELETE')
                    }
                  }}
                >
                  <Trash2 className="size-3.5" /> Remove
                </Button>
              )}
              <span role="status" className="text-xs text-muted-foreground">{message}</span>
            </div>
          </form>
        </SheetContent>
      )}
    </Sheet>
  )
}
