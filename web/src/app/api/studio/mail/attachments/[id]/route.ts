import { NextResponse } from 'next/server'
import { getMailAttachmentById } from '@/lib/mail/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SAFE_INLINE_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/csv',
  'video/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
])

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  const { id } = await ctx.params
  const att = await getMailAttachmentById(id)
  if (!att) {
    return NextResponse.json({ error: 'Attachment not found.' }, { status: 404 })
  }

  const inlineRequested = new URL(req.url).searchParams.get('inline') === '1'
  const mime = (att.contentType || 'application/octet-stream').split(';')[0].trim().toLowerCase()
  const safeInline = inlineRequested && SAFE_INLINE_TYPES.has(mime)
  const safeName = att.filename.replace(/["\r\n\\]/g, '_')

  return new NextResponse(new Uint8Array(att.content), {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Content-Length': String(att.content.length),
      'Content-Disposition': `${safeInline ? 'inline' : 'attachment'}; filename="${safeName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300',
    },
  })
}
