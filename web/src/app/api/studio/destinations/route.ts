import { NextResponse } from 'next/server'
import { createDestination } from '@/lib/store'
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
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const country = typeof body?.country === 'string' ? body.country.trim().toLowerCase() : 'tanzania'
    const lat = Number(body?.lat)
    const lng = Number(body?.lng)
    if (name.length < 2 || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: 'Location name and valid map coordinates (lat/lng) are required.' },
        { status: 400 },
      )
    }
    const created = createDestination({
      name,
      country,
      region: typeof body?.region === 'string' ? body.region : '',
      summary: typeof body?.summary === 'string' ? body.summary : '',
      notes: typeof body?.notes === 'string' ? body.notes : '',
      lat,
      lng,
      pic: parsePic(body?.pic),
    })
    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not add map location.' }, { status: 400 })
  }
}
