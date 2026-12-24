import { NextResponse } from 'next/server'
import { addExternalMedia, addUploadedMedia, getStudioData } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const dynamic = 'force-dynamic'

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

const ALLOWED_VIDEO_MIME: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
}

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
}

export async function GET() {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  return NextResponse.json(getStudioData().mediaLibrary, {
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  const contentType = req.headers.get('content-type') || ''

  try {
    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const file = form.get('file')
      const label = String(form.get('label') || '').trim()

      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'Select a photo or video file to upload.' }, { status: 400 })
      }
      if (file.size === 0) {
        return NextResponse.json({ error: 'Uploaded file is empty.' }, { status: 400 })
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: 'File exceeds the 50 MB upload limit. Use an external video URL for larger films.' },
          { status: 413 },
        )
      }

      const mime = file.type.toLowerCase()
      let kind: 'video' | 'image' | null = null
      let ext = ''
      if (ALLOWED_VIDEO_MIME[mime]) {
        kind = 'video'
        ext = ALLOWED_VIDEO_MIME[mime]
      } else if (ALLOWED_IMAGE_MIME[mime]) {
        kind = 'image'
        ext = ALLOWED_IMAGE_MIME[mime]
      } else {
        const lowerName = file.name.toLowerCase()
        if (lowerName.endsWith('.mp4')) {
          kind = 'video'
          ext = 'mp4'
        } else if (lowerName.endsWith('.webm')) {
          kind = 'video'
          ext = 'webm'
        } else if (lowerName.endsWith('.webp')) {
          kind = 'image'
          ext = 'webp'
        } else if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) {
          kind = 'image'
          ext = 'jpg'
        } else if (lowerName.endsWith('.png')) {
          kind = 'image'
          ext = 'png'
        }
      }

      if (!kind || !ext) {
        return NextResponse.json(
          { error: 'Unsupported format. Upload MP4/WebM videos or WebP/JPG/PNG images.' },
          { status: 400 },
        )
      }

      const buffer = Buffer.from(await file.arrayBuffer())
      const cleanLabel = label || file.name.replace(/\.[^.]+$/, '')
      const created = addUploadedMedia({ kind, label: cleanLabel, ext, buffer })
      return NextResponse.json(created, { status: 201 })
    }

    const body = await req.json()
    const kind = body?.kind === 'video' ? 'video' : body?.kind === 'image' ? 'image' : null
    const url = typeof body?.url === 'string' ? body.url.trim() : ''
    const label = typeof body?.label === 'string' ? body.label.trim() : ''
    if (!kind || !isSafeMediaUrl(url)) {
      return NextResponse.json(
        { error: 'Provide a valid kind (video/image) and safe http(s) or relative URL.' },
        { status: 400 },
      )
    }

    const created = addExternalMedia({
      kind,
      label: label || url.split('/').pop() || 'External media',
      url,
      mobileUrl: typeof body?.mobileUrl === 'string' && isSafeMediaUrl(body.mobileUrl) ? body.mobileUrl.trim() : undefined,
      poster: typeof body?.poster === 'string' && isSafeMediaUrl(body.poster) ? body.poster.trim() : undefined,
    })
    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not save media asset.' }, { status: 400 })
  }
}
