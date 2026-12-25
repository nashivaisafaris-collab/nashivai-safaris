'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  ArrowUp,
  ArrowUpRight,
  CaretDown,
  CaretRight,
  Check,
  Globe,
  Heart,
  List,
  MagnifyingGlass,
  Phone,
  WhatsappLogo,
  X,
} from '@phosphor-icons/react'
import {
  getCountryFlagSrc,
  sortCountriesByPriority,
} from '@/lib/africanCountries'
import { LANGUAGES, reapplyLanguage } from '@/lib/i18n'
import { AfricaIcon } from './AfricaIcon'
import { CompareDock, CompareModal } from './CompareModal'
import { EditorialSearch } from './EditorialSearch'
import { FooterLeaves } from './FooterLeaves'
import { FooterNewsletterForm } from './FooterNewsletterForm'
import { FooterResourcesSlider } from './FooterResourcesSlider'
import { GuideNavSheet } from './GuideNavSheet'
import { QuickPeekDrawer } from './QuickPeekDrawer'
import { ShortlistDrawer } from './ShortlistDrawer'
import { useWorkspace } from './WorkspaceContext'

const DESKTOP_LINKS = [
  { href: '/safaris', label: 'Safaris' },
  { href: '/map', label: 'Map' },
  { href: '/destinations', label: 'Destinations' },
  { href: '/calendar', label: 'Calendar' },
]

const GUIDE_DROPDOWN_LINKS = [
  { href: '/guide', label: 'Plan your visit', exact: true },
  { href: '/calendar', label: 'Safari calendar' },
  { href: '/guide/seasons', label: 'When to go' },
  { href: '/guide/flights', label: 'Getting here' },
  { href: '/guide/entry', label: 'Entry & visas' },
  { href: '/guide/packing', label: 'Packing list' },
  { href: '/guide/equipment', label: 'Equipment & rentals' },
  { href: '/journal', label: 'Travel journal' },
  { href: '/guide/faq', label: 'FAQs' },
]

const MENU_PRIMARY_LINKS_BEFORE_GUIDE = [
  { href: '/', label: 'Home' },
  { href: '/safaris', label: 'Safaris' },
  { href: '/map', label: 'Map' },
  { href: '/destinations', label: 'Destinations' },
  { href: '/calendar', label: 'Safari Calendar' },
  { href: '/experiences', label: 'Experiences & Stays' },
]

const MENU_PRIMARY_LINKS_AFTER_GUIDE = [
  { href: '/about', label: 'About Us' },
  { href: '/plan', label: 'Plan Your Trip' },
  { href: '/contact', label: 'Contact Us' },
]

function isLinkActive(pathname: string, href: string): boolean {
  const cleanHref = href.split('?')[0]
  if (cleanHref === '/') return pathname === '/'
  return pathname === cleanHref || pathname.startsWith(`${cleanHref}/`)
}

function parseRgbColor(bg: string): [number, number, number, number] | null {
  const match = bg.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)/i,
  )
  if (!match) return null
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] !== undefined ? Number(match[4]) : 1,
  ]
}

