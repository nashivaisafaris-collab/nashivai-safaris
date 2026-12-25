'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, ArrowUpRight, Check, X } from '@phosphor-icons/react'
import { AfricaIcon } from './AfricaIcon'

interface GuideNavSheetProps {
  open: boolean
  onClose: () => void
}

interface GuideSheetItem {
  href: string
  label: string
  summary: string
  img: string
  exact?: boolean
}

const GUIDE_COLUMNS: { title: string; items: GuideSheetItem[] }[] = [
  {
    title: 'Planning your safari',
    items: [
      {
        href: '/guide',
        label: 'Plan your visit',
        summary: 'Overview of seasons, routes, and preparation',
        img: '/assets/travel/guide.webp',
        exact: true,
      },
      {
        href: '/guide/seasons',
        label: 'When to go',
        summary: 'Month-by-month migration, rains, and dry windows',
        img: '/assets/travel/seasons-small.webp',
      },
      {
        href: '/guide/flights',
        label: 'Getting here',
        summary: 'Kilimanjaro (JRO), Dar es Salaam, and bush hops',
        img: '/assets/travel/flights-small.webp',
      },
      {
        href: '/guide/entry',
        label: 'Entry & visas',
        summary: 'eVisa steps, passport rules, and Zanzibar entry',
        img: '/assets/travel/entry-small.webp',
      },
    ],
  },
  {
    title: 'Packing & equipment',
    items: [
      {
        href: '/guide/packing',
        label: 'Packing list',
        summary: 'Interactive checklist saved in your browser tab',
        img: '/assets/travel/packing-small.webp',
      },
      {
        href: '/guide/equipment',
        label: 'Equipment & rentals',
        summary: 'Binoculars, 4x4 beanbags, and mountain kit hire',
        img: '/assets/travel/equipment-small.webp',
      },
      {
        href: '/guide/essentials',
        label: 'Travel essentials',
        summary: 'Currency, tipping, power plugs, and connectivity',
        img: '/assets/travel/essentials-small.webp',
      },
      {
        href: '/guide/preparation',
        label: 'Preparation & health',
        summary: 'Insurance, vaccinations, and road safety basics',
        img: '/assets/travel/preparation-small.webp',
      },
    ],
  },
  {
    title: 'Stories & advice',
    items: [
      {
        href: '/journal',
        label: 'Travel journal',
        summary: 'Full field essays from Serengeti, Kilimanjaro & coast',
        img: '/assets/travel/journal-small.webp',
      },
      {
        href: '/guide/faq',
        label: 'FAQs',
        summary: 'Answers on safety, families, dietary needs & vehicles',
        img: '/assets/travel/faq-small.webp',
      },
      {
        href: '/guide/booking',
        label: 'Booking & cancellation',
        summary: 'Deposits, balance schedules, and flexible changes',
        img: '/assets/115.webp',
      },
    ],
  },
]

function isActivePath(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function GuideNavSheet({ open, onClose }: GuideNavSheetProps) {
  const pathname = usePathname()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <div
      role="dialog"
      aria-modal={open}
      aria-hidden={!open}
      aria-label="Travel guide menu"
      className={`fixed inset-x-0 top-[64px] bottom-0 z-[55] lg:top-[76px] ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      <div
        data-open={open}
        onClick={onClose}
        className="sanctuary-backdrop fixed inset-x-0 top-[64px] bottom-0 bg-[#1D1C19]/42 backdrop-blur-[2px] lg:top-[76px]"
      />

      <div
        data-open={open}
        className="sanctuary-sheet-top relative z-10 w-full border-b border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#262421] shadow-[0_24px_64px_rgba(29,28,25,0.16)]"
      >
        <div className="mx-auto max-w-[1360px] px-5 pt-6 pb-7 sm:px-8 lg:px-10">
          {/* Top bar inside drop-sheet */}
          <div className="flex items-center justify-between gap-4 border-b border-[rgba(43,41,38,0.12)] pb-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-editorial text-[26px] font-light leading-none text-[#262421]">
                Travel Guide
              </span>
              <span className="text-[13px] font-light text-[#867E74]">
                Seasons, visas, packing, equipment, field essays, and FAQs
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/guide"
                tabIndex={open ? 0 : -1}
                onClick={onClose}
                className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 py-1.5 text-[12.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#8C4E31]"
              >
                <span>All guide pages</span>
                <ArrowRight size={13} />
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close travel guide menu"
                tabIndex={open ? 0 : -1}
                className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
              >
                <X size={19} weight="light" />
              </button>
            </div>
          </div>

          {/* Three Organized Editorial Columns */}
          <div className="mt-6 grid gap-8 lg:grid-cols-3">
            {GUIDE_COLUMNS.map((col) => (
              <div key={col.title} className="min-w-0">
                <div className="mb-3 text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#867E74]">
                  {col.title}
                </div>
                <div className="divide-y divide-[rgba(43,41,38,0.08)]">
                  {col.items.map((item) => {
                    const active = isActivePath(pathname, item.href, item.exact)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        tabIndex={open ? 0 : -1}
                        onClick={onClose}
                        className={`tactile group flex items-center gap-3.5 py-2.5 transition-colors ${
                          active ? 'text-[#8C4E31]' : 'text-[#262421]'
                        }`}
                      >
                        <div className="h-11 w-16 shrink-0 overflow-hidden rounded-[2px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]">
                          <img
                            src={item.img}
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`truncate font-editorial text-[19px] leading-tight transition-colors ${
                                active
                                  ? 'font-medium text-[#8C4E31]'
                                  : 'font-normal text-[#262421] group-hover:text-[#B87352]'
                              }`}
                            >
                              {item.label}
                            </span>
                            {active && (
                              <Check size={13} weight="bold" className="shrink-0 text-[#B87352]" />
                            )}
                          </div>
                          <div className="truncate text-[12px] font-light text-[#5E5850]">
                            {item.summary}
                          </div>
                        </div>
                        <ArrowUpRight
                          size={14}
                          className="shrink-0 text-[#867E74] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#B87352]"
                        />
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Quiet Action Strip */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(43,41,38,0.1)] pt-4">
            <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-light text-[#5E5850]">
              <Link
                href="/calendar"
                tabIndex={open ? 0 : -1}
                onClick={onClose}
                className="tactile text-[#262421] hover:text-[#B87352]"
              >
                12-Month Safari Calendar
              </Link>
              <span className="text-[#C8C1B6]">·</span>
              <Link
                href="/map"
                tabIndex={open ? 0 : -1}
                onClick={onClose}
                className="tactile inline-flex items-center gap-1.5 text-[#262421] hover:text-[#B87352]"
              >
                <AfricaIcon size={14} className="text-[#B87352]" />
                <span>Interactive Africa map</span>
              </Link>
              <span className="text-[#C8C1B6]">·</span>
              <Link
                href="/experiences"
                tabIndex={open ? 0 : -1}
                onClick={onClose}
                className="tactile text-[#262421] hover:text-[#B87352]"
              >
                Experiences &amp; camps
              </Link>
            </div>

            <Link
              href="/plan"
              tabIndex={open ? 0 : -1}
              onClick={onClose}
              className="tactile inline-flex items-center gap-1.5 rounded-[3px] bg-[#B87352] px-4 py-2 text-[12.5px] font-normal text-white hover:bg-[#9F5F41]"
            >
              <span>Plan your trip</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
