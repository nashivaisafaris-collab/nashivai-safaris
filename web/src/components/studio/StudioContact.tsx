'use client'

import { useEffect, useState } from 'react'
import { FloppyDisk } from '@phosphor-icons/react'
import type { ContactInfo } from '@/lib/types'
import { useToast } from '../ToastProvider'

interface StudioContactProps {
  contact: ContactInfo
  onUpdated: (contact: ContactInfo) => void
}

const INPUT_CLASS =
  'h-10 w-full rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/55 px-3 text-[13.5px] text-[#262421] placeholder-[#867E74] outline-none transition-colors duration-150 focus:border-[#B87352] focus:bg-[#FCFBF8]'

export function StudioContact({ contact, onUpdated }: StudioContactProps) {
  const { toast } = useToast()
  const [form, setForm] = useState<ContactInfo>(contact)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setForm(contact)
  }, [contact])

  const handleChange = (key: keyof ContactInfo, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/studio/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as ContactInfo
      onUpdated(updated)
      toast({
        title: 'Contact details updated',
        description: 'Live across the Contact page, menu, and footer.',
        tone: 'success',
      })
    } catch {
      toast({ title: 'Could not save contact details', tone: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="max-w-[820px] space-y-6 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 sm:p-7"
    >
      <div className="border-b border-[rgba(43,41,38,0.1)] pb-4">
        <h2 className="font-editorial text-[26px] font-light text-[#262421]">
          Live Contact &amp; Office Settings
        </h2>
        <p className="mt-1 text-[13.5px] font-light text-[#5E5850]">
          Updates reflect immediately across the Contact page, WhatsApp links, slide-over menu, and footer.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            Primary Email
          </label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => handleChange('email', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            WhatsApp Number (digits only)
          </label>
          <input
            type="text"
            value={form.whatsapp}
            onChange={(e) => handleChange('whatsapp', e.target.value)}
            className={`${INPUT_CLASS} tabular-nums`}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            Arusha Primary Phone
          </label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
            className={`${INPUT_CLASS} tabular-nums`}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            Arusha Office Line
          </label>
          <input
            type="text"
            value={form.officePhone}
            onChange={(e) => handleChange('officePhone', e.target.value)}
            className={`${INPUT_CLASS} tabular-nums`}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            Arusha Headquarters Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => handleChange('address', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            US Office Location
          </label>
          <input
            type="text"
            value={form.usOffice}
            onChange={(e) => handleChange('usOffice', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            US Office Phone
          </label>
          <input
            type="text"
            value={form.usPhone}
            onChange={(e) => handleChange('usPhone', e.target.value)}
            className={`${INPUT_CLASS} tabular-nums`}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            Instagram URL
          </label>
          <input
            type="url"
            value={form.instagram}
            onChange={(e) => handleChange('instagram', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            LinkedIn URL
          </label>
          <input
            type="url"
            value={form.linkedin}
            onChange={(e) => handleChange('linkedin', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-[12.5px] font-medium text-[#262421]">
            TripAdvisor URL
          </label>
          <input
            type="url"
            value={form.tripadvisor}
            onChange={(e) => handleChange('tripadvisor', e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] pt-5">
        <span className="text-[12px] font-light text-[#867E74]">
          Saved directly to the live store.
        </span>
        <button
          type="submit"
          disabled={saving}
          className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] text-white hover:bg-[#9F5F41] disabled:opacity-60"
        >
          <FloppyDisk size={15} />
          {saving ? 'Saving...' : 'Save contact settings'}
        </button>
      </div>
    </form>
  )
}
