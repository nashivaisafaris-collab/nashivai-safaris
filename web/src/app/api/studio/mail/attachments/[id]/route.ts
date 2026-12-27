import { NextResponse } from 'next/server'
import { getMailAttachmentById } from '@/lib/mail/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  const { id } = await ctx.params
  const att = await getMailAttachmentById(id)
  if (!att) {
    return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 })
  }

  const safeName = att.filename.replace(/["\r\n\\]/g, '_')
  return new NextResponse(new Uint8Array(att.content), {
    status: 200,
    headers: {
      'Content-Type': att.contentType || 'application/octet-stream',
      'Content-Length': String(att.content.length),
      'Content-Disposition': `attachment; filename="${safeName}"`,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
