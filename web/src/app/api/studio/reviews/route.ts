import { NextResponse } from 'next/server'
import { createReview } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export async function POST(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  try {
    const body = await req.json()
    const guestName = typeof body?.guestName === 'string' ? body.guestName.trim() : ''
    const quote = typeof body?.quote === 'string' ? body.quote.trim() : ''
    if (guestName.length < 2 || quote.length < 10) {
      return NextResponse.json(
        { error: 'Guest name and review quote (10+ characters) are required.' },
        { status: 400 },
      )
    }
    const created = await createReview({
      guestName,
      country: typeof body?.country === 'string' ? body.country.trim() : '',
      rating:
        typeof body?.rating === 'number' ? Math.min(5, Math.max(1, Math.round(body.rating))) : 5,
      tripTitle: typeof body?.tripTitle === 'string' ? body.tripTitle.trim() : '',
      travelDate: typeof body?.travelDate === 'string' ? body.travelDate.trim() : '',
      quote,
      source:
        typeof body?.source === 'string' && body.source.trim() ? body.source.trim() : 'Direct',
      published: typeof body?.published === 'boolean' ? body.published : true,
    })
    return NextResponse.json(created, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Could not save review.' }, { status: 400 })
  }
}
