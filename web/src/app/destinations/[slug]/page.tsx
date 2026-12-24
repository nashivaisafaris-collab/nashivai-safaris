import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react/dist/ssr'
import { AfricaIcon } from '@/components/AfricaIcon'
import { CountryMonthTabs } from '@/components/CountryMonthTabs'
import { TripCard } from '@/components/TripCard'
import { COUNTRY_NAMES } from '@/lib/africaMap'
import { assetPath, flagPath } from '@/lib/format'
import { getCatalogue, getDestinationBySlug } from '@/lib/store'

export const dynamic = 'force-dynamic'

const FLAG_CODE: Record<string, string> = {
  tanzania: 'tz',
  kenya: 'ke',
  rwanda: 'rw',
  uganda: 'ug',
  botswana: 'bw',
  'south-africa': 'za',
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const dest = getDestinationBySlug(slug)
  if (!dest) notFound()

  const { trips, parks } = getCatalogue()
  const isCountry = Array.isArray(dest.months) && dest.months.length > 0
  const countryName = COUNTRY_NAMES[dest.country] || dest.country
  const flag = flagPath(dest.flag || FLAG_CODE[dest.country])

  const countryParks = isCountry
    ? parks.filter((p) => p.country === dest.id)
    : parks.filter((p) => p.country === dest.country && p.id !== dest.id).slice(0, 6)

  const matchingTrips = isCountry
    ? trips.filter((t) => t.country === dest.id)
    : dest.linkedTrips.length > 0
      ? trips.filter((t) => dest.linkedTrips.includes(t.id))
      : trips.filter((t) => t.country === dest.country).slice(0, 6)

  return (
    <div className="bg-[#F4F1EC] pb-24 text-[#262421]">
      {/* Framed Editorial Split Hero: Native 16:10 Photography with Zero Awkward Cropping */}
      <section className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]">
        <div className="mx-auto max-w-[1320px] px-5 pt-7 pb-10 sm:px-8 lg:px-10 lg:pt-10 lg:pb-14">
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

      <div className="mx-auto max-w-[1320px] px-5 pt-10 sm:px-8 lg:px-10 lg:pt-14">
        {/* Specialist Field Notes + Quick Facts */}
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-8">
            {dest.notes && (
              <div className="rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-6 sm:p-7">
                <div className="text-[11.5px] font-medium tracking-[0.06em] uppercase text-[#8C4E31]">
                  From our guides
                </div>
                <p className="mt-2.5 text-[15px] font-light leading-[1.8] text-[#262421]/90">
                  {dest.notes}
                </p>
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
          <div className="mt-12">
            <CountryMonthTabs countryName={dest.name} months={dest.months} />
          </div>
        )}

        {/* Linked Safaris */}
        {matchingTrips.length > 0 && (
          <section className="mt-16 border-t border-[rgba(43,41,38,0.12)] pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-editorial text-[32px] font-light text-[#262421] sm:text-[40px]">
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
            <div className="mt-8 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-10">
              {matchingTrips.slice(0, 9).map((trip) => (
                <TripCard key={trip.id} trip={trip} variant="editorial" showCompare />
              ))}
            </div>
          </section>
        )}

        {/* Parks in Country / Nearby */}
        {countryParks.length > 0 && (
          <section className="mt-16 border-t border-[rgba(43,41,38,0.12)] pt-12">
            <h2 className="font-editorial text-[32px] font-light text-[#262421] sm:text-[38px]">
              {isCountry ? `Parks & Reserves in ${dest.name}` : `More reserves in ${countryName}`}
            </h2>
            <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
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
