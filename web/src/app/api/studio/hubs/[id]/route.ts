import { NextResponse } from 'next/server'
import { deleteHubItem, updateHubItem } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { PicRef } from '@/lib/types'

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
    const kind = body?.kind === 'stays' ? 'stays' : 'experiences'
    const patch: Parameters<typeof updateHubItem>[2] = {}
    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim()
    if (typeof body.region === 'string') patch.region = body.region.trim()
    if (typeof body.summary === 'string') patch.summary = body.summary.trim()
    if (typeof body.notes === 'string') patch.notes = body.notes.trim()
    const parsedPic = parsePic(body.pic)
    if (parsedPic !== undefined) patch.pic = parsedPic
    if (Array.isArray(body.linkedTrips)) {
      patch.linkedTrips = body.linkedTrips
        .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x: string) => x.trim().toUpperCase())
    }

    const updated = updateHubItem(kind, id, patch)
    if (!updated) return NextResponse.json({ error: 'Item not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Could not update item.' }, { status: 400 })
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const url = new URL(req.url)
  const kind = url.searchParams.get('kind') === 'stays' ? 'stays' : 'experiences'
  const ok = deleteHubItem(kind, id)
  if (!ok) return NextResponse.json({ error: 'Item not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
