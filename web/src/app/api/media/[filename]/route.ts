import { createReadStream, statSync } from 'node:fs'
import { extname } from 'node:path'
import { Readable } from 'node:stream'
import { NextResponse } from 'next/server'
import { resolveUploadedFilePath } from '@/lib/storePersistence'

export const dynamic = 'force-dynamic'

const MIME_BY_EXT: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
}

export async function GET(req: Request, ctx: { params: Promise<{ filename: string }> }) {
  const { filename } = await ctx.params
  const filePath = resolveUploadedFilePath(filename)
  if (!filePath) {
    return NextResponse.json({ error: 'Media file not found.' }, { status: 404 })
  }

  const ext = extname(filePath).toLowerCase()
  const contentType = MIME_BY_EXT[ext] || 'application/octet-stream'
  const size = statSync(filePath).size
  const rangeHeader = req.headers.get('range')

  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-')
    const start = Math.max(0, Number.parseInt(startStr, 10) || 0)
    const end = endStr ? Math.min(size - 1, Number.parseInt(endStr, 10)) : size - 1
    if (start >= size || start > end) {
      return new NextResponse(null, {
        status: 416,
        headers: { 'Content-Range': `bytes */${size}` },
      })
    }

    const chunkSize = end - start + 1
    const stream = createReadStream(filePath, { start, end })
    return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': String(chunkSize),
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=604800',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  const stream = createReadStream(filePath)
  return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
    status: 200,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(size),
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=604800',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
