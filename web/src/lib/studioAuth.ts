import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export const STUDIO_COOKIE_NAME = 'nashivai_studio_session'
export const STUDIO_SESSION_TTL_SEC = 60 * 60 * 24 * 7

const sha256 = (value: string) => createHash('sha256').update(String(value)).digest()

export function isStudioAuthRequired(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD || process.env.VERCEL === '1')
}

export function isStudioPasswordConfigured(): boolean {
  return (
    typeof process.env.ADMIN_PASSWORD === 'string' && process.env.ADMIN_PASSWORD.trim().length >= 6
  )
}

function getSigningKey(): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET || ''
  if (secret.trim().length >= 16) return sha256(secret.trim())
  return sha256(`nashivai-studio-session:${process.env.ADMIN_PASSWORD || ''}`)
}

function signExpiry(expSec: number): string {
  return createHmac('sha256', getSigningKey()).update(String(expSec)).digest('hex')
}

export function verifyStudioPassword(candidate: string): boolean {
  if (!isStudioPasswordConfigured() || typeof candidate !== 'string') return false
  const expected = sha256(process.env.ADMIN_PASSWORD!.trim())
  const actual = sha256(candidate.trim())
  return timingSafeEqual(expected, actual)
}

export function createSessionToken(): string {
  const exp = Math.floor(Date.now() / 1000) + STUDIO_SESSION_TTL_SEC
  return `${exp}.${signExpiry(exp)}`
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!isStudioAuthRequired()) return true
  if (!isStudioPasswordConfigured()) return false
  if (!token || !token.includes('.')) return false
  const [expStr, sig] = token.split('.')
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp * 1000 <= Date.now() || !/^[0-9a-f]{64}$/.test(sig)) {
    return false
  }
  const expected = signExpiry(exp)
  return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'))
}

export async function isCurrentStudioRequestAuthenticated(): Promise<boolean> {
  if (!isStudioAuthRequired()) return true
  const cookieStore = await cookies()
  return verifySessionToken(cookieStore.get(STUDIO_COOKIE_NAME)?.value)
}

export async function requireStudioApiAuth(): Promise<NextResponse | null> {
  const ok = await isCurrentStudioRequestAuthenticated()
  if (ok) return null
  return NextResponse.json({ error: 'Studio sign-in required.' }, { status: 401 })
}