function isDarkSurfaceAtPoint(x: number, y: number, ignoreEl: HTMLElement | null): boolean {
  if (typeof document === 'undefined' || !document.elementsFromPoint) return false
  const stack = document.elementsFromPoint(x, y)
  for (const el of stack) {
    if (ignoreEl && (el === ignoreEl || ignoreEl.contains(el))) continue
    const bg = window.getComputedStyle(el).backgroundColor
    const rgba = parseRgbColor(bg)
    if (!rgba || rgba[3] < 0.35) continue
    const luminance = (0.299 * rgba[0] + 0.587 * rgba[1] + 0.114 * rgba[2]) / 255
    return luminance < 0.48
  }
  return false
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const {
    catalogue,
    savedTrips,
    compareTrips,
    effectiveCompareTrips,
    compareDockDismissed,
    language,
    languageLoading,
    setLanguage,
    setSearchOpen,
    menuOpen,
    setMenuOpen,
    setShortlistOpen,
  } = useWorkspace()

  const [scrolled, setScrolled] = useState(false)
  const [pastScrollThreshold, setPastScrollThreshold] = useState(false)
  const [footerInView, setFooterInView] = useState(false)
  const [backToTopOnDark, setBackToTopOnDark] = useState(false)
  const [headerLangOpen, setHeaderLangOpen] = useState(false)
  const [menuLangOpen, setMenuLangOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [menuGuideOpen, setMenuGuideOpen] = useState(false)
  const headerLangRef = useRef<HTMLDivElement | null>(null)
  const guideMenuRef = useRef<HTMLDivElement | null>(null)
  const footerRef = useRef<HTMLElement | null>(null)
  const backToTopRef = useRef<HTMLButtonElement | null>(null)

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0]

  useEffect(() => {
    if (!headerLangOpen) return
    const onOutside = (e: MouseEvent) => {
      if (headerLangRef.current && !headerLangRef.current.contains(e.target as Node)) {
        setHeaderLangOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHeaderLangOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('keydown', onKey)
    }
  }, [headerLangOpen])

  useEffect(() => {
    if (!menuOpen) {
      setMenuLangOpen(false)
      setMenuGuideOpen(false)
    }
  }, [menuOpen])

  const isHome = pathname === '/'
  const isMap = pathname === '/map'
  const isSafariDetail = pathname.startsWith('/safaris/')
  const isGuideActive = pathname === '/guide' || pathname.startsWith('/guide/') || pathname === '/journal' || pathname.startsWith('/journal/')

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
    if (language !== 'en') {
      const t1 = window.setTimeout(() => reapplyLanguage(), 60)
      const t2 = window.setTimeout(() => reapplyLanguage(), 280)
      return () => {
        window.clearTimeout(t1)
        window.clearTimeout(t2)
      }
    }
  }, [pathname, language])

  useEffect(() => {
    let rafId = 0
    const measure = () => {
      rafId = 0
      const y = window.scrollY
      const past = y > 360
      setScrolled(y > 48)
      setPastScrollThreshold(past)
      let nearFooter = false
      if (footerRef.current) {
        const rect = footerRef.current.getBoundingClientRect()
        nearFooter = rect.top <= window.innerHeight + 16
      }
      setFooterInView(nearFooter)
      if (past && !nearFooter && backToTopRef.current) {
        const btnRect = backToTopRef.current.getBoundingClientRect()
        const cx = btnRect.left + btnRect.width / 2
        const cy = btnRect.top + btnRect.height / 2
        setBackToTopOnDark(isDarkSurfaceAtPoint(cx, cy, backToTopRef.current))
      }
    }
    const scheduleMeasure = () => {
      if (!rafId) rafId = window.requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', scheduleMeasure, { passive: true })
    window.addEventListener('resize', scheduleMeasure, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', scheduleMeasure)
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [pathname])

  useEffect(() => {
    const el = footerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setFooterInView(entry.isIntersecting)
      },
      { rootMargin: '0px 0px 24px 0px', threshold: 0 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [pathname, isMap])

  // Close drawer and popovers on route change
  useEffect(() => {
    setMenuOpen(false)
    setGuideOpen(false)
    setHeaderLangOpen(false)
  }, [pathname, setMenuOpen])

  const transparentHeroHeader = isHome && !scrolled && !guideOpen
  const usingExplicitCompare = compareTrips.length > 0
  const compareDockItems = usingExplicitCompare ? compareTrips : effectiveCompareTrips
  const compareDockVisible =
    compareDockItems.length > 0 &&
    (usingExplicitCompare ||
      (!compareDockDismissed && !isMap && pathname !== '/plan' && compareDockItems.length >= 2))
  const showBackToTop = !isMap && pastScrollThreshold && !footerInView && !menuOpen && !guideOpen

  const scrollToTop = () => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F1EC] text-[#262421]">
      {/* Singita-Inspired Single Minimal Top Header */}
      <header
        className={`${
          isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'
        } z-40 h-[64px] transition-[background-color,border-color,color] duration-240 ease-[cubic-bezier(0.23,1,0.32,1)] lg:h-[76px] ${
          transparentHeroHeader
            ? 'border-b border-transparent bg-transparent text-white'
            : 'border-b border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/95 text-[#262421] backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
          {/* Left: Brand Wordmark */}
          <Link href="/" className="tactile flex items-center gap-2.5">
            <img
              src={transparentHeroHeader ? '/assets/lion-mark-light.png' : '/assets/lion-favicon.png'}
              alt="Nashivai Safaris"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <span className="font-editorial text-[26px] font-normal leading-none tracking-[0.02em] sm:text-[29px]">
              Nashivai
            </span>
          </Link>

          {/* Right: Desktop Links & Quiet Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-6">
            <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
              {DESKTOP_LINKS.map((item) => {
                const active = isLinkActive(pathname, item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      if (item.href === '/map') {
                        window.dispatchEvent(new Event('nashivai:reset-map'))
                      }
                    }}
                    className={`tactile inline-flex items-center gap-1.5 text-[13.5px] font-normal tracking-[0.02em] ${
                      transparentHeroHeader
                        ? 'text-white/90 hover:text-white'
                        : active
                          ? 'text-[#B87352]'
                          : 'text-[#262421]/85 hover:text-[#B87352]'
                    }`}
                  >
                    {item.href === '/map' && <AfricaIcon size={14} />}
                    {item.label}
                  </Link>
                )
              })}

              {/* Guide Full-Width Drop-Sheet Trigger */}
              <div ref={guideMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setHeaderLangOpen(false)
                    setSearchOpen(false)
                    setGuideOpen((prev) => !prev)
                  }}
                  aria-expanded={guideOpen}
                  aria-haspopup="dialog"
                  className={`tactile inline-flex items-center gap-1 rounded-[3px] py-1 text-[13.5px] font-normal tracking-[0.02em] ${
                    transparentHeroHeader
                      ? 'text-white/90 hover:text-white'
                      : isGuideActive || guideOpen
                        ? 'text-[#B87352]'
                        : 'text-[#262421]/85 hover:text-[#B87352]'
                  }`}
                >
                  <span>Guide</span>
                  <CaretDown
                    size={12}
                    weight="bold"
                    className={`transition-transform duration-150 ${guideOpen ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>
            </nav>

            <Link
              href="/plan"
              className="tactile hidden rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13px] font-normal tracking-[0.02em] text-white hover:bg-[#9F5F41] lg:inline-flex"
            >
              Plan your trip
            </Link>

            {/* Saved Shortlist Heart */}
            <button
              type="button"
              onClick={() => setShortlistOpen(true)}
              aria-label={`Open saved safaris (${savedTrips.length})`}
              className={`tactile relative inline-flex h-9 items-center gap-1.5 rounded-[3px] px-2 text-[13px] ${
                transparentHeroHeader
                  ? 'text-white/90 hover:text-white'
                  : 'text-[#262421] hover:text-[#B87352]'
              }`}
            >
              <Heart
                size={19}
                weight={savedTrips.length > 0 ? 'fill' : 'light'}
                className={savedTrips.length > 0 ? 'text-[#B87352]' : ''}
              />
              {savedTrips.length > 0 && (
                <span className="tabular-nums text-[12px] font-medium">{savedTrips.length}</span>
              )}
            </button>

            {/* Visible Current Language Selector */}
            <div ref={headerLangRef} translate="no" className="relative">
              <button
                type="button"
                onClick={() => setHeaderLangOpen((prev) => !prev)}
                aria-expanded={headerLangOpen}
                aria-haspopup="listbox"
                aria-label={`Language: ${currentLang.label}`}
                className={`tactile inline-flex h-9 items-center gap-1.5 rounded-[3px] border px-2 text-[12.5px] font-normal transition-colors ${
                  transparentHeroHeader
                    ? 'border-white/25 bg-white/10 text-white hover:border-white/50 hover:bg-white/15'
                    : 'border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] text-[#262421] hover:border-[#B87352]'
                }`}
              >
                <img
                  src={`/assets/${currentLang.flag}.svg`}
                  alt=""
                  aria-hidden="true"
                  className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/15 object-cover"
                />
                <span className="hidden sm:inline">{currentLang.short}</span>
                <CaretDown
                  size={12}
                  className={`transition-transform duration-150 ${headerLangOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {headerLangOpen && (
                <div
                  role="listbox"
                  aria-label="Choose language"
                  className="absolute top-[calc(100%+8px)] end-0 z-50 w-[228px] origin-top-right rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] p-1.5 text-[#262421] shadow-[0_18px_48px_rgba(29,28,25,0.18)]"
                >
                  <div className="px-2.5 pt-1 pb-1.5 text-[11px] font-medium tracking-[0.04em] text-[#867E74]">
                    Current: {currentLang.label}
                  </div>
                  <div className="space-y-0.5">
                    {LANGUAGES.map((lang) => {
                      const active = language === lang.code
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          role="option"
                          aria-selected={active}
                          disabled={languageLoading}
                          onClick={() => {
                            setHeaderLangOpen(false)
                            setLanguage(lang.code)
                          }}
                          className={`tactile flex w-full items-center justify-between gap-2 rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                            active
                              ? 'bg-[#B87352]/12 font-medium text-[#8C4E31]'
                              : 'font-light text-[#262421] hover:bg-[#EAE4DA]/75'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <img
                              src={`/assets/${lang.flag}.svg`}
                              alt=""
                              aria-hidden="true"
                              className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                            />
                            <span className="truncate">{lang.label}</span>
                          </span>
                          {active ? (
                            <Check size={13} weight="bold" className="shrink-0 text-[#B87352]" />
                          ) : (
                            <span className="shrink-0 text-[10.5px] text-[#867E74]">{lang.short}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Desktop Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Nashivai Safaris"
              className={`tactile hidden h-9 items-center gap-1.5 rounded-[3px] px-2 text-[13.5px] font-normal lg:inline-flex ${
                transparentHeroHeader
                  ? 'text-white/90 hover:text-white'
                  : 'text-[#262421] hover:text-[#B87352]'
              }`}
            >
              <MagnifyingGlass size={17} weight="light" />
              <span>Search</span>
            </button>

            {/* Menu Trigger (Desktop + Mobile) */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className={`tactile inline-flex h-9 items-center gap-2 rounded-[3px] px-2 text-[13.5px] font-normal ${
                transparentHeroHeader
                  ? 'text-white/95 hover:text-white'
                  : 'text-[#262421] hover:text-[#B87352]'
              }`}
            >
              <span>Menu</span>
              <List size={20} weight="light" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Warm Architectural Footer matching production trust/resources structure (without TATO) */}
      {!isMap && (
        <footer ref={footerRef} className="relative overflow-hidden bg-[#1D1C19] text-[#F4F1EC]">
          <FooterLeaves
            colors={['#B87352', '#8B9467', '#D6B083', '#7A6B58', '#C98A64']}
            veinColor="#F4F1EC"
            shadeColor="#1D1C19"
          />
          <div className="relative z-20 mx-auto max-w-[1320px] px-5 pt-10 pb-8 sm:px-8 lg:px-10 lg:pt-12">
            {/* Top 3 Columns: Travel With Confidence | Talk To Our Team | Safari Notes By Email */}
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
              {/* Column 1: Travel with confidence */}
              <div className="min-w-0 lg:col-span-4">
                <h3 className="text-[11.5px] font-medium tracking-[0.08em] uppercase text-[#C8C1B6]">
                  Travel with confidence
                </h3>
                <ul className="mt-4 divide-y divide-white/10">
                  <li>
                    <Link
                      href="/about"
                      className="tactile flex items-center justify-between py-3.5 text-[14.5px] font-light text-[#F4F1EC] hover:text-[#E3A98A]"
                    >
                      <span>Our story &amp; team</span>
                      <CaretRight size={14} className="text-[#968E83]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/journal#reviews"
                      className="tactile flex items-center justify-between py-3.5 text-[14.5px] font-light text-[#F4F1EC] hover:text-[#E3A98A]"
                    >
                      <span>Traveller feedback</span>
                      <CaretRight size={14} className="text-[#968E83]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/guide/booking"
                      className="tactile flex items-center justify-between py-3.5 text-[14.5px] font-light text-[#F4F1EC] hover:text-[#E3A98A]"
                    >
                      <span>Booking &amp; cancellation</span>
                      <CaretRight size={14} className="text-[#968E83]" />
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/guide/faq"
                      className="tactile flex items-center justify-between py-3.5 text-[14.5px] font-light text-[#F4F1EC] hover:text-[#E3A98A]"
                    >
                      <span>Before you book</span>
                      <CaretRight size={14} className="text-[#968E83]" />
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Column 2: Talk to our team */}
              <div className="min-w-0 lg:col-span-4">
                <h3 className="text-[11.5px] font-medium tracking-[0.08em] uppercase text-[#C8C1B6]">
                  Talk to our team
                </h3>
                <div className="mt-4">
                  <a
                    href={`tel:${catalogue.contact.phone.replace(/\s+/g, '')}`}
                    className="tactile inline-flex items-center gap-2.5 font-editorial text-[26px] font-normal tabular-nums text-[#F4F1EC] hover:text-[#E3A98A]"
                  >
                    <Phone size={20} weight="fill" className="text-[#B87352]" />
                    <span>{catalogue.contact.phone}</span>
                  </a>
                  <p className="mt-1.5 text-[13.5px] font-light text-[#968E83]">
                    Arusha, Tanzania · East Africa Time
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[13.5px] font-light text-[#DFD8CE]">
                    {catalogue.contact.instagram && (
                      <a
                        href={catalogue.contact.instagram}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile inline-flex items-center gap-1.5 hover:text-[#E3A98A]"
                      >
                        <img
                          src="/assets/icons/social-instagram.svg"
                          alt=""
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        <span>Instagram</span>
                        <ArrowUpRight size={12} className="opacity-70" />
                      </a>
                    )}
                    {catalogue.contact.linkedin && (
                      <a
                        href={catalogue.contact.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile inline-flex items-center gap-1.5 hover:text-[#E3A98A]"
                      >
                        <img
                          src="/assets/icons/social-linkedin.svg"
                          alt=""
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        <span>LinkedIn</span>
                        <ArrowUpRight size={12} className="opacity-70" />
                      </a>
                    )}
                    {catalogue.contact.tripadvisor && (
                      <a
                        href={catalogue.contact.tripadvisor}
                        target="_blank"
                        rel="noreferrer"
                        className="tactile inline-flex items-center gap-1.5 hover:text-[#E3A98A]"
                      >
                        <img
                          src="/assets/icons/social-tripadvisor.svg"
                          alt=""
                          aria-hidden="true"
                          className="h-4 w-4 shrink-0"
                        />
                        <span>Tripadvisor</span>
                        <ArrowUpRight size={12} className="opacity-70" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Column 3: Safari notes by email */}
              <div className="min-w-0 lg:col-span-4">
                <h3 className="text-[11.5px] font-medium tracking-[0.08em] uppercase text-[#C8C1B6]">
                  Safari notes by email
                </h3>
                <FooterNewsletterForm />
              </div>
            </div>

            {/* Middle Band: Tourism, Conservation & Travel Resources Slider */}
            <FooterResourcesSlider
              heading={catalogue.homeContent.footerResourcesHeading}
              note={catalogue.homeContent.footerResourcesNote}
              resources={catalogue.homeContent.footerResources}
            />

            {/* Bottom Bar */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-5 text-[12.5px] font-light text-[#968E83]">
              <span>© {new Date().getFullYear()} Nashivai Safaris · Arusha, Tanzania</span>
              <div className="flex flex-wrap items-center gap-5">
                <Link href="/about" className="hover:text-[#F4F1EC]">
                  About
                </Link>
                <Link href="/safaris" className="hover:text-[#F4F1EC]">
                  Safaris
                </Link>
                <Link href="/experiences?tab=stays" className="hover:text-[#F4F1EC]">
                  Stays &amp; Hotels
                </Link>
                <Link href="/calendar" className="hover:text-[#F4F1EC]">
                  Calendar
                </Link>
                <Link href="/contact" className="hover:text-[#F4F1EC]">
                  Privacy
                </Link>
                <Link href="/guide/booking" className="hover:text-[#F4F1EC]">
                  Booking &amp; cancellation
                </Link>
                <Link href="/guide" className="hover:text-[#F4F1EC]">
                  All pages
                </Link>
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  aria-label="Back to top"
                  className="tactile flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/15 bg-white/5 text-[#F4F1EC] hover:border-[#B87352] hover:text-[#E3A98A]"
                >
                  <ArrowUp size={14} />
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}

      {/* Calm Full-Height Slide-Over Sanctuary Menu Drawer */}
      <div
        role="dialog"
        aria-modal={menuOpen}
        aria-hidden={!menuOpen}
        aria-label="Sanctuary navigation menu"
        className={`fixed inset-0 z-[70] flex justify-end ${menuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        <div
          data-open={menuOpen}
          onClick={() => setMenuOpen(false)}
          className="sanctuary-backdrop fixed inset-0 bg-[#1D1C19]/45 backdrop-blur-[2px]"
        />

        <aside
          data-open={menuOpen}
          className="sanctuary-drawer-right relative z-10 flex h-full w-full max-w-[440px] flex-col bg-[#F4F1EC] text-[#262421] shadow-[-24px_0_64px_rgba(29,28,25,0.2)]"
        >
          <div className="flex h-[64px] items-center justify-between border-b border-[rgba(43,41,38,0.12)] px-6 lg:h-[76px] lg:px-8">
            <span className="font-editorial text-[24px] font-normal tracking-[0.02em]">
              Nashivai
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => {
                  setMenuOpen(false)
                  setSearchOpen(true)
                }}
                aria-label="Search site"
                className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
              >
                <MagnifyingGlass size={18} weight="light" />
              </button>
              <button
                type="button"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="tactile flex h-9 w-9 items-center justify-center rounded-[3px] text-[#5E5850] hover:bg-[#EAE4DA] hover:text-[#262421]"
              >
                <X size={21} weight="light" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 lg:px-8">
            <nav aria-label="Menu links" className="space-y-0.5">
              {MENU_PRIMARY_LINKS_BEFORE_GUIDE.map((item) => {
                const active = isLinkActive(pathname, item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => {
                      setMenuOpen(false)
                      if (item.href === '/map') {
                        window.dispatchEvent(new Event('nashivai:reset-map'))
                      }
                    }}
                    className={`tactile flex items-center gap-2.5 py-1 font-editorial text-[25px] font-light leading-tight transition-colors ${
                      active ? 'italic text-[#B87352]' : 'text-[#262421] hover:text-[#B87352]'
                    }`}
                  >
                    {item.href === '/map' && <AfricaIcon size={19} className="shrink-0 text-[#B87352]" />}
                    {item.label}
                  </Link>
                )
              })}

              {/* Expandable Guide Section */}
              <div>
                <button
                  type="button"
                  tabIndex={menuOpen ? 0 : -1}
                  aria-expanded={menuGuideOpen}
                  onClick={() => setMenuGuideOpen((prev) => !prev)}
                  className={`tactile flex w-full items-center justify-between py-1 font-editorial text-[25px] font-light leading-tight transition-colors ${
                    isGuideActive ? 'italic text-[#B87352]' : 'text-[#262421] hover:text-[#B87352]'
                  }`}
                >
                  <span>Guide</span>
                  <CaretDown
                    size={16}
                    className={`text-[#867E74] transition-transform duration-150 ${menuGuideOpen ? 'rotate-180 text-[#B87352]' : ''}`}
                  />
                </button>
                {menuGuideOpen && (
                  <div className="mt-1 mb-2 ml-1 space-y-0.5 border-l border-[rgba(43,41,38,0.16)] pl-4">
                    {GUIDE_DROPDOWN_LINKS.map((gItem) => {
                      const active = gItem.exact
                        ? pathname === gItem.href
                        : isLinkActive(pathname, gItem.href)
                      return (
                        <Link
                          key={gItem.href}
                          href={gItem.href}
                          tabIndex={menuOpen ? 0 : -1}
                          onClick={() => setMenuOpen(false)}
                          className={`tactile block py-1.5 text-[14px] transition-colors ${
                            active
                              ? 'font-medium text-[#B87352]'
                              : 'font-light text-[#5E5850] hover:text-[#262421]'
                          }`}
                        >
                          {gItem.label}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>

              {MENU_PRIMARY_LINKS_AFTER_GUIDE.map((item) => {
                const active = isLinkActive(pathname, item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    tabIndex={menuOpen ? 0 : -1}
                    onClick={() => setMenuOpen(false)}
                    className={`tactile flex items-center gap-2.5 py-1 font-editorial text-[25px] font-light leading-tight transition-colors ${
                      active ? 'italic text-[#B87352]' : 'text-[#262421] hover:text-[#B87352]'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            {/* Immediately visible Language Selector showing current language + click to switch */}
            <div className="my-5 border-t border-[rgba(43,41,38,0.12)] pt-4">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-[12px] tracking-[0.04em] text-[#867E74]">
                  <Globe size={14} className="text-[#B87352]" />
                  <span>Language</span>
                </div>
                {languageLoading && (
                  <span className="text-[11.5px] text-[#B87352]">Loading...</span>
                )}
              </div>

              <button
                type="button"
                translate="no"
                tabIndex={menuOpen ? 0 : -1}
                aria-expanded={menuLangOpen}
                onClick={() => setMenuLangOpen((prev) => !prev)}
                className="tactile mt-2.5 flex w-full items-center justify-between gap-2.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-2.5 text-left text-[13.5px] text-[#262421] hover:border-[#B87352]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={`/assets/${currentLang.flag}.svg`}
                    alt=""
                    aria-hidden="true"
                    className="h-4 w-6 shrink-0 rounded-[2px] border border-black/10 object-cover"
                  />
                  <span className="truncate font-normal">{currentLang.label}</span>
                  <span className="rounded-[2px] bg-[#EAE4DA] px-1.5 py-0.5 text-[10.5px] font-medium text-[#5E5850]">
                    {currentLang.short}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-[#8C4E31]">
                  <span>Change</span>
                  <CaretDown
                    size={13}
                    className={`transition-transform duration-150 ${menuLangOpen ? 'rotate-180' : ''}`}
                  />
                </span>
              </button>

              {menuLangOpen && (
                <div translate="no" className="mt-2 grid grid-cols-2 gap-1.5">
                  {LANGUAGES.map((lang) => {
                    const active = language === lang.code
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        disabled={languageLoading}
                        tabIndex={menuOpen ? 0 : -1}
                        onClick={() => {
                          setLanguage(lang.code)
                          setMenuLangOpen(false)
                        }}
                        className={`tactile flex items-center justify-between gap-2 rounded-[3px] border px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                          active
                            ? 'border-[#B87352] bg-[#FCFBF8] font-medium text-[#262421]'
                            : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]/65 font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.28)] hover:bg-[#FCFBF8] hover:text-[#262421]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <img
                            src={`/assets/${lang.flag}.svg`}
                            alt=""
                            aria-hidden="true"
                            className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                          />
                          <span className="truncate">{lang.label}</span>
                        </span>
                        {active ? (
                          <Check size={12} weight="bold" className="shrink-0 text-[#B87352]" />
                        ) : (
                          <span className="shrink-0 text-[10.5px] text-[#867E74]">{lang.short}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="my-5 border-t border-[rgba(43,41,38,0.12)] pt-5">
              <div className="text-[12px] tracking-[0.04em] text-[#867E74]">
                {catalogue.countries.length} safari {catalogue.countries.length === 1 ? 'country' : 'countries'}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {sortCountriesByPriority(catalogue.countries).map((c) => {
                  const flagSrc = getCountryFlagSrc(c.id, c.flag)
                  return (
                    <Link
                      key={c.id}
                      href={`/destinations/${c.id}`}
                      tabIndex={menuOpen ? 0 : -1}
                      onClick={() => setMenuOpen(false)}
                      className="tactile inline-flex items-center gap-2 text-[14.5px] font-light text-[#262421] hover:text-[#B87352]"
                    >
                      {flagSrc ? (
                        <img
                          src={flagSrc}
                          alt=""
                          aria-hidden="true"
                          className="h-3 w-4.5 shrink-0 rounded-[1px] border border-black/10 object-cover"
                        />
                      ) : null}
                      <span className="truncate">{c.name}</span>
                    </Link>
                  )
                })}
              </div>
            </div>

            <div className="border-t border-[rgba(43,41,38,0.12)] pt-5">
              <div className="text-[12px] tracking-[0.04em] text-[#867E74]">Speak with Nashivai</div>
              <div className="mt-3.5 space-y-2.5 text-[14px] font-light text-[#5E5850]">
                <a
                  href={`tel:${catalogue.contact.phone.replace(/\s+/g, '')}`}
                  tabIndex={menuOpen ? 0 : -1}
                  className="flex items-center gap-2.5 tabular-nums text-[#262421] hover:text-[#B87352]"
                >
                  <Phone size={15} weight="light" className="text-[#B87352]" />
                  {catalogue.contact.phone}
                </a>
                <a
                  href={`https://wa.me/${catalogue.contact.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  tabIndex={menuOpen ? 0 : -1}
                  className="flex items-center gap-2.5 text-[#262421] hover:text-[#B87352]"
                >
                  <WhatsappLogo size={16} weight="light" className="text-[#B87352]" />
                  WhatsApp Direct
                </a>
                <p className="pt-1 text-[13px] text-[#867E74]">
                  US Office: {catalogue.contact.usOffice} · {catalogue.contact.usPhone}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]/55 px-6 py-4 lg:px-8">
            <Link
              href="/plan"
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
              className="tactile flex w-full items-center justify-center rounded-[3px] bg-[#B87352] px-5 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
            >
              Plan your trip
            </Link>
          </div>
        </aside>
      </div>

      {/* Floating Back-to-Top Arrow (bare icon matching previous prod; auto-switches to light palette over dark sections; hidden at top, on /map, and once footer enters view) */}
      {!isMap && (
        <button
          ref={backToTopRef}
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll back to top"
          aria-hidden={!showBackToTop}
          tabIndex={showBackToTop ? 0 : -1}
          className={`tactile fixed right-3 z-[48] flex h-10 w-10 items-center justify-center bg-transparent transition-[opacity,transform,color,bottom] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-0.5 print:hidden sm:right-5 ${
            backToTopOnDark
              ? 'text-[#F4F1EC] [filter:drop-shadow(0_1px_6px_rgba(29,28,25,0.65))] hover:text-[#E3A98A]'
              : 'text-[#262421] [filter:drop-shadow(0_1px_5px_rgba(252,251,248,0.85))] hover:text-[#B87352]'
          } ${
            compareDockVisible
              ? 'bottom-24 xl:bottom-6'
              : isSafariDetail
                ? 'bottom-22 lg:bottom-6'
                : 'bottom-5 sm:bottom-6'
          } ${
            showBackToTop
              ? 'pointer-events-auto translate-y-0 scale-100 opacity-90 hover:opacity-100'
              : 'pointer-events-none translate-y-2 scale-95 opacity-0'
          }`}
        >
          <ArrowUp size={22} weight="regular" />
        </button>
      )}

      {/* Global Overlays */}
      <GuideNavSheet open={guideOpen} onClose={() => setGuideOpen(false)} />
      <EditorialSearch />
      <ShortlistDrawer />
      <QuickPeekDrawer />
      <CompareDock />
      <CompareModal />
    </div>
  )
}
