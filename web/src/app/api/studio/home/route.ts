import { NextResponse } from 'next/server'
import { updateHomeAndHero } from '@/lib/store'
import { isSafeMediaUrl } from '@/lib/storeDefaults'
import { requireStudioApiAuth } from '@/lib/studioAuth'
import type { FooterResource, HeroSlide, HomeContent } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function PATCH(req: Request) {
  const denied = await requireStudioApiAuth()
  if (denied) return denied

  try {
    const body = await req.json()
    const homePatch: Partial<HomeContent> = {}

    if (body.homeContent && typeof body.homeContent === 'object') {
      const hc = body.homeContent
      if (typeof hc.heroHeadline === 'string' && hc.heroHeadline.trim()) {
        homePatch.heroHeadline = hc.heroHeadline.trim()
      }
      if (typeof hc.heroSubheadline === 'string' && hc.heroSubheadline.trim()) {
        homePatch.heroSubheadline = hc.heroSubheadline.trim()
      }
      if (Array.isArray(hc.featuredTripCodes)) {
        const cleaned = hc.featuredTripCodes
          .filter((c: unknown): c is string => typeof c === 'string' && c.trim().length > 0)
          .map((c: string) => c.trim().toUpperCase())
        if (cleaned.length > 0) homePatch.featuredTripCodes = cleaned
      }
      if (typeof hc.promiseHeading === 'string' && hc.promiseHeading.trim()) {
        homePatch.promiseHeading = hc.promiseHeading.trim()
      }
      if (typeof hc.promiseBody1 === 'string') homePatch.promiseBody1 = hc.promiseBody1.trim()
      if (typeof hc.promiseBody2 === 'string') homePatch.promiseBody2 = hc.promiseBody2.trim()
      if (typeof hc.promiseImage === 'string' && isSafeMediaUrl(hc.promiseImage)) {
        homePatch.promiseImage = hc.promiseImage.trim()
      }
      if (typeof hc.closingHeading === 'string' && hc.closingHeading.trim()) {
        homePatch.closingHeading = hc.closingHeading.trim()
      }
      if (typeof hc.closingBody === 'string') homePatch.closingBody = hc.closingBody.trim()
      if (typeof hc.closingCtaLabel === 'string' && hc.closingCtaLabel.trim()) {
        homePatch.closingCtaLabel = hc.closingCtaLabel.trim()
      }
      if (typeof hc.footerResourcesHeading === 'string' && hc.footerResourcesHeading.trim()) {
        homePatch.footerResourcesHeading = hc.footerResourcesHeading.trim()
      }
      if (typeof hc.footerResourcesNote === 'string') {
        homePatch.footerResourcesNote = hc.footerResourcesNote.trim()
      }
      if (Array.isArray(hc.footerResources)) {
        homePatch.footerResources = hc.footerResources
          .filter(
            (r: unknown): r is FooterResource =>
              Boolean(r) &&
              typeof r === 'object' &&
              typeof (r as FooterResource).abbr === 'string' &&
              typeof (r as FooterResource).href === 'string',
          )
          .map((r: FooterResource, idx: number) => ({
            id: r.id?.trim() || `res-${idx + 1}`,
            abbr: r.abbr.trim(),
            name: (r.name || '').trim(),
            href: isSafeMediaUrl(r.href) ? r.href.trim() : 'https://nashivaisafaris.com',
            icon: isSafeMediaUrl(r.icon) ? r.icon.trim() : '/assets/lion-favicon.png',
          }))
          .filter((r: FooterResource) => r.abbr.length > 0)
      }
    }

    let heroSlides: HeroSlide[] | undefined
    if (Array.isArray(body.heroSlides)) {
      const parsed = body.heroSlides
        .filter(
          (s: unknown): s is HeroSlide =>
            Boolean(s) &&
            typeof s === 'object' &&
            typeof (s as HeroSlide).video === 'string' &&
            isSafeMediaUrl((s as HeroSlide).video),
        )
        .map((s: HeroSlide, idx: number) => ({
          id: s.id?.trim() || `slide-${idx + 1}`,
          label: (s.label || s.location || `Scene ${idx + 1}`).trim(),
          pic: s.pic ?? 72,
          kicker: (s.kicker || 'Private African safaris').trim(),
          headline: (s.headline || '').trim(),
          description: (s.description || '').trim(),
          video: s.video.trim(),
          videoMobile:
            typeof s.videoMobile === 'string' && isSafeMediaUrl(s.videoMobile)
              ? s.videoMobile.trim()
              : '',
          poster:
            typeof s.poster === 'string' && isSafeMediaUrl(s.poster)
              ? s.poster.trim()
              : undefined,
          coords: (s.coords || '').trim(),
          location: (s.location || s.label || `Scene ${idx + 1}`).trim(),
          enabled: s.enabled !== false,
        }))

      if (parsed.length === 0) {
        return NextResponse.json(
          { error: 'At least one valid hero video slide is required.' },
          { status: 400 },
        )
      }
      heroSlides = parsed
    }

    const updated = await updateHomeAndHero({
      ...(Object.keys(homePatch).length > 0 ? { homeContent: homePatch } : {}),
      ...(heroSlides ? { heroSlides } : {}),
    })

    return NextResponse.json(updated)
  } catch {
    return NextResponse.json({ error: 'Could not save homepage settings.' }, { status: 400 })
  }
}
