'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Backpack,
  Camera,
  CaretDown,
  EnvelopeSimple,
  Leaf,
  MapPin,
  Phone,
  ShieldCheck,
  WhatsappLogo,
} from '@phosphor-icons/react'
import {
  CARE_PILLARS,
  CARE_QUESTIONS,
  FIELD_GALLERY,
  TEAM_ROLES,
  TIMELINE_CHAPTERS,
} from '@/lib/aboutData'
import { getCountryFlagSrc, sortCountriesByPriority } from '@/lib/africanCountries'
import { assetPath } from '@/lib/format'
import type { ContactInfo, Destination, Review } from '@/lib/types'
import { EditorialReveal } from './EditorialReveal'
import { HomeGuestVoices } from './HomeGuestVoices'

interface AboutClientProps {
  contact: ContactInfo
  countries: Destination[]
  reviews: Review[]
  stats: {
    countriesCount: number
    parksCount: number
    tripsCount: number
    staysCount: number
  }
}

const CARE_PACK_CHECKS = [
  {
    Icon: Backpack,
    text: 'Pack a refillable water bottle. Every safari 4×4 carries filtered drinking water to eliminate single-use plastics.',
  },
  {
    Icon: ShieldCheck,
    text: 'Park entry and crater fees go directly to TANAPA, NCAA, and regional conservation authorities funding ranger patrols and habitat care.',
  },
  {
    Icon: Leaf,
    text: 'Bring biodegradable toiletries and reef-safe sunscreen if your route continues from the savanna to Zanzibar.',
  },
  {
    Icon: Camera,
    text: 'Leave drones at home. They are prohibited in East African national parks and disturb nesting birds and herds.',
  },
] as const

