'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle } from '@phosphor-icons/react'
import { useToast } from './ToastProvider'

export function FooterNewsletterForm() {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [subscribed, setSubscribed] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedEmail = email.trim()
    const trimmedName = name.trim() || 'Reader'
    if (!/^\S+@[^@\s]+\.[^@\s]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, name: trimmedName }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Could not subscribe right now.')
        return
      }
      setSubscribed(true)
      setName('')
      setEmail('')
      toast({
        title: 'Safari notes subscribed',
        description: `Seasonal wildlife updates will go to ${trimmedEmail}.`,
        tone: 'success',
      })
    } catch {
      setError('Connection interrupted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (subscribed) {
    return (
      <div className="mt-4 flex items-start gap-2.5 rounded-[4px] border border-white/15 bg-white/5 p-3.5 text-[13.5px] text-[#DFD8CE]">
        <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[#B87352]" />
        <span>Thank you. You will receive seasonal wildlife updates from Nashivai.</span>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-3.5 space-y-2.5">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Your name"
        aria-label="Your name"
        autoComplete="given-name"
        maxLength={120}
        className="h-10 w-full rounded-[4px] border border-white/15 bg-white/8 px-3.5 text-[13.5px] font-light text-[#F4F1EC] placeholder-[#968E83] outline-none focus:border-[#B87352] focus:bg-white/12"
      />
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (error) setError('')
          }}
          placeholder="Your email"
          aria-label="Your email"
          required
          maxLength={254}
          className="h-10 min-w-0 flex-1 rounded-[4px] border border-white/15 bg-white/8 px-3.5 text-[13.5px] font-light text-[#F4F1EC] placeholder-[#968E83] outline-none focus:border-[#B87352] focus:bg-white/12"
        />
        <button
          type="submit"
          disabled={submitting}
          className="tactile shrink-0 whitespace-nowrap rounded-[4px] bg-[#B87352] px-4 py-2 text-[13px] font-normal text-white hover:bg-[#9F5F41] disabled:opacity-50"
        >
          {submitting ? 'Joining...' : 'Sign up'}
        </button>
      </div>
      <p className="text-[12px] font-light text-[#968E83]">
        Seasonal wildlife updates from our team.{' '}
        <Link href="/contact" className="underline underline-offset-2 hover:text-[#F4F1EC]">
          Privacy notice
        </Link>
      </p>
      {error && <p className="text-[12px] text-[#E88B7B]">{error}</p>}
    </form>
  )
}
