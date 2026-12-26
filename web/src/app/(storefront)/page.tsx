import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, MapPin } from '@phosphor-icons/react/dist/ssr'
import { AfricaIcon } from '@/components/AfricaIcon'
import { EditorialReveal } from '@/components/EditorialReveal'
import { HomeAtlasPreview } from '@/components/HomeAtlasPreview'
import { HomeCountryStrip } from '@/components/HomeCountryStrip'
import { HomeGuestVoices } from '@/components/HomeGuestVoices'
import { HomeHero } from '@/components/HomeHero'
import { HomeRouteFinderStrip } from '@/components/HomeRouteFinderStrip'
import { HomeSeasonalDusk } from '@/components/HomeSeasonalDusk'
import { TripCard } from '@/components/TripCard'
import { slimArticleForCard, slimTripForListing } from '@/lib/catalogueSlim'
import { assetPath } from '@/lib/format'
import { buildPageMetadata, SITE_NAME } from '@/lib/seo'
import { getCatalogue } from '@/lib/store'
import { getJournalCoverSrc } from '@/lib/travelGuide'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = buildPageMetadata({
  title: `${SITE_NAME} · Private African Safaris from Arusha, Tanzania`,
  description:
    'Private, unhurried African safaris across Tanzania, Kenya, Rwanda, Uganda, Botswana, South Africa, Namibia, Zambia, and Zimbabwe. Explore tailor-made itineraries, Serengeti migration seasons, luxury lodges, and interactive reserve maps.',
  path: '/',
  image: '/media/posters/hero-serengeti.webp',
  noTitleSuffix: true,
})

