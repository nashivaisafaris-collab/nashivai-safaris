'use client'

import { useState } from 'react'
import { ArrowRight, LockSimple } from '@phosphor-icons/react'
import type { StudioPayload } from '@/lib/types'
import { StudioCockpit } from './StudioCockpit'

interface StudioAuthGateProps {
  authRequired: boolean
  passwordConfigured: boolean
  initialAuthenticated: boolean
  initialData: StudioPayload | null
  storefrontHref: string
}

export function StudioAuthGate({
  authRequired,
  passwordConfigured,
  initialAuthenticated,
  initialData,
  storefrontHref,
}: StudioAuthGateProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated)
  const [data, setData] = useState<StudioPayload | null>(initialData)
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!password.trim()) {
      setError('Enter your Admin password.')
      return
    }
    setSubmitting(true)
    try {
      const loginRes = await fetch('/api/studio/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const loginJson = await loginRes.json()
      if (!loginRes.ok) {
        setError(loginJson?.error || 'Could not sign in.')
        return
      }
      const dataRes = await fetch('/api/studio/data', { cache: 'no-store' })
      if (!dataRes.ok) {
        setError('Signed in, but could not load Admin data.')
        return
      }
      const payload = (await dataRes.json()) as StudioPayload
      setData(payload)
      setAuthenticated(true)
      setPassword('')
    } catch {
      setError('Network error while signing in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/studio/auth', { method: 'DELETE' })
    } finally {
      setAuthenticated(false)
      setData(null)
    }
  }

  if (authenticated && data) {
    return (
      <StudioCockpit
        initialData={data}
        authRequired={authRequired}
        onSignOut={authRequired ? handleLogout : undefined}
        storefrontHref={storefrontHref}
      />
    )
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F4F1EC] px-5 py-12 text-[#262421]">
      <div className="w-full max-w-[420px] rounded-[6px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-7 shadow-[0_18px_48px_rgba(29,28,25,0.08)] sm:p-8">
        <div className="flex items-center gap-3">
          <img
            src="/assets/lion-favicon.png"
            alt="Nashivai Safaris"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div>
            <div className="text-[18px] font-semibold tracking-[-0.015em] leading-none text-[#1F1D1A]">
              Nashivai Admin
            </div>
            <div className="mt-1 text-[12.5px] font-normal text-[#635B52]">
              Operations &amp; CMS · Arusha, Tanzania
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-[rgba(43,41,38,0.12)] pt-5">
          <h1 className="flex items-center gap-2 text-[20px] font-semibold tracking-[-0.015em] text-[#1F1D1A]">
            <LockSimple size={20} weight="regular" className="text-[#9A5536]" />
            <span>Sign in to Admin</span>
          </h1>
          <p className="mt-1.5 text-[13.5px] font-normal leading-relaxed text-[#46403A]">
            {passwordConfigured
              ? 'Enter the Nashivai admin password to manage homepage videos, safaris, destinations, and enquiries.'
              : 'Set the ADMIN_PASSWORD environment variable in Vercel to enable Admin sign-in.'}
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-[12.5px] font-medium text-[#262421]"
            >
              Admin password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              disabled={!passwordConfigured || submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="h-11 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3.5 text-[14px] text-[#262421] placeholder-[#867E74]/70 outline-none focus:border-[#B87352] focus:bg-[#FCFBF8] disabled:opacity-50"
            />
          </div>

          {error && <p className="text-[13px] text-[#B84A39]">{error}</p>}

          <button
            type="submit"
            disabled={!passwordConfigured || submitting}
            className="tactile inline-flex h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-[#B87352] px-5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41] disabled:opacity-55"
          >
            <span>{submitting ? 'Signing in…' : 'Open Admin'}</span>
            <ArrowRight size={14} />
          </button>
        </form>

        <div className="mt-6 border-t border-[rgba(43,41,38,0.1)] pt-4 text-center">
          <a
            href={storefrontHref}
            className="text-[12.5px] font-light text-[#5E5850] hover:text-[#B87352]"
          >
            Return to public website
          </a>
        </div>
      </div>
    </div>
  )
}