export function AboutClient({ contact, countries, reviews, stats }: AboutClientProps) {
  const [galleryIdx, setGalleryIdx] = useState(0)
  const [galleryInstant, setGalleryInstant] = useState(false)
  const [chapterIdx, setChapterIdx] = useState(0)
  const [pillarIdx, setPillarIdx] = useState(0)
  const [pillarSwapping, setPillarSwapping] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  // Emil clip-path sliding tab measurement for the dark Conservation pillar bar
  const tabRowRef = useRef<HTMLDivElement | null>(null)
  const tabButtonRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [clipInset, setClipInset] = useState('inset(0 66.6% 0 0 round 3px)')

  const updateTabClip = useCallback((idx: number) => {
    const container = tabRowRef.current
    const activeBtn = tabButtonRefs.current[idx]
    if (!container || !activeBtn) return
    const totalW = container.offsetWidth
    if (totalW <= 0) return
    const leftPct = (activeBtn.offsetLeft / totalW) * 100
    const rightPct = 100 - ((activeBtn.offsetLeft + activeBtn.offsetWidth) / totalW) * 100
    setClipInset(
      `inset(0 ${Math.max(0, rightPct).toFixed(2)}% 0 ${Math.max(0, leftPct).toFixed(2)}% round 3px)`,
    )
  }, [])

  useEffect(() => {
    updateTabClip(pillarIdx)
    const onResize = () => updateTabClip(pillarIdx)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [pillarIdx, updateTabClip])

  const stepGallery = useCallback((delta: number, viaKeyboard = false) => {
    setGalleryInstant(viaKeyboard)
    setGalleryIdx((prev) => (prev + delta + FIELD_GALLERY.length) % FIELD_GALLERY.length)
  }, [])

  const selectGallery = useCallback((idx: number, viaKeyboard = false) => {
    setGalleryInstant(viaKeyboard)
    setGalleryIdx(idx)
  }, [])

  const selectPillar = useCallback((idx: number) => {
    if (idx === pillarIdx) return
    setPillarSwapping(true)
    setPillarIdx(idx)
    window.setTimeout(() => setPillarSwapping(false), 180)
  }, [pillarIdx])

  const orderedCountries = sortCountriesByPriority(countries)
  const activeSlide = FIELD_GALLERY[galleryIdx]
  const activeChapter = TIMELINE_CHAPTERS[chapterIdx]
  const activePillar = CARE_PILLARS[pillarIdx]

  return (
    <div className="bg-[#F4F1EC] text-[#262421]">
      {/* 1. Asymmetric Editorial Split Hero + Interactive Field Gallery */}
      <section className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1320px] px-5 pt-7 pb-10 sm:px-8 lg:px-10 lg:pt-10 lg:pb-14">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy Column */}
            <div className="min-w-0 lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-[12px] font-medium tracking-[0.06em] uppercase text-[#B87352]">
                <span>Arusha, Tanzania</span>
                <span aria-hidden="true" className="text-[#C8C1B6]">·</span>
                <span className="tabular-nums">Since 2019</span>
              </div>

              <h1 className="mt-3 font-editorial text-[40px] font-light leading-[1.06] tracking-[-0.01em] text-[#262421] sm:text-[50px] lg:text-[54px]">
                One vehicle in Arusha.
              </h1>

              <p className="mt-4 max-w-[48ch] text-[15.5px] font-light leading-[1.72] text-[#5E5850]">
                Nashivai began in 2019 with a single Land Cruiser and small private safaris in
                northern Tanzania. Today we design tailor-made journeys across{' '}
                {stats.countriesCount} African countries, still starting by asking what you would
                wake up early to see.
              </p>

              {/* Quiet Editorial Fact Ledger (No boxed dashboard cards) */}
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-[rgba(43,41,38,0.12)] py-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                <div>
                  <dt className="text-[11px] font-light tracking-[0.04em] uppercase text-[#867E74]">
                    Founded
                  </dt>
                  <dd className="mt-0.5 font-editorial text-[24px] font-normal leading-none tabular-nums text-[#262421]">
                    2019
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-light tracking-[0.04em] uppercase text-[#867E74]">
                    Countries
                  </dt>
                  <dd className="mt-0.5 font-editorial text-[24px] font-normal leading-none tabular-nums text-[#262421]">
                    {stats.countriesCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-light tracking-[0.04em] uppercase text-[#867E74]">
                    Reserves
                  </dt>
                  <dd className="mt-0.5 font-editorial text-[24px] font-normal leading-none tabular-nums text-[#262421]">
                    {stats.parksCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-light tracking-[0.04em] uppercase text-[#867E74]">
                    Safaris
                  </dt>
                  <dd className="mt-0.5 font-editorial text-[24px] font-normal leading-none tabular-nums text-[#262421]">
                    {stats.tripsCount}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/plan"
                  className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-6 py-3 text-[13.5px] font-normal tracking-[0.02em] text-white hover:bg-[#9F5F41]"
                >
                  <span>Plan your safari</span>
                  <ArrowRight size={14} />
                </Link>
                <Link
                  href="/contact"
                  className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-5 py-3 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352] hover:bg-[#FCFBF8]"
                >
                  <span>Talk to our team</span>
                </Link>
              </div>
            </div>

            {/* Right Interactive Field Gallery (Emil blur-bridged crossfade + instant keyboard nav) */}
            <div className="min-w-0 lg:col-span-7">
              <div
                role="region"
                aria-label="On the road with Nashivai"
                aria-roledescription="carousel"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault()
                    stepGallery(1, true)
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault()
                    stepGallery(-1, true)
                  }
                }}
                className="group/gallery overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#1D1C19] outline-none focus-visible:ring-2 focus-visible:ring-[#B87352]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#1D1C19]">
                  {FIELD_GALLERY.map((slide, idx) => {
                    const active = idx === galleryIdx
                    return (
                      <img
                        key={slide.pic}
                        src={assetPath(slide.pic)}
                        alt={slide.caption}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        aria-hidden={!active}
                        style={{
                          opacity: active ? 1 : 0,
                          transform: active ? 'scale(1)' : 'scale(1.02)',
                          filter: active ? 'blur(0px)' : 'blur(2px)',
                          transition: galleryInstant
                            ? 'none'
                            : 'opacity 260ms var(--ease-out), transform 420ms var(--ease-out), filter 260ms var(--ease-out)',
                        }}
                        className={`absolute inset-0 h-full w-full object-cover ${slide.position}`}
                      />
                    )
                  })}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#1D1C19]/80 via-[#1D1C19]/25 to-transparent"
                  />
                  <div className="absolute right-4 bottom-3.5 left-4 flex items-end justify-between gap-4">
                    <div aria-live="polite" aria-atomic="true" className="min-w-0">
                      <div className="text-[11px] font-light tracking-[0.04em] text-[#E3A98A]">
                        {activeSlide.location}
                      </div>
                      <p className="mt-0.5 truncate text-[14px] font-normal text-white">
                        {activeSlide.caption}
                      </p>
                    </div>
                    <span className="shrink-0 tabular-nums text-[12px] font-light text-white/75">
                      0{galleryIdx + 1} / 0{FIELD_GALLERY.length}
                    </span>
                  </div>
                </div>

                {/* Quiet Caption & Filmstrip Controls Bar */}
                <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#23211E] px-4 py-3">
                  <div className="flex items-center gap-2" role="tablist" aria-label="Select field photo">
                    {FIELD_GALLERY.map((slide, idx) => {
                      const active = idx === galleryIdx
                      return (
                        <button
                          key={slide.pic}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Photo ${idx + 1}: ${slide.caption}`}
                          onClick={() => selectGallery(idx, false)}
                          className="tactile flex h-7 items-center px-1"
                        >
                          <span
                            className={`block h-[2.5px] rounded-full transition-[width,background-color] duration-220 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                              active ? 'w-8 bg-[#B87352]' : 'w-3.5 bg-white/25 hover:bg-white/55'
                            }`}
                          />
                        </button>
                      )
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => stepGallery(-1, false)}
                      aria-label="Previous field photo"
                      className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/15 bg-white/5 text-white/85 hover:border-[#B87352] hover:text-white"
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepGallery(1, false)}
                      aria-label="Next field photo"
                      className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/15 bg-white/5 text-white/85 hover:border-[#B87352] hover:text-white"
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Origin & Founder Story with Interactive 3-Chapter Timeline */}
      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Museum-Matted Founder Portrait Plate */}
            <div className="min-w-0 lg:col-span-4">
              <EditorialReveal>
                <figure className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-3">
                  <div className="overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.08)] bg-white">
                    <img
                      src="/assets/10.webp"
                      alt="Founder of Nashivai Safaris in Arusha, Tanzania"
                      loading="lazy"
                      className="aspect-[4/4.2] w-full object-cover object-top"
                    />
                  </div>
                  <figcaption className="mt-3 flex items-center justify-between px-1 text-[12.5px]">
                    <span className="font-normal text-[#262421]">Our Founder</span>
                    <span className="font-light text-[#867E74]">Arusha · Since 2019</span>
                  </figcaption>
                </figure>
              </EditorialReveal>
            </div>

            {/* Origin Story + Interruptible Chapter Switcher */}
            <div className="min-w-0 lg:col-span-8">
              <div className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#B87352]">
                Our story
              </div>
              <h2 className="mt-2 font-editorial text-[34px] font-light leading-[1.1] text-[#262421] sm:text-[42px]">
                It started with one vehicle.
              </h2>

              <p className="mt-4 max-w-[62ch] text-[15px] font-light leading-[1.74] text-[#5E5850]">
                Our founder launched Nashivai in 2019 with a single vehicle and small private
                safaris in northern Tanzania. Rooted in Arusha and run by people who grew up beside
                these parks, we keep every journey direct, unhurried, and grounded in first-hand
                field knowledge.
              </p>

              {/* Interactive Chapter Selector */}
              <div className="mt-6 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-5 sm:p-6">
                <div
                  role="tablist"
                  aria-label="Nashivai milestones"
                  className="flex flex-wrap gap-2 border-b border-[rgba(43,41,38,0.1)] pb-4"
                >
                  {TIMELINE_CHAPTERS.map((chap, idx) => {
                    const active = idx === chapterIdx
                    return (
                      <button
                        key={chap.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setChapterIdx(idx)}
                        className={`tactile rounded-[3px] px-3.5 py-2 text-[13px] transition-[background-color,color,border-color] duration-180 ${
                          active
                            ? 'bg-[#262421] font-normal text-[#FCFBF8]'
                            : 'border border-[rgba(43,41,38,0.14)] bg-[#F4F1EC] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.3)] hover:text-[#262421]'
                        }`}
                      >
                        {chap.label}
                      </button>
                    )
                  })}
                </div>

                <div className="pt-4">
                  <h3 className="font-editorial text-[26px] font-normal leading-snug text-[#262421]">
                    {activeChapter.heading}
                  </h3>
                  <p className="mt-2 max-w-[62ch] text-[14.5px] font-light leading-[1.72] text-[#5E5850]">
                    {activeChapter.body}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Who You'll Travel With: Real Team Roles */}
      <section className="border-t border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] py-10 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[540px]">
              <h2 className="font-editorial text-[34px] font-light leading-[1.1] text-[#262421] sm:text-[42px]">
                Who you’ll travel with
              </h2>
              <p className="mt-1.5 text-[14.5px] font-light text-[#5E5850]">
                Your specialist, driver-guide, and local hosts shape every day together.
              </p>
            </div>
            <Link
              href="/contact"
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
            >
              <span>Speak with our Arusha desk</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="mt-7 grid gap-7 md:grid-cols-3 lg:gap-8">
            {TEAM_ROLES.map((role) => (
              <EditorialReveal key={role.title}>
                <article className="editorial-card hover-hairline flex h-full flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/55">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EAE4DA]">
                    <img
                      src={assetPath(role.pic)}
                      alt={role.title}
                      loading="lazy"
                      className={`editorial-img h-full w-full object-cover ${role.position}`}
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-editorial text-[26px] font-normal leading-snug text-[#262421]">
                      {role.title}
                    </h3>
                    <p className="mt-2 text-[14px] font-light leading-[1.68] text-[#5E5850]">
                      {role.text}
                    </p>
                    <div className="mt-auto pt-4">
                      <Link
                        href={role.href}
                        className="tactile inline-flex items-center gap-1.5 text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
                      >
                        <span>{role.label}</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </article>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Travelling With Care: Acacia Dusk Contrast Chapter (Emil Clip-Path Tabs) */}
      <section className="bg-[#1D1C19] py-12 text-[#F4F1EC] lg:py-16">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-[560px]">
              <div className="text-[12px] font-medium tracking-[0.06em] uppercase text-[#E3A98A]">
                Travelling with care
              </div>
              <h2 className="mt-2 font-editorial text-[34px] font-light leading-[1.08] text-white sm:text-[44px]">
                Move at the pace of the land.
              </h2>
              <p className="mt-2.5 text-[14.5px] font-light leading-[1.7] text-[#C8C1B6]">
                Three practical habits our specialists, driver-guides, and mountain crews hold to on
                every journey.
              </p>
            </div>

            {/* Emil Kowalski Clip-Path Segmented Tab Bar (Perfect Seamless Color Transition) */}
            <div className="relative inline-flex self-start rounded-[4px] border border-white/14 bg-white/[0.04] p-1">
              <div
                ref={tabRowRef}
                role="tablist"
                aria-label="How we travel pillars"
                className="relative flex items-center"
              >
                {CARE_PILLARS.map((pillar, idx) => (
                  <button
                    key={pillar.id}
                    ref={(el) => {
                      tabButtonRefs.current[idx] = el
                    }}
                    type="button"
                    role="tab"
                    aria-selected={idx === pillarIdx}
                    onClick={() => selectPillar(idx)}
                    className="tactile relative z-10 whitespace-nowrap rounded-[3px] px-3.5 py-2 text-[13px] font-normal text-[#C8C1B6] hover:text-white sm:px-4"
                  >
                    {pillar.tab}
                  </button>
                ))}

                {/* Clipped Active Layer: moves smoothly via clip-path without text color clash */}
                <div
                  aria-hidden="true"
                  style={{
                    clipPath: clipInset,
                    transition: 'clip-path 240ms var(--ease-out)',
                  }}
                  className="pointer-events-none absolute inset-0 z-20 flex items-center bg-[#B87352]"
                >
                  {CARE_PILLARS.map((pillar) => (
                    <span
                      key={pillar.id}
                      className="whitespace-nowrap px-3.5 py-2 text-[13px] font-normal text-white sm:px-4"
                    >
                      {pillar.tab}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Active Pillar Editorial Spread (Blur-bridged content switch) */}
          <div
            style={{
              opacity: pillarSwapping ? 0.72 : 1,
              filter: pillarSwapping ? 'blur(1.5px)' : 'blur(0px)',
              transition: 'opacity 180ms ease, filter 180ms ease',
            }}
            className="mt-8 grid items-center gap-8 rounded-[4px] border border-white/12 bg-[#25231F] p-5 sm:p-7 lg:grid-cols-12 lg:gap-10"
          >
            <div className="min-w-0 lg:col-span-6">
              <div className="overflow-hidden rounded-[3px] bg-[#1D1C19]">
                <img
                  src={activePillar.pic}
                  alt={activePillar.title}
                  loading="lazy"
                  className={`aspect-[16/10] w-full object-cover ${activePillar.position}`}
                />
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#E3A98A]">
                {activePillar.eyebrow}
              </div>
              <h3 className="mt-2 font-editorial text-[30px] font-light leading-[1.12] text-white sm:text-[36px]">
                {activePillar.title}
              </h3>
              <p className="mt-3 text-[14.5px] font-light leading-[1.72] text-[#DFD8CE]">
                {activePillar.text}
              </p>

              <div className="mt-5 border-t border-white/12 pt-4">
                <div className="text-[12.5px] font-medium text-white">
                  {activePillar.detailTitle}
                </div>
                <p className="mt-1.5 text-[13.5px] font-light leading-[1.68] text-[#B8B0A4]">
                  {activePillar.detailBody}
                </p>
              </div>

              <div className="mt-5">
                <Link
                  href={activePillar.href}
                  className="tactile inline-flex items-center gap-1.5 text-[13.5px] font-normal text-[#E3A98A] hover:text-white"
                >
                  <span>{activePillar.label}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          {/* 4 Practical Habits Row + Conservation FAQs */}
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-6">
              <h3 className="font-editorial text-[24px] font-light text-white">
                Small choices that matter in the field
              </h3>
              <ul className="mt-4 space-y-3">
                {CARE_PACK_CHECKS.map(({ Icon, text }) => (
                  <li
                    key={text}
                    className="flex items-start gap-3 rounded-[3px] border border-white/10 bg-white/[0.03] p-3.5 text-[13.5px] font-light leading-[1.62] text-[#DFD8CE]"
                  >
                    <Icon size={18} weight="light" className="mt-0.5 shrink-0 text-[#E3A98A]" />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <h3 className="font-editorial text-[24px] font-light text-white">
                Questions on conservation &amp; ethics
              </h3>
              <div className="mt-4 divide-y divide-white/12 border-y border-white/12">
                {CARE_QUESTIONS.map((item, idx) => {
                  const isOpen = openFaq === idx
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="tactile flex w-full items-center justify-between gap-4 py-3.5 text-left text-[14.5px] font-normal text-white hover:text-[#E3A98A]"
                      >
                        <span>{item.q}</span>
                        <CaretDown
                          size={15}
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 200ms var(--ease-out)',
                          }}
                          className="shrink-0 text-[#E3A98A]"
                        />
                      </button>
                      <div
                        data-open={isOpen}
                        className="accordion-content"
                      >
                        <div className="accordion-inner">
                          <p className="pb-4 pr-6 text-[13.5px] font-light leading-[1.68] text-[#C8C1B6]">
                            {item.a}
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Regional Footprint, Guest Voices & Direct Offices */}
      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          {/* Where We Guide */}
          <div className="flex flex-col justify-between gap-4 border-b border-[rgba(43,41,38,0.12)] pb-8 lg:flex-row lg:items-center">
            <div>
              <h2 className="font-editorial text-[30px] font-light leading-[1.1] text-[#262421] sm:text-[36px]">
                Where we guide across Africa
              </h2>
              <p className="mt-1 text-[14px] font-light text-[#5E5850]">
                {stats.parksCount} mapped reserves and {stats.staysCount} curated camps &amp;
                lodges.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {orderedCountries.map((country) => {
                const flagSrc = getCountryFlagSrc(country.id, country.flag)
                return (
                  <Link
                    key={country.id}
                    href={`/destinations/${country.id}`}
                    className="tactile inline-flex items-center gap-2 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-3.5 py-2 text-[13px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
                  >
                    {flagSrc ? (
                      <img
                        src={flagSrc}
                        alt=""
                        aria-hidden="true"
                        className="h-3.5 w-5 shrink-0 rounded-[1px] border border-black/10 object-cover"
                      />
                    ) : null}
                    <span>{country.name}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Guest Voices (reused component, single source of truth) */}
          {reviews.length > 0 && (
            <div className="border-b border-[rgba(43,41,38,0.12)] py-10">
              <HomeGuestVoices reviews={reviews} />
              {contact.tripadvisor && (
                <div className="mt-6">
                  <a
                    href={contact.tripadvisor}
                    target="_blank"
                    rel="noreferrer"
                    className="tactile inline-flex items-center gap-1.5 text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
                  >
                    <span>Read independent reviews on Tripadvisor</span>
                    <ArrowUpRight size={14} />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Direct Offices & Closing Invitation */}
          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 lg:col-span-4">
              <div className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#B87352]">
                East Africa Headquarters
              </div>
              <h3 className="mt-1.5 font-editorial text-[26px] font-normal text-[#262421]">
                Arusha, Tanzania
              </h3>
              <div className="mt-3.5 space-y-2 text-[13.5px] font-light text-[#5E5850]">
                <p className="flex items-start gap-2">
                  <MapPin size={15} className="mt-0.5 shrink-0 text-[#B87352]" />
                  <span>{contact.address}</span>
                </p>
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone size={15} className="shrink-0 text-[#B87352]" />
                  <a
                    href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                    className="text-[#262421] hover:text-[#B87352]"
                  >
                    {contact.phone}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <EnvelopeSimple size={15} className="shrink-0 text-[#B87352]" />
                  <a
                    href={`mailto:${contact.email}`}
                    className="text-[#262421] hover:text-[#B87352]"
                  >
                    {contact.email}
                  </a>
                </p>
              </div>
            </div>

            <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 lg:col-span-4">
              <div className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#6B7A5E]">
                North America Desk
              </div>
              <h3 className="mt-1.5 font-editorial text-[26px] font-normal text-[#262421]">
                {contact.usOffice}
              </h3>
              <p className="mt-3 text-[13.5px] font-light leading-[1.66] text-[#5E5850]">
                Prefer a call in US Pacific hours? Speak with our Washington State desk while your
                route is coordinated directly on the ground in Arusha.
              </p>
              {contact.usPhone && (
                <p className="mt-3 flex items-center gap-2 tabular-nums text-[13.5px]">
                  <Phone size={15} className="shrink-0 text-[#6B7A5E]" />
                  <a
                    href={`tel:${contact.usPhone.replace(/[^\d+]/g, '')}`}
                    className="font-normal text-[#262421] hover:text-[#B87352]"
                  >
                    {contact.usPhone}
                  </a>
                </p>
              )}
            </div>

            <div className="flex flex-col justify-between rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]/75 p-6 lg:col-span-4">
              <div>
                <h3 className="font-editorial text-[26px] font-normal leading-snug text-[#262421]">
                  Tell us what you’d wake up early to see.
                </h3>
                <p className="mt-2 text-[13.5px] font-light leading-[1.66] text-[#5E5850]">
                  Personal replies from our Nashivai specialists within 24 hours.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  href="/plan"
                  className="tactile inline-flex items-center gap-1.5 rounded-[3px] bg-[#B87352] px-4 py-2.5 text-[13px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>Start your trip brief</span>
                  <ArrowRight size={13} />
                </Link>
                <a
                  href={`https://wa.me/${contact.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
                >
                  <WhatsappLogo size={15} className="text-[#B87352]" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