export default async function HomePage() {
  const catalogue = await getCatalogue()
  const { countries, parks, stays, heroSlides, homeContent, reviews } = catalogue
  const trips = catalogue.trips.map(slimTripForListing)
  const articles = catalogue.articles.map((a) => slimArticleForCard(a))

  const preferredCodes =
    homeContent.featuredTripCodes.length > 0
      ? homeContent.featuredTripCodes
      : ['T22', 'T02', 'B01', 'R01']
  const byCode = new Map(trips.map((t) => [t.id.toUpperCase(), t]))
  const signature = preferredCodes
    .map((c) => byCode.get(c.toUpperCase()))
    .filter((t): t is (typeof trips)[number] => Boolean(t))
  const fallbackPool = trips.filter((t) => !signature.some((s) => s.id === t.id))
  while (signature.length < 4 && fallbackPool.length > 0) {
    signature.push(fallbackPool.shift()!)
  }

  const [leadTrip, ...portraitTrips] = signature
  const featuredStories = articles.slice(0, 3)
  const stayById = new Map(stays.map((s) => [s.id, s]))
  const preferredStays = ['four-seasons-serengeti', 'angama-mara', 'zuri-zanzibar']
    .map((id) => stayById.get(id))
    .filter((s): s is (typeof stays)[number] => Boolean(s))
  const featuredStays =
    preferredStays.length >= 3
      ? preferredStays
      : [...preferredStays, ...stays.filter((s) => !preferredStays.some((p) => p.id === s.id))].slice(0, 3)

  return (
    <div>
      {/* 1. Full-Bleed 100dvh Wildlife Cinema Hero */}
      <HomeHero
        slides={heroSlides}
        headline={homeContent.heroHeadline}
        subheadline={homeContent.heroSubheadline}
      />

      {/* 2. Architectural Warm-Paper Route Finder Strip */}
      <HomeRouteFinderStrip countries={countries} trips={trips} />

      {/* 3. Six-Country Horizontal Showcase */}
      <HomeCountryStrip countries={countries} parks={parks} trips={trips} />

      {/* 4. Signature Safaris: Asymmetric Editorial Magazine Spread */}
      <section className="border-t border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] py-10 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[540px]">
              <h2 className="font-editorial text-[34px] font-light leading-[1.1] text-[#262421] sm:text-[42px]">
                Signature Safaris
              </h2>
              <p className="mt-1.5 text-[14px] font-light text-[#5E5850]">
                Private itineraries tailored around your dates.
              </p>
            </div>
            <Link
              href="/safaris"
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
            >
              <span>{`Explore all ${trips.length} safaris`}</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Lead Horizontal Feature */}
          {leadTrip && (
            <div className="mt-7">
              <TripCard trip={leadTrip} variant="featured" />
            </div>
          )}

          {/* 3 Tall Portrait Safaris */}
          <div className="mt-8 -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-2 no-scrollbar sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-10 lg:grid lg:grid-cols-3 lg:gap-8 lg:overflow-visible lg:px-0 lg:pb-0">
            {portraitTrips.map((trip) => (
              <div
                key={trip.id}
                className="w-[78vw] max-w-[330px] shrink-0 snap-start lg:w-auto lg:max-w-none"
              >
                <TripCard trip={trip} variant="portrait" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Full-Bleed Dusk Chapter: When the Wilderness Moves */}
      <HomeSeasonalDusk countries={countries} trips={trips} />

      {/* 6. Warm Cartographic Africa Map Band (Unbleached Linen) */}
      <HomeAtlasPreview countries={countries} parks={parks} trips={trips} />

      {/* 6b. Hand-Picked Stays, Lodges & Hotels */}
      {featuredStays.length > 0 && (
        <section className="border-t border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] py-9 lg:py-11">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-editorial text-[32px] font-light leading-[1.1] text-[#262421] sm:text-[38px]">
                  Safari Lodges &amp; Hotels
                </h2>
                <p className="mt-1 text-[13.5px] font-light text-[#5E5850]">
                  Hand-picked camps, lodges &amp; coastal stays.
                </p>
              </div>
              <Link
                href="/experiences?tab=stays"
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
              >
                <span>{`Explore all ${stays.length} stays`}</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {featuredStays.map((stay) => (
                <Link
                  key={stay.id}
                  href={`/experiences?tab=stays#${stay.id}`}
                  className="editorial-card hover-hairline group flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC]/55"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
                    <img
                      src={assetPath(stay.pic)}
                      alt={stay.name}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                    {stay.region ? (
                      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#1D1C19]/80 px-2.5 py-0.5 text-[11px] font-normal text-[#FCFBF8] backdrop-blur-sm">
                        <MapPin size={10} className="shrink-0 text-[#E3A98A]" />
                        <span className="max-w-[190px] truncate">{stay.region}</span>
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-editorial text-[22px] font-normal leading-snug text-[#262421] transition-colors group-hover:text-[#B87352]">
                      {stay.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[13px] font-light leading-relaxed text-[#5E5850]">
                      {stay.summary}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] pt-3 text-[12.5px]">
                      <span className="tabular-nums font-light text-[#867E74]">
                        {stay.linkedTrips.length > 0
                          ? `${stay.linkedTrips.length} paired ${stay.linkedTrips.length === 1 ? 'safari' : 'safaris'}`
                          : 'Tailored stay'}
                      </span>
                      <span className="inline-flex items-center gap-1 font-normal text-[#B87352]">
                        <span>View stay</span>
                        <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Sanctuary Promise, Guest Voices, Field Journal & Closing Invitation */}
      <section className="bg-[#F4F1EC] py-10 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          {/* Sanctuary Promise Editorial Spread */}
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-5">
              <h2 className="font-editorial text-[34px] font-light leading-[1.08] text-[#262421] sm:text-[44px] lg:text-[46px]">
                {homeContent.promiseHeading}
              </h2>
              <p className="mt-4 max-w-[52ch] text-[15px] font-light leading-[1.7] text-[#5E5850]">
                {homeContent.promiseBody1}
              </p>
              {homeContent.promiseBody2 && (
                <p className="mt-3 max-w-[52ch] text-[15px] font-light leading-[1.7] text-[#5E5850]">
                  {homeContent.promiseBody2}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/plan"
                  className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-6 py-3 text-[13.5px] font-normal tracking-[0.02em] text-white hover:bg-[#9F5F41]"
                >
                  <span>Build your safari brief</span>
                  <ArrowRight size={14} />
                </Link>
                <Link
                  href="/map"
                  className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-5 py-3 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352]"
                >
                  <AfricaIcon size={15} className="text-[#B87352]" />
                  <span>Explore the map</span>
                </Link>
                <Link
                  href="/about"
                  className="tactile inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-2 text-[13.5px] font-normal text-[#5E5850] hover:text-[#B87352]"
                >
                  <span>Our story</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <EditorialReveal>
                <div className="overflow-hidden rounded-[3px] bg-[#EAE4DA]">
                  <img
                    src={assetPath(homeContent.promiseImage)}
                    alt="Morning light across the East African savanna"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover lg:aspect-[5/4]"
                  />
                </div>
              </EditorialReveal>
            </div>
          </div>

          {/* Guest Voices */}
          <div className="mt-10 border-t border-[rgba(43,41,38,0.12)] pt-10 lg:mt-12 lg:pt-12">
            <HomeGuestVoices reviews={reviews} />
          </div>

          {/* Field Journal Stories */}
          <div className="mt-10 border-t border-[rgba(43,41,38,0.12)] pt-10 lg:mt-12 lg:pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-editorial text-[32px] font-light leading-[1.1] text-[#262421] sm:text-[40px]">
                  From the Field Journal
                </h2>
                <p className="mt-1 text-[14px] font-light text-[#5E5850]">
                  Migration timing, quiet camps &amp; field notes.
                </p>
              </div>
              <Link
                href="/journal"
                className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
              >
                <span>Read the journal</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="mt-7 grid gap-7 md:grid-cols-3 lg:gap-8">
              {featuredStories.map((story) => (
                <Link
                  key={story.id}
                  href={`/journal/${story.id}`}
                  className="editorial-card group flex flex-col"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden rounded-[3px] bg-[#EAE4DA]">
                    <img
                      src={getJournalCoverSrc(story.id, story.pic)}
                      alt={story.title}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-4 text-[12.5px] font-light text-[#867E74]">
                    {`${story.category} · ${story.readMinutes} min read`}
                  </div>
                  <h3 className="mt-1.5 font-editorial text-[24px] font-normal leading-[1.2] text-[#262421] transition-colors group-hover:text-[#B87352]">
                    {story.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-[14px] font-light leading-relaxed text-[#5E5850]">
                    {story.body}
                  </p>
                </Link>
              ))}
            </div>
          </div>

          {/* Closing Arusha Desk Invitation */}
          <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="max-w-[540px]">
              <h2 className="font-editorial text-[28px] font-light leading-[1.15] text-[#262421] sm:text-[34px]">
                {homeContent.closingHeading}
              </h2>
              {homeContent.closingBody && (
                <p className="mt-1.5 text-[14px] font-light leading-relaxed text-[#5E5850]">
                  {homeContent.closingBody}
                </p>
              )}
            </div>
            <Link
              href="/plan"
              className="tactile inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-6 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
            >
              <span>{homeContent.closingCtaLabel}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
