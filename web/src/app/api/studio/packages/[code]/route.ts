import { NextResponse } from 'next/server'
import { updateTrip } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { PackageStatus } from '@/lib/types'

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
