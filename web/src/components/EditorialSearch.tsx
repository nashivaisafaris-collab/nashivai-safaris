'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, MagnifyingGlass, X } from '@phosphor-icons/react'
import { getCountryName } from '@/lib/africanCountries'
import { assetPath, formatDaysLabel, formatUsd } from '@/lib/format'
import type { PicRef } from '@/lib/types'
import { useWorkspace } from './WorkspaceContext'

interface SearchItem {
  id: string
  group: 'Safaris' | 'Stays & Hotels' | 'Parks & Reserves' | 'Countries' | 'Travel Guide' | 'Journal'
  title: string
  subtitle: string
  meta?: string
  pic?: PicRef
  imgSrc?: string
  href: string
}

const GUIDE_SEARCH_ITEMS: SearchItem[] = [
  {
    id: 'about-nashivai',
    group: 'Travel Guide',
    title: 'About Nashivai Safaris',
    subtitle: 'Our Arusha story since 2019, team, driver-guides & responsible travel',
    imgSrc: '/assets/231.webp',
    href: '/about',
  },
  {
    id: 'guide-index',
    group: 'Travel Guide',
    title: 'Plan your visit',
    subtitle: 'Travel guide index · seasons, flights, visas, packing, FAQs',
    imgSrc: '/assets/travel/guide.webp',
    href: '/guide',
  },
  {
    id: 'guide-calendar',
    group: 'Travel Guide',
    title: 'Safari Calendar (12 months)',
    subtitle: 'Peak wildlife seasons, Great Migration, rains & best months by country',
    imgSrc: '/assets/travel/seasons-small.webp',
    href: '/calendar',
  },
  {
    id: 'guide-seasons',
    group: 'Travel Guide',
    title: 'When to go',
    subtitle: '12-month safari seasons, Great Migration & weather',
    imgSrc: '/assets/travel/seasons-small.webp',
    href: '/guide/seasons',
  },
  {
    id: 'guide-flights',
    group: 'Travel Guide',
    title: 'Getting here',
    subtitle: 'Kilimanjaro (JRO), Dar es Salaam, Nairobi & bush flights',
    imgSrc: '/assets/travel/flights-small.webp',
    href: '/guide/flights',
  },
  {
    id: 'guide-entry',
    group: 'Travel Guide',
    title: 'Entry & visas',
    subtitle: 'Tanzania eVisa, passport validity, yellow fever & customs',
    imgSrc: '/assets/travel/entry-small.webp',
    href: '/guide/entry',
  },
  {
    id: 'guide-packing',
    group: 'Travel Guide',
    title: 'Packing list',
    subtitle: 'Interactive safari checklist, luggage weight & clothing',
    imgSrc: '/assets/travel/packing-small.webp',
    href: '/guide/packing',
  },
  {
    id: 'guide-equipment',
    group: 'Travel Guide',
    title: 'Equipment & rentals',
    subtitle: 'Binoculars, 4x4 beanbags, camera mounts & mountain kit',
    imgSrc: '/assets/travel/equipment-small.webp',
    href: '/guide/equipment',
  },
  {
    id: 'guide-essentials',
    group: 'Travel Guide',
    title: 'Safari essentials',
    subtitle: 'Currency, tipping, power plugs, water & connectivity',
    imgSrc: '/assets/travel/essentials-small.webp',
    href: '/guide/essentials',
  },
  {
    id: 'guide-preparation',
    group: 'Travel Guide',
    title: 'Preparation & health',
    subtitle: 'Travel insurance, medical evacuation, vaccinations & safety',
    imgSrc: '/assets/travel/preparation-small.webp',
    href: '/guide/preparation',
  },
  {
    id: 'guide-booking',
    group: 'Travel Guide',
    title: 'Booking & cancellation',
    subtitle: 'Deposits, balance schedules, changes & cancellation terms',
    imgSrc: '/assets/115.webp',
    href: '/guide/booking',
  },
  {
    id: 'guide-faq',
    group: 'Travel Guide',
    title: 'Frequently asked questions',
    subtitle: 'Before you book · safety, families, dietary & private vehicles',
    imgSrc: '/assets/travel/faq-small.webp',
    href: '/guide/faq',
  },
]

