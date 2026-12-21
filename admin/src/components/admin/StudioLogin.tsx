'use client'

import { useState } from 'react'
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { storefrontUrl } from '@/lib/adminApi'

interface StudioLoginProps {
  passwordConfigured: boolean
  onSuccess: () => void
}

export function StudioLogin({ passwordConfigured, onSuccess }: StudioLoginProps) {
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!password.trim() || busy) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) {
        let msg = 'Incorrect Studio password.'
        try {
          const data = (await res.json()) as { error?: string }
          if (data?.error) msg = data.error
        } catch {}
        setError(msg)
        return
      }
      setPassword('')
      onSuccess()
    } catch {
      setError('Could not reach the server. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm space-y-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-border/80 bg-card shadow-xs">
            <img
              src="/assets/lion-favicon.png"
              alt="Nashivai Safaris"
              className="size-10 object-contain"
            />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight">Nashivai Studio</h1>
            <p className="text-xs text-muted-foreground">Arusha, Tanzania · Private CMS Access</p>
          </div>
        </div>

        <Card className="border-border/80 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Lock className="size-4 text-amber-700 dark:text-amber-400" />
              Sign in to Studio
            </CardTitle>
            <CardDescription className="text-xs">
              {passwordConfigured
                ? 'Enter the team Studio password to manage safari packages, map destinations, and guest enquiries.'
                : 'Studio access is locked until ADMIN_PASSWORD is set in Vercel Project Settings → Environment Variables.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="studio-password" className="text-xs font-medium text-foreground">
                  Studio password
                </label>
                <div className="relative">
                  <Input
                    id="studio-password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    autoFocus
                    disabled={!passwordConfigured || busy}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShow((prev) => !prev)}
                    aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={!passwordConfigured || busy || !password.trim()}
                className="studio-press w-full"
              >
                {busy ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="text-center">
          <a
            href={storefrontUrl('/')}
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Back to Nashivai Safaris
          </a>
        </div>
      </div>
    </div>
  )
}
