import { NextResponse } from 'next/server'
import { createHubItem } from '@/lib/store'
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

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = await req.json()
    const kind = body?.kind === 'stays' ? 'stays' : 'experiences'
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    if (name.length < 2) {
      return NextResponse.json({ error: 'Name is required.' }, { status: 400 })
    }

    const created = createHubItem(kind, {
      name,
      region: typeof body.region === 'string' ? body.region.trim() : 'East Africa',
      summary: typeof body.summary === 'string' ? body.summary.trim() : '',
      notes: typeof body.notes === 'string' ? body.notes.trim() : '',
      pic: parsePic(body.pic) ?? 72,
      linkedTrips: Array.isArray(body.linkedTrips)
        ? body.linkedTrips
            .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x: string) => x.trim().toUpperCase())
        : [],
    })

    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create item.' }, { status: 400 })
  }
}
