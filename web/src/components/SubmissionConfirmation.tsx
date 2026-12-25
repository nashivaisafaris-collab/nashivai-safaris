'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowCounterClockwise,
  ArrowRight,
  CalendarBlank,
  Check,
  CheckCircle,
  Copy,
  FilePdf,
  MapPin,
  Users,
  WhatsappLogo,
} from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { formatDateShort } from '@/lib/format'
import { printEnquiryBriefPdf } from '@/lib/printPdf'
import { SUBMISSION_TTL_DAYS } from '@/lib/submissionStorage'
import type { ContactInfo, Destination, Enquiry } from '@/lib/types'
import { useToast } from './ToastProvider'

interface SubmissionConfirmationProps {
  enquiry: Enquiry
  contact: ContactInfo
  countries?: Destination[]
  tripTitle?: string
  savedAt?: number
  variant?: 'full' | 'compact'
  onStartAnother: () => void
}

function firstNameOf(fullName: string): string {
  const clean = fullName.trim().split(/\s+/)[0] || ''
  return clean.length >= 2 && clean.length <= 24 ? clean : ''
}

export function SubmissionConfirmation({
  enquiry,
  contact,
  countries = [],
  tripTitle,
  savedAt,
  variant = 'full',
  onStartAnother,
}: SubmissionConfirmationProps) {
  const { toast } = useToast()
  const [copiedRef, setCopiedRef] = useState(false)
  const [videoFailed, setVideoFailed] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReduceMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const isPlanner = enquiry.kind === 'planner'
  const isCompact = variant === 'compact'
  const firstName = firstNameOf(enquiry.name)
  const countryById = new Map(countries.map((c) => [c.id, c]))
  const countryList = enquiry.preferences?.countries || []
  const placesList = enquiry.preferences?.places || []
  const countriesText =
    countryList.map((c) => getCountryName(c)).join(', ') || 'East & Southern Africa'

  const waLines = isPlanner
    ? [
        `Hello Nashivai Safaris, I just submitted safari brief ${enquiry.refCode}.`,
        `Name: ${enquiry.name}`,
        `Countries: ${countriesText}`,
        placesList.length ? `Reserves: ${placesList.join(', ')}` : null,
        `Timing: ${enquiry.preferences?.month || 'Flexible'} (${enquiry.preferences?.duration || 'Flexible'})`,
        `Style & Budget: ${enquiry.preferences?.style || 'Tailored'} · ${enquiry.preferences?.budget || 'Flexible'}`,
        `Travellers: ${enquiry.preferences?.adults ?? 2} adults${enquiry.preferences?.children ? `, ${enquiry.preferences.children} children` : ''} (${enquiry.preferences?.group || 'Private'})`,
        enquiry.packageCode ? `Attached Route: ${enquiry.packageCode}` : null,
        enquiry.message ? `Notes: ${enquiry.message}` : null,
      ]
        .filter(Boolean)
        .join('\n')
    : [
        `Hello Nashivai Safaris, following up on my message (${enquiry.refCode}).`,
        `Name: ${enquiry.name}`,
        `Message: ${enquiry.message}`,
      ]
        .filter(Boolean)
        .join('\n')

  const waHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(waLines)}`

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(enquiry.refCode)
      setCopiedRef(true)
      toast({ title: `Reference ${enquiry.refCode} copied`, tone: 'success' })
      window.setTimeout(() => setCopiedRef(false), 1800)
    } catch {
      toast({ title: 'Could not copy reference', tone: 'error' })
    }
  }

  const handlePrintPdf = () => {
    printEnquiryBriefPdf({
      enquiry,
      contact,
      tripTitle,
      includeAdminNotes: false,
    })
  }

  const submittedLabel = formatDateShort(
    savedAt ? new Date(savedAt).toISOString() : enquiry.submittedAt,
  )

  return (
    <div
      className={
        isCompact
          ? 'w-full'
          : 'mx-auto max-w-[1120px] px-5 py-4 sm:px-8 lg:py-5'
      }
    >
      <div className="overflow-hidden rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] shadow-[0_18px_48px_-24px_rgba(29,28,25,0.22)]">
        {/* Top Editorial "Asante!" Banner paired with the signature Elephant Film */}
        <div
          className={`grid bg-[#1D1C19] text-[#F4F1EC] ${
            isCompact ? 'sm:grid-cols-12' : 'lg:grid-cols-12'
          }`}
        >
          {/* Left Greeting & Reference */}
          <div
            className={`flex flex-col justify-between ${
              isCompact
                ? 'p-4 sm:col-span-7 sm:px-5 sm:py-4'
                : 'p-5 sm:p-6 lg:col-span-7 lg:px-7 lg:py-5'
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#E3A98A]/40 bg-[#B87352]/22 px-2 py-0.5 text-[11px] font-medium tracking-[0.04em] text-[#F4E3D7] sm:px-2.5 sm:text-[11.5px]">
                  <CheckCircle size={13} weight="fill" className="text-[#E3A98A]" />
                  <span>{isPlanner ? 'Safari brief received' : 'Message received'}</span>
                </span>
                <button
                  type="button"
                  onClick={copyReference}
                  title="Copy reference code"
                  className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-white/18 bg-white/[0.06] px-2 py-0.5 font-mono text-[11.5px] font-medium text-white hover:border-[#E3A98A]/60 hover:bg-white/[0.11] sm:px-2.5 sm:text-[12px]"
                >
                  <span>{enquiry.refCode}</span>
                  {copiedRef ? (
                    <Check size={12} weight="bold" className="text-[#9FD38A]" />
                  ) : (
                    <Copy size={12} className="text-[#C8C1B6]" />
                  )}
                </button>
              </div>

              <h1
                className={`font-editorial font-light leading-[1.04] tracking-[-0.01em] text-[#FCFBF8] ${
                  isCompact
                    ? 'mt-2 text-[28px] sm:text-[32px]'
                    : 'mt-2.5 text-[34px] sm:text-[40px] lg:text-[42px]'
                }`}
              >
                Asante{firstName ? `, ${firstName}` : ''}!
              </h1>

              <p
                className={`max-w-[48ch] font-light text-[#D7D0C6] ${
                  isCompact
                    ? 'mt-1 text-[12.5px] leading-[1.52]'
                    : 'mt-1.5 text-[13.5px] leading-[1.58]'
                }`}
              >
                {isPlanner
                  ? 'Thank you for planning with Nashivai. Our Arusha specialists are reviewing your route and will reply to '
                  : 'Thank you for getting in touch with Nashivai. Our Arusha team received your message and will reply to '}
                <span className="font-normal text-white">{enquiry.reply}</span> within 24 hours.
              </p>
            </div>

            <div
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/12 font-light text-[#ABA397] ${
                isCompact ? 'mt-3 pt-2 text-[11px]' : 'mt-3.5 pt-2.5 text-[11.5px]'
              }`}
            >
              <span>{`Submitted ${submittedLabel}`}</span>
              <span aria-hidden="true" className="opacity-40">·</span>
              <span>{`Remembered for ${SUBMISSION_TTL_DAYS} days`}</span>
            </div>
          </div>

          {/* Right Signature Elephant Video (referencing previous prod Asante experience) */}
          <div
            className={`relative overflow-hidden bg-[#151412] ${
              isCompact
                ? 'h-[155px] border-t border-white/10 sm:col-span-5 sm:h-auto sm:min-h-[178px] sm:border-t-0 sm:border-l'
                : 'min-h-[190px] border-t border-white/10 lg:col-span-5 lg:h-[218px] lg:border-t-0 lg:border-l'
            }`}
          >
            {!videoFailed && !reduceMotion ? (
              <video
                src="/media/elephants-wide.mp4"
                poster="/media/posters/elephants-wide.webp"
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                onError={() => setVideoFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src="/media/posters/elephants-wide.webp"
                alt="African elephant walking peacefully across the plains"
                className="h-full w-full object-cover"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D1C19]/65 via-transparent to-[#1D1C19]/15"
            />
            <span className="pointer-events-none absolute right-3 bottom-2.5 rounded-[2px] border border-white/18 bg-[#1D1C19]/70 px-2.5 py-0.5 text-[11px] font-light tracking-[0.03em] text-[#F4F1EC] backdrop-blur-xs">
              Karibu Tanzania
            </span>
          </div>
        </div>

        {/* Receipt Body: Structured Brief / Message Summary */}
        <div className={isCompact ? 'p-4 sm:p-5' : 'p-4 sm:p-5 lg:px-7 lg:py-5'}>
          {isPlanner ? (
            <div className="space-y-3.5 lg:space-y-4">
              <dl className="grid gap-3 text-[13.5px] sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/55 px-3.5 py-2.5">
                  <dt className="text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                    Traveller
                  </dt>
                  <dd className="mt-0.5 font-normal text-[#262421]">{enquiry.name}</dd>
                  <dd className="mt-0.5 truncate text-[12px] font-light text-[#5E5850]">
                    {enquiry.reply}
                  </dd>
                </div>

                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/55 px-3.5 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                    <CalendarBlank size={12} className="text-[#B87352]" />
                    <span>Timing &amp; length</span>
                  </dt>
                  <dd className="mt-0.5 tabular-nums font-normal text-[#262421]">
                    {`${enquiry.preferences?.month || 'Flexible'} · ${enquiry.preferences?.duration || 'Flexible'}`}
                  </dd>
                  <dd className="mt-0.5 flex items-center gap-1 tabular-nums text-[12px] font-light text-[#5E5850]">
                    <Users size={12} className="text-[#867E74]" />
                    <span>
                      {`${enquiry.preferences?.group || 'Private'} · ${enquiry.preferences?.adults ?? 2} adults${
                        enquiry.preferences?.children
                          ? `, ${enquiry.preferences.children} children`
                          : ''
                      }`}
                    </span>
                  </dd>
                </div>

                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/55 px-3.5 py-2.5 sm:col-span-2 lg:col-span-1">
                  <dt className="text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                    Style &amp; budget
                  </dt>
                  <dd className="mt-0.5 font-normal text-[#262421]">
                    {enquiry.preferences?.style || 'Tailored'}
                  </dd>
                  <dd className="mt-0.5 tabular-nums text-[12px] font-light text-[#5E5850]">
                    {enquiry.preferences?.budget || 'Flexible, advise me'}
                  </dd>
                </div>
              </dl>

              {/* Countries & Reserves */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-[11px] font-medium tracking-[0.05em] uppercase text-[#867E74]">
                    Countries
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {countryList.length > 0 ? (
                      countryList.map((cid) => {
                        const f = getCountryFlagSrc(cid, countryById.get(cid)?.flag)
                        return (
                          <span
                            key={cid}
                            className="inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] px-2.5 py-0.5 text-[12px] font-normal text-[#262421]"
                          >
                            {f ? (
                              <img
                                src={f}
                                alt=""
                                aria-hidden="true"
                                className="h-3 w-4 rounded-[1px] border border-black/10 object-cover"
                              />
                            ) : null}
                            <span>{getCountryName(cid)}</span>
                          </span>
                        )
                      })
                    ) : (
                      <span className="text-[13px] font-light text-[#5E5850]">
                        Open to specialist recommendations
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium tracking-[0.05em] uppercase text-[#867E74]">
                    Parks &amp; reserves
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {placesList.length > 0 ? (
                      placesList.map((place) => (
                        <span
                          key={place}
                          className="inline-flex items-center gap-1 rounded-[3px] border border-[#B87352]/28 bg-[#B87352]/10 px-2.5 py-0.5 text-[12px] font-normal text-[#8C4E31]"
                        >
                          <MapPin size={11} className="shrink-0 text-[#B87352]" />
                          <span>{place}</span>
                        </span>
                      ))
                    ) : (
                      <span className="text-[13px] font-light text-[#5E5850]">
                        Specialist curated parks
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {enquiry.packageCode && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-[#B87352]/25 bg-[#B87352]/[0.06] px-3.5 py-2 text-[13px]">
                  <div>
                    <span className="text-[11px] font-medium tracking-[0.04em] uppercase text-[#8C4E31]">
                      Attached route:{' '}
                    </span>
                    <span className="font-mono font-medium text-[#262421]">
                      {enquiry.packageCode}
                    </span>
                    {tripTitle ? <span className="text-[#5E5850]"> · {tripTitle}</span> : null}
                  </div>
                  <Link
                    href={`/safaris/${enquiry.packageCode}`}
                    className="tactile inline-flex items-center gap-1 text-[12px] font-medium text-[#B87352] hover:text-[#9F5F41]"
                  >
                    <span>View route</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              )}

              {enquiry.message && (
                <div>
                  <div className="text-[11px] font-medium tracking-[0.05em] uppercase text-[#867E74]">
                    Your notes
                  </div>
                  <p className="mt-1 whitespace-pre-line rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/65 px-3 py-2 text-[13px] font-light leading-snug text-[#262421]">
                    {enquiry.message}
                  </p>
                </div>
              )}

              {/* Quiet 3-step reassurance row */}
              <div className="grid gap-3 border-t border-[rgba(43,41,38,0.1)] pt-3.5 sm:grid-cols-3">
                <div className="text-[12px]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[#B87352]">01</span>
                    <span className="font-medium text-[#262421]">Arusha specialist review</span>
                  </div>
                  <p className="mt-0.5 font-light leading-snug text-[#5E5850]">
                    Real drive times, camp availability, and wildlife movement checks.
                  </p>
                </div>
                <div className="text-[12px]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[#B87352]">02</span>
                    <span className="font-medium text-[#262421]">Personal reply within 24h</span>
                  </div>
                  <p className="mt-0.5 font-light leading-snug text-[#5E5850]">
                    Route suggestions and clear USD rates sent directly to you.
                  </p>
                </div>
                <div className="text-[12px]">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-[11px] font-semibold text-[#B87352]">03</span>
                    <span className="font-medium text-[#262421]">Refine at your pace</span>
                  </div>
                  <p className="mt-0.5 font-light leading-snug text-[#5E5850]">
                    Adjust nights, camps, or flights freely until it feels right.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/55 px-3 py-2">
                  <div className="text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                    From
                  </div>
                  <div className="mt-0.5 truncate text-[13.5px] font-normal text-[#262421]">
                    {enquiry.name}
                  </div>
                </div>
                <div className="rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/55 px-3 py-2">
                  <div className="text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                    Reply channel
                  </div>
                  <div className="mt-0.5 truncate text-[13.5px] font-normal text-[#262421]">
                    {enquiry.reply}
                  </div>
                </div>
              </div>
              {enquiry.message && (
                <div>
                  <div className="text-[10.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                    Your message
                  </div>
                  <p className="mt-1 max-h-[84px] overflow-y-auto whitespace-pre-line rounded-[4px] border border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/65 px-3 py-2 text-[13px] font-light leading-snug text-[#262421]">
                    {enquiry.message}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action Bar: Primary CTAs + Unmistakable "Start another brief" Button */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[rgba(43,41,38,0.12)] pt-4 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 py-2 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
              >
                <WhatsappLogo size={15} />
                <span>Share on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={handlePrintPdf}
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3.5 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                <FilePdf size={15} className="text-[#B87352]" />
                <span>Save / Print PDF</span>
              </button>
              {!isCompact && (
                <Link
                  href="/safaris"
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3.5 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
                >
                  <span>Explore safaris</span>
                  <ArrowRight size={13} />
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={onStartAnother}
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.3)] bg-[#EAE4DA]/80 px-4 py-2 text-[13px] font-medium text-[#262421] hover:border-[#262421] hover:bg-[#262421] hover:text-[#FCFBF8]"
            >
              <ArrowCounterClockwise size={14} weight="bold" />
              <span>{isPlanner ? 'Start another brief' : 'Send another message'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
