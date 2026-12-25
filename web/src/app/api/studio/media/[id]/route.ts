import { NextResponse } from 'next/server'
import { deleteMediaAsset } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const ok = await deleteMediaAsset(id)
  if (!ok) return NextResponse.json({ error: 'Media asset not found or built-in.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
