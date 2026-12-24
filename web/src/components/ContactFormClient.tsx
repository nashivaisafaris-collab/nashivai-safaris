'use client'

import { useState } from 'react'
import { ArrowRight, CheckCircle } from '@phosphor-icons/react'
import { useToast } from './ToastProvider'

export function ContactFormClient() {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [reply, setReply] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [refCode, setRefCode] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (name.trim().length < 2) {
      setError('Please enter your name.')
      return
    }
    if (reply.trim().length < 3) {
      setError('Please enter an email address or WhatsApp number.')
      return
    }
    if (message.trim().length < 5) {
      setError('Please share a short note so our team can assist.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'contact',
          name: name.trim(),
          reply: reply.trim(),
          message: message.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error || 'Could not send your message right now.')
        return
      }
      setRefCode(data.refCode)
      setName('')
      setReply('')
      setMessage('')
      toast({
        title: `Message received (${data.refCode})`,
        description: 'Our Nashivai team will respond shortly.',
        tone: 'success',
      })
    } catch {
      setError('Connection interrupted. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (refCode) {
    return (
      <div className="rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-7 sm:p-9">
        <div className="flex items-start gap-3.5">
          <CheckCircle size={24} weight="fill" className="mt-1 shrink-0 text-[#B87352]" />
          <div>
            <h2 className="font-editorial text-[30px] font-light text-[#262421]">
              Thank you, your note is with us
            </h2>
            <p className="mt-1.5 text-[14.5px] font-light text-[#5E5850]">
              Reference <span className="tabular-nums font-medium text-[#8C4E31]">{refCode}</span> has been logged with our Nashivai specialists.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRefCode(null)}
          className="tactile mt-6 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 text-[13px] text-[#262421] hover:border-[#B87352]"
        >
          Send another message
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-7"
    >
      <div>
        <h2 className="font-editorial text-[28px] font-light leading-tight text-[#262421]">
          Write to Nashivai
        </h2>
        <p className="mt-1 text-[13.5px] font-light text-[#5E5850]">
          Ask about permit availability, private vehicles, family travel, or press enquiries.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1 block text-[12.5px] font-medium text-[#262421]"
          >
            Your name
          </label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/50 px-3.5 text-[13.5px] font-light text-[#262421] placeholder-[#867E74]/70 outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>

        <div>
          <label
            htmlFor="contact-reply"
            className="mb-1 block text-[12.5px] font-medium text-[#262421]"
          >
            Email or WhatsApp
          </label>
          <input
            id="contact-reply"
            type="text"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="you@domain.com or +255..."
            className="h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/50 px-3.5 text-[13.5px] font-light text-[#262421] placeholder-[#867E74]/70 outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-msg"
          className="mb-1 block text-[12.5px] font-medium text-[#262421]"
        >
          Your message
        </label>
        <textarea
          id="contact-msg"
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can our team help?"
          className="w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/50 p-3 text-[13.5px] font-light leading-relaxed text-[#262421] placeholder-[#867E74]/70 outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
        />
      </div>

      {error && <p className="text-[13px] text-[#B84A39]">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41] disabled:opacity-60"
      >
        {submitting ? 'Sending…' : 'Send message'}
        <ArrowRight size={14} />
      </button>
    </form>
  )
}
