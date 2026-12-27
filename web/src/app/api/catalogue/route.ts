import { NextResponse } from 'next/server'
import { getCatalogue } from '@/lib/store'

export const revalidate = 300

export async function GET() {
  return NextResponse.json(await getCatalogue(), {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600' },
  })
}
