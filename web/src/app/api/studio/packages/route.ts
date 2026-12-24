import { NextResponse } from 'next/server'
import { createTrip } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { PackageStatus, PicRef } from '@/lib/types'

function parsePic(value: unknown): PicRef | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    if (isSafeMediaUrl(trimmed)) return trimmed
  }
  return undefined
}

function cleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim())
}

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = await req.json()
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    if (title.length < 3) {
      return NextResponse.json({ error: 'Safari title must be at least 3 characters.' }, { status: 400 })
    }

    const fromPrice =
      body.fromPrice === null || body.fromPrice === '' || body.fromPrice === undefined
        ? null
        : Number(body.fromPrice)

    const route = Array.isArray(body.route)
      ? body.route
          .filter(
            (day: unknown): day is [string, string[]] =>
              Array.isArray(day) && typeof day[0] === 'string' && Array.isArray(day[1]),
          )
          .map(([dayTitle, bullets]: [string, string[]]) => [
            dayTitle.trim(),
            cleanStringArray(bullets),
          ] as [string, string[]])
          .filter(([dayTitle]: [string, string[]]) => dayTitle.length > 0)
      : []

    const created = createTrip({
      code: typeof body.code === 'string' ? body.code : undefined,
      title,
      country: typeof body.country === 'string' ? body.country.trim().toLowerCase() : 'tanzania',
      days: typeof body.days === 'number' && body.days >= 1 ? body.days : Number(body.days) || 5,
      style: typeof body.style === 'string' && body.style.trim() ? body.style.trim() : 'Mid-Range Lodge',
      fromPrice: fromPrice !== null && Number.isFinite(fromPrice) && fromPrice >= 0 ? fromPrice : null,
      intro: typeof body.intro === 'string' ? body.intro : '',
      bestTime: typeof body.bestTime === 'string' ? body.bestTime : 'June to October',
      pic: parsePic(body.pic),
      stops: cleanStringArray(body.stops),
      highlights: cleanStringArray(body.highlights),
      includes: cleanStringArray(body.includes),
      excludes: cleanStringArray(body.excludes),
      notes: cleanStringArray(body.notes),
      route,
      status: ['published', 'draft', 'retired'].includes(body.status)
        ? (body.status as PackageStatus)
        : 'published',
    })

    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create safari package.' }, { status: 400 })
  }
}
