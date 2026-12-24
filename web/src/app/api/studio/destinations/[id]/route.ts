import { NextResponse } from 'next/server'
import { deleteDestination, updateDestination } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { MonthSeason, PicRef } from '@/lib/types'

function parsePic(value: unknown): PicRef | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    if (isSafeMediaUrl(trimmed)) return trimmed
  }
  return undefined
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const { id } = await ctx.params
    const body = await req.json()
    const patch: Parameters<typeof updateDestination>[1] = {}
    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim()
    if (typeof body.region === 'string') patch.region = body.region.trim()
    if (typeof body.summary === 'string') patch.summary = body.summary.trim()
    if (typeof body.notes === 'string') patch.notes = body.notes.trim()
    if (typeof body.highlight === 'string') patch.highlight = body.highlight.trim()
    if (typeof body.lat === 'number' && Number.isFinite(body.lat)) patch.lat = body.lat
    if (typeof body.lng === 'number' && Number.isFinite(body.lng)) patch.lng = body.lng
    const parsedPic = parsePic(body.pic)
    if (parsedPic !== undefined) patch.pic = parsedPic
    if (Array.isArray(body.linkedTrips)) {
      patch.linkedTrips = body.linkedTrips
        .filter((c: unknown): c is string => typeof c === 'string' && c.trim().length > 0)
        .map((c: string) => c.trim().toUpperCase())
    }
    if (Array.isArray(body.months) && body.months.length === 12) {
      patch.months = body.months.map((m: Partial<MonthSeason>) => ({
        tip: typeof m?.tip === 'string' ? m.tip.trim() : '',
        tag: typeof m?.tag === 'string' ? m.tag.trim() : 'Good',
        tone: typeof m?.tone === 'string' ? m.tone.trim() : 'good',
        heading: typeof m?.heading === 'string' ? m.heading.trim() : '',
        description: typeof m?.description === 'string' ? m.description.trim() : '',
        routes: Array.isArray(m?.routes)
          ? m.routes
              .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
              .map((r) => r.trim().toUpperCase())
          : [],
      }))
    }

    const updated = updateDestination(id, patch)
    if (!updated) return NextResponse.json({ error: 'Destination not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Invalid destination update.' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const ok = deleteDestination(id)
  if (!ok) {
    return NextResponse.json(
      { error: 'Destination not found or cannot delete top-level country.' },
      { status: 404 },
    )
  }
  return NextResponse.json({ ok: true })
}
