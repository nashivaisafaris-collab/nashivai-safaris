import { NextResponse } from 'next/server'
import { updateDestination } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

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
    if (typeof body.lat === 'number' && Number.isFinite(body.lat)) patch.lat = body.lat
    if (typeof body.lng === 'number' && Number.isFinite(body.lng)) patch.lng = body.lng

    const updated = updateDestination(id, patch)
    if (!updated) return NextResponse.json({ error: 'Destination not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Invalid destination update.' }, { status: 400 })
  }
}
