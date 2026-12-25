import { NextResponse } from 'next/server'
import { getStudioData } from '@/lib/store'
import { requireStudioApiAuth } from '@/lib/studioAuth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const denied = await requireStudioApiAuth()
  if (denied) return denied
  return NextResponse.json(await getStudioData(), { headers: { 'Cache-Control': 'no-store' } })
}