export function EditorialSearch() {
  const router = useRouter()
  const { catalogue, searchOpen, setSearchOpen } = useWorkspace()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (searchOpen) {
      setQuery('')
      const t = window.setTimeout(() => inputRef.current?.focus(), 60)
      return () => window.clearTimeout(t)
    }
  }, [searchOpen])

  const allItems = useMemo<SearchItem[]>(() => {
    const trips: SearchItem[] = catalogue.trips.map((t) => ({
      id: `trip-${t.id}`,
      group: 'Safaris',
      title: t.title,
      subtitle: `${getCountryName(t.country)} · ${formatDaysLabel(t.days)}`,
      meta: t.fromPrice ? `From ${formatUsd(t.fromPrice)}` : 'Tailored',
      pic: t.pic,
      href: `/safaris/${t.id}`,
    }))

    const countries: SearchItem[] = catalogue.countries.map((c) => ({
      id: `country-${c.id}`,
      group: 'Countries',
      title: c.name,
      subtitle: c.region,
      pic: c.pic,
      href: `/destinations/${c.id}`,
    }))

    const parks: SearchItem[] = catalogue.parks.map((p) => ({
      id: `park-${p.id}`,
      group: 'Parks & Reserves',
      title: p.name,
      subtitle: `${getCountryName(p.country)} · ${p.region}`,
      pic: p.pic,
      href: `/destinations/${p.id}`,
    }))

    const stays: SearchItem[] = (catalogue.stays || []).map((s) => ({
      id: `stay-${s.id}`,
      group: 'Stays & Hotels',
      title: s.name,
      subtitle: s.region || 'Safari stay',
      pic: s.pic,
      href: `/experiences?tab=stays#${s.id}`,
    }))

    const articles: SearchItem[] = catalogue.articles.map((a) => ({
      id: `article-${a.id}`,
      group: 'Journal',
      title: a.title,
      subtitle: `${a.category} · ${a.readMinutes} min read`,
      pic: a.pic,
      href: `/journal/${a.id}`,
    }))

    return [...trips, ...stays, ...countries, ...parks, ...GUIDE_SEARCH_ITEMS, ...articles]
  }, [catalogue])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      return [
        ...allItems.filter((i) => i.group === 'Safaris').slice(0, 4),
        ...allItems.filter((i) => i.group === 'Stays & Hotels').slice(0, 4),
      ]
    }
    return allItems
      .filter((item) => {
        const hay = `${item.title} ${item.subtitle} ${item.meta || ''}`.toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 12)
  }, [allItems, query])

  const grouped = useMemo(() => {
    const map = new Map<SearchItem['group'], SearchItem[]>()
    results.forEach((item) => {
      const list = map.get(item.group) || []
      list.push(item)
      map.set(item.group, list)
    })
    return map
  }, [results])

  const navigateTo = (href: string) => {
    setSearchOpen(false)
    router.push(href)
  }

  return (
    <div
      role="dialog"
      aria-modal={searchOpen}
      aria-hidden={!searchOpen}
      aria-label="Search Nashivai Safaris"
      className={`fixed inset-0 z-[75] ${searchOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
    >
      <div
        data-open={searchOpen}
        onClick={() => setSearchOpen(false)}
        className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
      />

      <div
        data-open={searchOpen}
        className="sanctuary-sheet-top relative z-10 w-full border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] shadow-[0_24px_64px_rgba(29,28,25,0.14)]"
      >
        <div className="mx-auto max-w-[1160px] px-5 pt-6 pb-8 sm:px-8 lg:px-10 lg:pt-8 lg:pb-10">
          <div className="flex items-center justify-between gap-4 border-b border-[rgba(43,41,38,0.16)] pb-4">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              <MagnifyingGlass size={20} weight="light" className="shrink-0 text-[#867E74]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search safaris, lodges, reserves, countries, or stories..."
                aria-label="Search safaris, lodges, parks, countries, or stories"
                tabIndex={searchOpen ? 0 : -1}
                className="w-full bg-transparent font-editorial text-[24px] font-light text-[#262421] placeholder-[#867E74]/80 outline-none sm:text-[30px]"
              />
            </div>
            <div className="flex items-center gap-2">
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  tabIndex={searchOpen ? 0 : -1}
                  className="tactile rounded-[3px] px-2.5 py-1 text-[12.5px] text-[#5E5850] hover:text-[#262421]"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                tabIndex={searchOpen ? 0 : -1}
                className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
              >
                <X size={20} weight="light" />
              </button>
            </div>
          </div>

          <div className="mt-6 max-h-[58dvh] overflow-y-auto pr-1">
            {results.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-editorial text-[24px] font-light text-[#262421]">
                  Nothing matched “{query}”
                </p>
                <p className="mt-1.5 text-[14px] text-[#5E5850]">
                  Try Serengeti, Ngorongoro, Okavango, Bwindi, or Zanzibar.
                </p>
              </div>
            ) : (
              <div className="grid gap-8 md:grid-cols-2">
                {Array.from(grouped.entries()).map(([group, items]) => (
                  <div key={group} className="min-w-0">
                    <div className="mb-3 text-[12px] font-medium tracking-[0.04em] text-[#867E74]">
                      {query.trim() ? group : `Suggested ${group}`}
                    </div>
                    <div className="divide-y divide-[rgba(43,41,38,0.09)]">
                      {items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          tabIndex={searchOpen ? 0 : -1}
                          onClick={() => navigateTo(item.href)}
                          className="tactile group flex w-full items-center gap-3.5 py-3 text-left"
                        >
                          {(item.imgSrc || item.pic) && (
                            <img
                              src={item.imgSrc || assetPath(item.pic!)}
                              alt={item.title}
                              className="h-12 w-16 shrink-0 rounded-[2px] object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-editorial text-[19px] font-normal text-[#262421] group-hover:text-[#B87352]">
                              {item.title}
                            </div>
                            <div className="truncate text-[12.5px] text-[#5E5850]">
                              {item.subtitle}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-[12.5px] text-[#867E74]">
                            {item.meta && <span className="hidden tabular-nums sm:inline">{item.meta}</span>}
                            <ArrowRight
                              size={14}
                              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#B87352]"
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
