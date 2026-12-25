import { NextResponse } from 'next/server'
import { checkDatabaseHealth } from '@/lib/db'

export const dynamic = 'force-dynamic'

export async function GET() {
  const database = await checkDatabaseHealth()
  return NextResponse.json(
    { ok: database.connected, service: 'nashivai-safaris', database },
    { status: database.connected ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  )
}
