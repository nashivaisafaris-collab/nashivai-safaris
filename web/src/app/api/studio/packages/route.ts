import { NextResponse } from 'next/server'
import { createTrip } from '@/lib/store'
import { cleanStringArray, parsePic } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { PackageStatus } from '@/lib/types'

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

    const created = await createTrip({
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
      ...(body.routeMap &&
      typeof body.routeMap === 'object' &&
      Array.isArray(body.routeMap.points) &&
      body.routeMap.points.length > 0
        ? {
            routeMap: {
              area:
                typeof body.routeMap.area === 'string' && body.routeMap.area.trim()
                  ? body.routeMap.area.trim()
                  : 'auto',
              points: cleanStringArray(body.routeMap.points),
              ...(typeof body.routeMap.start === 'string' && body.routeMap.start.trim()
                ? { start: body.routeMap.start.trim() }
                : {}),
            },
          }
        : {}),
    })

    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not create safari package.' }, { status: 400 })
  }
}
