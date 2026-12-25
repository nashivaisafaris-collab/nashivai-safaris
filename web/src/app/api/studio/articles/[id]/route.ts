import { NextResponse } from 'next/server'
import { deleteArticle, updateArticle } from '@/lib/store'
import { parsePic } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const { id } = await ctx.params
    const body = await req.json()
    const patch: Parameters<typeof updateArticle>[1] = {}
    if (typeof body.title === 'string' && body.title.trim().length >= 3) patch.title = body.title.trim()
    if (typeof body.body === 'string' && body.body.trim().length >= 10) patch.body = body.body.trim()
    if (typeof body.category === 'string' && body.category.trim()) patch.category = body.category.trim()
    const parsedPic = parsePic(body.pic)
    if (parsedPic !== undefined) patch.pic = parsedPic

    const updated = await updateArticle(id, patch)
    if (!updated) return NextResponse.json({ error: 'Journal story not found.' }, { status: 404 })
    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Could not update journal story.' }, { status: 400 })
  }
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  const { id } = await ctx.params
  const ok = await deleteArticle(id)
  if (!ok) return NextResponse.json({ error: 'Journal story not found.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
