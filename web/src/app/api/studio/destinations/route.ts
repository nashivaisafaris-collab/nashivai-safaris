import { NextResponse } from 'next/server'
import { createDestination } from '@/lib/store'
import { parsePic } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { MonthSeason } from '@/lib/types'

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const body = await req.json()
    const kind = body?.kind === 'country' ? 'country' : 'park'
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const country = typeof body?.country === 'string' ? body.country.trim().toLowerCase() : 'tanzania'

    if (kind === 'country') {
      const slug =
        typeof body?.id === 'string' && body.id.trim()
          ? body.id.trim().toLowerCase()
          : country || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      if (name.length < 2 || slug.length < 2) {
        return NextResponse.json(
          { error: 'Select a valid country name and identifier.' },
          { status: 400 },
        )
      }
      const months: MonthSeason[] | undefined =
        Array.isArray(body?.months) && body.months.length === 12
          ? body.months.map((m: Partial<MonthSeason>) => ({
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
          : undefined

      const created = await createDestination({
        kind: 'country',
        id: slug,
        name,
        country: slug,
        flag: typeof body?.flag === 'string' ? body.flag.trim().toLowerCase() : undefined,
        region: typeof body?.region === 'string' ? body.region : '',
        summary: typeof body?.summary === 'string' ? body.summary : '',
        notes: typeof body?.notes === 'string' ? body.notes : '',
        highlight: typeof body?.highlight === 'string' ? body.highlight : '',
        lat: typeof body?.lat === 'number' && Number.isFinite(body.lat) ? body.lat : undefined,
        lng: typeof body?.lng === 'number' && Number.isFinite(body.lng) ? body.lng : undefined,
        pic: parsePic(body?.pic),
        months,
      })
      return NextResponse.json(created, { status: 201 })
    }

    const lat = Number(body?.lat)
    const lng = Number(body?.lng)
    if (name.length < 2 || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: 'Location name and valid map coordinates (lat/lng) are required.' },
        { status: 400 },
      )
    }
    const created = await createDestination({
      kind: 'park',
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
  } catch (err) {
    if (err instanceof Error && err.message === 'COUNTRY_EXISTS') {
      return NextResponse.json(
        { error: 'This country is already active in your destinations.' },
        { status: 409 },
      )
    }
    return NextResponse.json({ error: 'Could not add map location.' }, { status: 400 })
  }
}
