import Link from 'next/link'
import { ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { AfricaIcon } from '@/components/AfricaIcon'
import { EditorialReveal } from '@/components/EditorialReveal'
import { HomeAtlasPreview } from '@/components/HomeAtlasPreview'
import { HomeCountryStrip } from '@/components/HomeCountryStrip'
import { HomeGuestVoices } from '@/components/HomeGuestVoices'
import { HomeHero } from '@/components/HomeHero'
import { HomeRouteFinderStrip } from '@/components/HomeRouteFinderStrip'
import { HomeSeasonalDusk } from '@/components/HomeSeasonalDusk'
import { TripCard } from '@/components/TripCard'
import { assetPath } from '@/lib/format'
import { getCatalogue } from '@/lib/store'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  const catalogue = getCatalogue()
  const { trips, countries, parks, heroSlides, reviews, articles } = catalogue

  const preferredCodes = ['T22', 'T02', 'B01', 'R01']
  const byCode = new Map(trips.map((t) => [t.id, t]))
  const signature = preferredCodes
    .map((c) => byCode.get(c))
    .filter((t): t is (typeof trips)[number] => Boolean(t))
  const fallbackPool = trips.filter((t) => !signature.some((s) => s.id === t.id))
  while (signature.length < 4 && fallbackPool.length > 0) {
    signature.push(fallbackPool.shift()!)
  }

  const [leadTrip, ...portraitTrips] = signature
  const featuredStories = articles.slice(0, 3)

  return (
    <div>
      {/* 1. Full-Bleed 100dvh Wildlife Cinema Hero (Untouched) */}
      <HomeHero slides={heroSlides} />

      {/* 2. Architectural Warm-Paper Route Finder Strip */}
      <HomeRouteFinderStrip countries={countries} trips={trips} />

      {/* 3. Six-Country Horizontal Showcase */}
      <HomeCountryStrip countries={countries} parks={parks} trips={trips} />

      {/* 4. Signature Safaris: Asymmetric Editorial Magazine Spread */}
      <section className="border-t border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-[540px]">
              <h2 className="font-editorial text-[36px] font-light leading-[1.1] text-[#262421] sm:text-[46px]">
                Signature Safaris
              </h2>
              <p className="mt-3 text-[15px] font-light leading-relaxed text-[#5E5850]">
                Thoughtfully paced private itineraries, each ready to stand as designed or be reshaped around your dates.
              </p>
            </div>
            <Link
              href="/safaris"
              className="tactile inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] font-normal text-[#B87352] hover:text-[#9F5F41]"
            >
              <span>Explore all {trips.length} safaris</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Lead Horizontal Feature */}
          {leadTrip && (
            <div className="mt-12">
              <TripCard trip={leadTrip} variant="featured" />
            </div>
          )}

          {/* 3 Tall Portrait Safaris */}
          <div className="mt-14 -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-3 no-scrollbar sm:-mx-8 sm:px-8 lg:mx-0 lg:mt-20 lg:grid lg:grid-cols-3 lg:gap-10 lg:overflow-visible lg:px-0 lg:pb-0">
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
      <HomeAtlasPreview parks={parks} trips={trips} />

      {/* 7. Sanctuary Promise, Guest Voices, Field Journal & Closing Invitation */}
      <section className="bg-[#F4F1EC] py-20 lg:py-28">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
          {/* Sanctuary Promise Editorial Spread */}
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="min-w-0 lg:col-span-5">
              <h2 className="font-editorial text-[36px] font-light leading-[1.08] text-[#262421] sm:text-[46px] lg:text-[50px]">
                Unhurried safaris guided by Nashivai
              </h2>
              <p className="mt-5 max-w-[52ch] text-[15.5px] font-light leading-[1.76] text-[#5E5850]">
                From our home base in northern Tanzania, Nashivai Safaris designs private safaris across East and Southern Africa, from the quiet dawn floor of the Ngorongoro Crater to Rwanda’s bamboo peaks and Botswana’s sunlit waterways.
              </p>
              <p className="mt-4 max-w-[52ch] text-[15.5px] font-light leading-[1.76] text-[#5E5850]">
                Every route is shaped around your pace and the seasonal pulse of wildlife, with private guides who know when to linger by a river crossing and when to take the quiet track back to camp.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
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
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <EditorialReveal>
                <div className="overflow-hidden rounded-[3px] bg-[#EAE4DA]">
                  <img
                    src="/assets/130.webp"
                    alt="Morning light across the East African savanna"
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover lg:aspect-[5/4]"
                  />
                </div>
              </EditorialReveal>
            </div>
          </div>

          {/* Guest Voices */}
          <div className="mt-20 border-t border-[rgba(43,41,38,0.12)] pt-16 lg:mt-24 lg:pt-20">
            <HomeGuestVoices reviews={reviews} />
          </div>

          {/* Field Journal Stories */}
          <div className="mt-20 border-t border-[rgba(43,41,38,0.12)] pt-16 lg:mt-24 lg:pt-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-editorial text-[34px] font-light leading-[1.1] text-[#262421] sm:text-[44px]">
                  From the Field Journal
                </h2>
                <p className="mt-2 text-[15px] font-light text-[#5E5850]">
                  Notes on migration timing, quiet camps, and travelling lightly across East Africa.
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

            <div className="mt-10 grid gap-9 md:grid-cols-3 lg:gap-10">
              {featuredStories.map((story) => (
                <Link
                  key={story.id}
                  href={`/journal/${story.id}`}
                  className="editorial-card group flex flex-col"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden rounded-[3px] bg-[#EAE4DA]">
                    <img
                      src={assetPath(story.pic)}
                      alt={story.title}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-4 text-[12.5px] font-light text-[#867E74]">
                    {story.category} · {story.readMinutes} min read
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
          <div className="mt-20 flex flex-col items-start justify-between gap-6 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-7 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-[580px]">
              <h2 className="font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[36px]">
                Ready to shape a route around your dates?
              </h2>
              <p className="mt-2 text-[14.5px] font-light leading-relaxed text-[#5E5850]">
                Choose your countries, target months, and travel rhythm in four quick steps. Our Nashivai specialists reply personally within 24 hours.
              </p>
            </div>
            <Link
              href="/plan"
              className="tactile inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-6 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
            >
              <span>Start your trip brief</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
