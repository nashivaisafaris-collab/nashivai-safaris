import { NextResponse } from 'next/server'
import { deleteTrip, updateTrip } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { PackageStatus, PicRef } from '@/lib/types'

function cleanStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    .map((x) => x.trim())
}

function parsePic(value: unknown): PicRef | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (/^\d+$/.test(trimmed)) return Number(trimmed)
    if (isSafeMediaUrl(trimmed)) return trimmed
  }
  return undefined
}

export async function PATCH(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const { code } = await ctx.params
    const body = await req.json()
    const patch: Parameters<typeof updateTrip>[1] = {}
    if (body.status && ['published', 'draft', 'retired'].includes(body.status)) {
      patch.status = body.status as PackageStatus
    }
    if (typeof body.title === 'string' && body.title.trim().length >= 3) patch.title = body.title.trim()
    if (
      body.fromPrice === null ||
      (typeof body.fromPrice === 'number' && Number.isFinite(body.fromPrice) && body.fromPrice >= 0)
    ) {
      patch.fromPrice = body.fromPrice
    }
    if (typeof body.intro === 'string') patch.intro = body.intro.trim()
    if (typeof body.bestTime === 'string') patch.bestTime = body.bestTime.trim()
    if (typeof body.days === 'number' && body.days >= 1 && body.days <= 30) patch.days = Math.round(body.days)
    if (typeof body.style === 'string' && body.style.trim()) patch.style = body.style.trim()
    if (typeof body.country === 'string' && body.country.trim()) patch.country = body.country.trim().toLowerCase()
    if (typeof body.type === 'string' && body.type.trim()) patch.type = body.type.trim()
    const parsedPic = parsePic(body.pic)
    if (parsedPic !== undefined) patch.pic = parsedPic
    if (Array.isArray(body.stops)) patch.stops = cleanStringArray(body.stops)
    if (Array.isArray(body.highlights)) patch.highlights = cleanStringArray(body.highlights)
    if (Array.isArray(body.includes)) patch.includes = cleanStringArray(body.includes)
    if (Array.isArray(body.excludes)) patch.excludes = cleanStringArray(body.excludes)
    if (Array.isArray(body.notes)) patch.notes = cleanStringArray(body.notes)
    if (typeof body.rateIntro === 'string') patch.rateIntro = body.rateIntro.trim()
    if (Array.isArray(body.route)) {
      patch.route = body.route
        .filter(
          (day: unknown): day is [string, string[]] =>
            Array.isArray(day) && typeof day[0] === 'string' && Array.isArray(day[1]),
        )
        .map(([dayTitle, bullets]: [string, string[]]) => [
          dayTitle.trim(),
          cleanStringArray(bullets),
        ] as [string, string[]])
        .filter(([dayTitle]: [string, string[]]) => dayTitle.length > 0)
    }
    if (
      body.routeMap &&
      typeof body.routeMap === 'object' &&
      typeof body.routeMap.area === 'string' &&
      Array.isArray(body.routeMap.points)
    ) {
      patch.routeMap = {
        area: body.routeMap.area.trim(),
        points: body.routeMap.points.filter(
          (p: unknown): p is string => typeof p === 'string' && p.trim().length > 0,
        ),
        ...(typeof body.routeMap.start === 'string' && body.routeMap.start.trim()
          ? { start: body.routeMap.start.trim() }
          : {}),
      }
    }

    const updated = updateTrip(code, patch)
    if (!updated) return NextResponse.json({ error: 'Package not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Invalid package update payload.' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { code } = await ctx.params
  const ok = deleteTrip(code)
  if (!ok) return NextResponse.json({ error: 'Package not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
