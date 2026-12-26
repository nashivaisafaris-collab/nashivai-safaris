import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, MapPin } from '@phosphor-icons/react/dist/ssr'
import { AfricaIcon } from '@/components/AfricaIcon'
import { CountryMonthTabs } from '@/components/CountryMonthTabs'
import { JsonLd } from '@/components/JsonLd'
import { TripCard } from '@/components/TripCard'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { slimTripForListing } from '@/lib/catalogueSlim'
import { assetPath, getPeakWindowLabel } from '@/lib/format'
import {
  buildBreadcrumbJsonLd,
  buildDestinationJsonLd,
  buildPageMetadata,
} from '@/lib/seo'
import { getCatalogue, getDestinationBySlug } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const dest = await getDestinationBySlug(slug)
  if (!dest) return { title: 'Destination Not Found' }

  const isCountry = Array.isArray(dest.months) && dest.months.length > 0
  const countryName = getCountryName(dest.country)
  const peak = isCountry ? ` Peak season: ${getPeakWindowLabel(dest)}.` : ''
  const title = isCountry
    ? `${dest.name} Safari Guide, Parks & Seasons`
    : `${dest.name}, ${countryName} Safari Guide`
  const description = `${dest.summary || dest.highlight || `${dest.name} in ${dest.region}.`}${peak}`

  return buildPageMetadata({
    title,
    description,
    path: `/destinations/${dest.id}`,
    image: dest.pic,
    keywords: [dest.name, `${dest.name} safari`, countryName, dest.region],
  })
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const dest = await getDestinationBySlug(slug)
  if (!dest) notFound()

  const { trips, parks, stays } = await getCatalogue()
  const isCountry = Array.isArray(dest.months) && dest.months.length > 0
  const countryName = getCountryName(dest.country)
  const flag = getCountryFlagSrc(dest.country, dest.flag)

  const countryParks = isCountry
    ? parks.filter((p) => p.country === dest.id)
    : parks.filter((p) => p.country === dest.country && p.id !== dest.id).slice(0, 6)

  const matchingTrips = (
    isCountry
      ? trips.filter((t) => t.country === dest.id)
      : dest.linkedTrips.length > 0
        ? trips.filter((t) => dest.linkedTrips.includes(t.id))
        : trips.filter((t) => t.country === dest.country).slice(0, 6)
  ).map(slimTripForListing)

  const destLower = dest.name.toLowerCase()
  const countryLower = countryName.toLowerCase()
  const matchingTripCodes = new Set(matchingTrips.map((t) => t.id.toUpperCase()))

  const directStays = stays.filter((s) => {
    const hay = `${s.name} ${s.region} ${s.summary}`.toLowerCase()
    if (isCountry) return hay.includes(countryLower)
    return hay.includes(destLower)
  })
  const countryStays = stays.filter((s) => {
    const hay = `${s.name} ${s.region}`.toLowerCase()
    return (
      hay.includes(countryLower) ||
      s.linkedTrips.some((c) => matchingTripCodes.has(c.toUpperCase()))
    )
  })
  const matchingStays = (directStays.length > 0 ? directStays : countryStays).slice(0, 6)

  const breadcrumbs = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Destinations', path: '/destinations' },
    ...(!isCountry ? [{ name: countryName, path: `/destinations/${dest.country}` }] : []),
    { name: dest.name, path: `/destinations/${dest.id}` },
  ])

  return (
    <div className="bg-[#F4F1EC] pb-14 text-[#262421]">
      <JsonLd data={[buildDestinationJsonLd(dest, matchingTrips), breadcrumbs]} />
      {/* Framed Editorial Split Hero: Native 16:10 Photography with Zero Awkward Cropping */}
      <section className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1320px] px-5 pt-6 pb-8 sm:px-8 lg:px-10 lg:pt-8 lg:pb-10">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Editorial Column */}
            <div className="min-w-0 lg:col-span-5">
              <Link
                href="/destinations"
                className="tactile inline-flex items-center gap-1.5 text-[13px] font-light text-[#5E5850] hover:text-[#B87352]"
              >
                <ArrowLeft size={14} />
                All destinations
              </Link>

              <div className="mt-5 flex flex-wrap items-center gap-2 text-[12.5px] font-medium tracking-[0.04em] text-[#8C4E31]">
                {flag && (
                  <img
                    src={flag}
                    alt=""
                    aria-hidden="true"
                    className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                  />
                )}
                {!isCountry && (
                  <>
                    <Link href={`/destinations/${dest.country}`} className="hover:underline">
                      {countryName}
                    </Link>
                    <span className="text-[#C8C1B6]">·</span>
                  </>
                )}
                <span>{dest.region}</span>
              </div>

              <h1 className="mt-2.5 font-editorial text-[40px] font-light leading-[1.06] text-[#262421] sm:text-[52px] lg:text-[58px]">
                {dest.name}
              </h1>

              <p className="mt-4 max-w-[52ch] text-[15.5px] font-light leading-[1.7] text-[#5E5850]">
                {dest.summary}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  href={isCountry ? `/plan?country=${dest.id}` : `/plan?place=${dest.id}`}
                  className="tactile inline-flex items-center gap-2 rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
                >
                  <span>Plan a trip here</span>
                  <ArrowRight size={14} />
                </Link>
                <Link
                  href={isCountry ? `/map?country=${dest.id}` : `/map?park=${dest.id}`}
                  className="tactile inline-flex items-center gap-2 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-4 py-2.5 text-[13px] font-normal text-[#262421] hover:border-[#B87352]"
                >
                  <AfricaIcon size={15} className="text-[#B87352]" />
                  <span>Inspect on map</span>
                </Link>
              </div>
            </div>

            {/* Right Framed 16:10 Cover Photograph */}
            <div className="min-w-0 lg:col-span-7">
              <div className="overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA] shadow-[0_14px_38px_rgba(29,28,25,0.08)]">
                <img
                  src={assetPath(dest.pic)}
                  alt={dest.name}
                  className="aspect-[16/10] w-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-5 pt-7 sm:px-8 lg:px-10 lg:pt-9">
        {/* Specialist Field Notes + Quick Facts */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-8">
            {dest.notes && (
              <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 sm:p-7">
                <div className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#8C4E31]">
                  From our guides
                </div>
                <div className="mt-2.5 space-y-3 text-[15px] font-light leading-[1.8] text-[#262421]/90">
                  {dest.notes
                    .split(/\n{2,}/)
                    .map((para) => para.trim())
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0 lg:col-span-4">
            <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]/75 p-6">
              <div className="space-y-3 text-[13.5px]">
                <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.1)] pb-2.5">
                  <span className="font-light text-[#5E5850]">Region</span>
                  <span className="text-right text-[#262421]">{dest.region}</span>
                </div>
                <div className="flex items-center justify-between border-b border-[rgba(43,41,38,0.1)] pb-2.5">
                  <span className="font-light text-[#5E5850]">Safaris here</span>
                  <span className="tabular-nums text-[#262421]">{matchingTrips.length}</span>
                </div>
                {isCountry ? (
                  <div className="flex items-center justify-between">
                    <span className="font-light text-[#5E5850]">Mapped reserves</span>
                    <span className="tabular-nums text-[#262421]">{countryParks.length}</span>
                  </div>
                ) : (
                  typeof dest.lat === 'number' &&
                  typeof dest.lng === 'number' && (
                    <div className="flex items-center justify-between">
                      <span className="font-light text-[#5E5850]">Coordinates</span>
                      <span className="tabular-nums text-[#262421]">
                        {Math.abs(dest.lat).toFixed(2)}°{dest.lat < 0 ? 'S' : 'N'},{' '}
                        {Math.abs(dest.lng).toFixed(2)}°{dest.lng < 0 ? 'W' : 'E'}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 12-Month Seasonal Breakdown (Countries) */}
        {isCountry && dest.months && (
          <div className="mt-8">
            <CountryMonthTabs countryName={dest.name} months={dest.months} />
          </div>
        )}

        {/* Linked Safaris */}
        {matchingTrips.length > 0 && (
          <section className="mt-10 border-t border-[rgba(43,41,38,0.12)] pt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-editorial text-[30px] font-light text-[#262421] sm:text-[36px]">
                Safaris featuring {dest.name}
              </h2>
              <Link
                href={`/safaris?country=${dest.country}`}
                className="tactile inline-flex items-center gap-1.5 text-[13.5px] text-[#B87352] hover:text-[#9F5F41]"
              >
                All {countryName} safaris
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="mt-6 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
              {matchingTrips.slice(0, 9).map((trip) => (
                <TripCard key={trip.id} trip={trip} variant="editorial" showCompare />
              ))}
            </div>
          </section>
        )}

        {/* Matching Stays, Lodges & Hotels */}
        {matchingStays.length > 0 && (
          <section className="mt-10 border-t border-[rgba(43,41,38,0.12)] pt-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-editorial text-[30px] font-light text-[#262421] sm:text-[36px]">
                {directStays.length > 0
                  ? `Lodges & Hotels in ${dest.name}`
                  : `Where to Stay in ${countryName}`}
              </h2>
              <Link
                href="/experiences?tab=stays"
                className="tactile inline-flex items-center gap-1.5 text-[13.5px] text-[#B87352] hover:text-[#9F5F41]"
              >
                <span>All stays &amp; hotels</span>
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {matchingStays.map((stay) => (
                <Link
                  key={stay.id}
                  href={`/experiences?tab=stays#${stay.id}`}
                  className="editorial-card hover-hairline group flex flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
                    <img
                      src={assetPath(stay.pic)}
                      alt={stay.name}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    {stay.region ? (
                      <div className="flex items-center gap-1 truncate text-[11.5px] font-light text-[#867E74]">
                        <MapPin size={11} className="shrink-0 text-[#B87352]" />
                        <span className="truncate">{stay.region}</span>
                      </div>
                    ) : null}
                    <h3 className="mt-1 font-editorial text-[22px] font-normal text-[#262421] group-hover:text-[#B87352]">
                      {stay.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[13px] font-light leading-relaxed text-[#5E5850]">
                      {stay.summary}
                    </p>
                    <div className="mt-auto flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] pt-3 text-[12.5px]">
                      <span className="text-[#867E74]">Stays &amp; Hotels</span>
                      <span className="inline-flex items-center gap-1 text-[#B87352]">
                        <span>View</span>
                        <ArrowRight size={12} />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Parks in Country / Nearby */}
        {countryParks.length > 0 && (
          <section className="mt-10 border-t border-[rgba(43,41,38,0.12)] pt-8">
            <h2 className="font-editorial text-[30px] font-light text-[#262421] sm:text-[36px]">
              {isCountry ? `Parks & Reserves in ${dest.name}` : `More reserves in ${countryName}`}
            </h2>
            <div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {countryParks.map((p) => (
                <Link
                  key={p.id}
                  href={`/destinations/${p.id}`}
                  className="editorial-card group flex items-center gap-4 border-b border-[rgba(43,41,38,0.1)] pb-5"
                >
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-[3px] bg-[#EAE4DA]">
                    <img
                      src={assetPath(p.pic)}
                      alt={p.name}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-editorial text-[21px] font-normal text-[#262421] group-hover:text-[#B87352]">
                      {p.name}
                    </div>
                    <div className="truncate text-[12.5px] font-light text-[#867E74]">
                      {p.region}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
