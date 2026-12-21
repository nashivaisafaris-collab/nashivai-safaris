'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { fieldClass, useAdminSave } from '@/lib/adminApi'
import type { AdminApiPayload, HubEntry, Trip } from '@/types/admin'
import { DirectoryView } from './DirectoryView'
import { PhotoField, TripChoices } from './GuidesView'

export function HubsView({
  data,
  onSaved,
  onInspectTrip,
}: {
  data: AdminApiPayload
  onSaved: () => void
  onInspectTrip: (trip: Trip) => void
}) {
  const [kind, setKind] = useState<'experiences' | 'stays'>('experiences')
  const [draft, setDraft] = useState<HubEntry | null>(null)
  const { save, busy, message } = useAdminSave(() => {
    setDraft(null)
    onSaved()
  })

  const source = kind === 'stays' ? data.stays : data.experiences
  const revision = data.settings.revisions[kind]
  const trips = Object.values(data.trips)

  return (
    <div className="space-y-4">
      <Tabs value={kind} onValueChange={(v) => setKind(v as 'experiences' | 'stays')}>
        <TabsList>
          <TabsTrigger value="experiences">Experiences ({data.experiences.length})</TabsTrigger>
          <TabsTrigger value="stays">Accommodations ({data.stays.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="experiences" className="mt-4">
          <DirectoryView
            items={data.experiences.map((item) => ({ ...item, publicPath: `/experiences/${item.id}` }))}
            tripsMap={data.trips}
            onInspectTrip={onInspectTrip}
            placeholder="Search safari experiences..."
            onEdit={(id) => setDraft(data.experiences.find((entry) => entry.id === id) || null)}
          />
        </TabsContent>

        <TabsContent value="stays" className="mt-4">
          <DirectoryView
            items={data.stays.map((item) => ({ ...item, publicPath: `/stays/${item.id}` }))}
            tripsMap={data.trips}
            onInspectTrip={onInspectTrip}
            placeholder="Search accommodation styles..."
            onEdit={(id) => setDraft(data.stays.find((entry) => entry.id === id) || null)}
          />
        </TabsContent>
      </Tabs>

      <Sheet open={Boolean(draft)} onOpenChange={(open) => { if (!open && !busy) setDraft(null) }}>
        {draft && (
          <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Edit {draft.name}</SheetTitle>
              <SheetDescription>Updates /{kind}/{draft.id} live across the storefront.</SheetDescription>
            </SheetHeader>
            <form
              className="space-y-4 px-5 pb-6 text-sm"
              onSubmit={(e) => {
                e.preventDefault()
                const para = (s: string) => s.replace(/\s*\n\s*/g, ' ').trim()
                save(`settings/hubs/${kind}/${draft.id}`, {
                  ...draft,
                  name: para(draft.name),
                  region: para(draft.region),
                  summary: para(draft.summary),
                  notes: para(draft.notes),
                  revision,
                })
              }}
            >
              <label className="block">Name
                <Input required minLength={2} maxLength={80} value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </label>
              <label className="block">Label / region
                <Input required minLength={2} maxLength={80} value={draft.region}
                  onChange={(e) => setDraft({ ...draft, region: e.target.value })} />
              </label>
              <PhotoField photos={data.photos} pic={draft.pic} change={(pic) => setDraft({ ...draft, pic })} />
              <label className="block">Introduction
                <textarea required className={fieldClass} rows={3} maxLength={550} value={draft.summary}
                  onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
              </label>
              <label className="block">Planning notes
                <textarea required className={fieldClass} rows={4} maxLength={1200} value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
              </label>
              <TripChoices trips={trips} value={draft.linkedTrips} max={40}
                change={(linkedTrips) => setDraft({ ...draft, linkedTrips })} />
              <div className="sticky bottom-0 flex items-center gap-3 border-t bg-background py-3">
                <Button className="studio-press" disabled={!draft.pic || busy}>
                  {busy ? 'Saving…' : 'Save changes'}
                </Button>
                <span role="status" className="text-xs text-muted-foreground">{message}</span>
              </div>
            </form>
          </SheetContent>
        )}
      </Sheet>
    </div>
  )
}
