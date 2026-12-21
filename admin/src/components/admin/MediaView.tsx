'use client'

import { photoUrl } from '@/lib/adminApi'
import { useMemo, useState } from 'react'
import { Search, Trash2, Upload } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

interface MediaViewProps {
  onSaved: () => void
  photos: Record<string, string>
  uploadedPhotoIds?: number[]
}

export function MediaView({ photos, uploadedPhotoIds = [], onSaved }: MediaViewProps) {
  const [upload, setUpload] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(24)
  const [active, setActive] = useState<{ id: string; caption: string } | null>(null)

  const uploadedSet = useMemo(() => new Set(uploadedPhotoIds.map(String)), [uploadedPhotoIds])

  async function addPhoto(form: HTMLFormElement) {
    const fields = new FormData(form)
    const file = fields.get('file')
    setSaving(true)
    setUpload('')
    try {
      if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15000000) {
        throw Error('Choose a JPG, PNG, or WebP under 15 MB.')
      }
      const bitmap = await createImageBitmap(file)
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const ctx = canvas.getContext('2d', { alpha: false })
      if (!ctx) throw Error('This browser cannot process the image.')
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      const data = canvas.toDataURL('image/webp', 0.8).split(',')[1]
      const res = await fetch('/api/admin/photographs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caption: fields.get('caption'), data }),
      })
      if (!res.ok) throw Error('Could not save this photo. Check the caption and try again.')
      const { id } = await res.json()
      setQuery('P' + id)
      setUpload(`Uploaded P${id} (compressed WebP). Ready to assign in Packages, Destinations, or Journal.`)
      form.reset()
      onSaved()
    } catch (error) {
      setUpload(error instanceof Error ? error.message : 'Could not upload photograph.')
    } finally {
      setSaving(false)
    }
  }

  async function removePhoto(id: string) {
    if (!confirm(`Delete uploaded photo P${id}? Make sure no package or destination currently uses it.`)) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/admin/photographs/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setActive(null)
        onSaved()
      }
    } finally {
      setDeletingId(null)
    }
  }

  const allPhotos = useMemo(
    () =>
      Object.entries(photos)
        .map(([id, caption]) => ({ id, caption }))
        .sort((a, b) => Number(b.id) - Number(a.id)),
    [photos],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allPhotos
    return allPhotos.filter((p) => {
      const code = 'p' + p.id.padStart(3, '0')
      return code.includes(q) || p.id === q || p.caption.toLowerCase().includes(q)
    })
  }, [allPhotos, query])

  const visible = filtered.slice(0, limit)

  return (
    <div className="space-y-4">
      <form
        className="space-y-3 rounded-xl border bg-card p-4 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          addPhoto(e.currentTarget)
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 flex-auto">
            Upload image (auto-converted to WebP)
            <Input type="file" name="file" required accept="image/jpeg,image/png,image/webp" className="mt-1" />
          </label>
          <label className="min-w-0 flex-auto">
            Caption / alt text
            <Input name="caption" required maxLength={150} placeholder="e.g. Elephants crossing Tarangire River" className="mt-1" />
          </label>
          <Button className="studio-press" disabled={saving}>
            <Upload className="size-3.5" />
            {saving ? 'Converting…' : 'Upload photo'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground" role="status">
          {upload || 'Images are automatically resized to 1600px max and stored as compressed WebP.'}
        </p>
      </form>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(24)
            }}
            placeholder="Search by photo ID (P117) or subject..."
            className="pl-9"
          />
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          Showing {visible.length} of {filtered.length} WebP photographs
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {visible.map((p) => {
          const code = 'P' + p.id.padStart(3, '0')
          const isCustom = uploadedSet.has(p.id)
          return (
            <Card
              key={p.id}
              className="studio-card-click group cursor-pointer overflow-hidden"
              onClick={() => setActive(p)}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <img
                  src={photoUrl(p.id)}
                  alt={p.caption}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
                <Badge
                  variant="secondary"
                  className="absolute top-2 left-2 bg-background/85 font-mono text-[10px] backdrop-blur-sm"
                >
                  {code}
                </Badge>
                {isCustom && (
                  <Badge className="absolute top-2 right-2 text-[10px]">Uploaded</Badge>
                )}
              </div>
              <div className="p-2.5">
                <p className="line-clamp-2 text-xs leading-snug text-muted-foreground">{p.caption}</p>
              </div>
            </Card>
          )
        })}
      </div>

      {visible.length < filtered.length && (
        <div className="flex justify-center pt-2">
          <Button variant="outline" className="studio-press" onClick={() => setLimit((n) => n + 36)}>
            Load more photos ({filtered.length - visible.length} remaining)
          </Button>
        </div>
      )}

      <Dialog open={Boolean(active)} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="sm:max-w-2xl">
          {active && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-mono">P{active.id.padStart(3, '0')}</Badge>
                    <Badge variant="secondary">/assets/{active.id}.webp</Badge>
                  </div>
                  {uploadedSet.has(active.id) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={deletingId === active.id}
                      onClick={() => removePhoto(active.id)}
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </Button>
                  )}
                </div>
                <DialogTitle className="pt-1 text-base">{active.caption}</DialogTitle>
                <DialogDescription>
                  Compressed WebP photograph ready for packages, destinations, hero slides, and journal articles.
                </DialogDescription>
              </DialogHeader>
              <div className="overflow-hidden rounded-lg border bg-muted">
                <img
                  src={photoUrl(active.id)}
                  alt={active.caption}
                  className="max-h-[65vh] w-full object-contain"
                />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
