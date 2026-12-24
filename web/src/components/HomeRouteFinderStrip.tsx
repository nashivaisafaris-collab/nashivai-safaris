'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight } from '@phosphor-icons/react'
import type { Destination, Trip } from '@/lib/types'
import { AfricaIcon } from './AfricaIcon'
import { CustomSelect } from './CustomSelect'

const COUNTRY_ORDER = ['tanzania', 'kenya', 'rwanda', 'uganda', 'botswana', 'south-africa'] as const

const FLAG_CODE: Record<string, string> = {
  tanzania: 'tz',
  kenya: 'ke',
  rwanda: 'rw',
  uganda: 'ug',
  botswana: 'bw',
  'south-africa': 'za',
}

const GROUP_OPTIONS = [
  { value: '', label: 'Any group' },
  { value: 'Couple', label: 'Couple (2)' },
  { value: 'Family', label: 'Family' },
  { value: 'Friends', label: 'Friends' },
  { value: 'Solo', label: 'Solo traveller' },
  { value: 'Honeymoon', label: 'Honeymoon' },
  { value: 'Private Photographic Group', label: 'Small group (6+)' },
]

function getFlagSrc(countryId: string): string | null {
  const code = FLAG_CODE[countryId]
  return code ? `/assets/${code}.svg` : null
}

interface HomeRouteFinderStripProps {
  countries: Destination[]
  trips: Trip[]
}

export function HomeRouteFinderStrip({ countries, trips }: HomeRouteFinderStripProps) {
  const router = useRouter()
  const [selectedCountry, setSelectedCountry] = useState('tanzania')
  const [selectedStyle, setSelectedStyle] = useState('')
  const [selectedGroup, setSelectedGroup] = useState('')

  const orderedCountries = useMemo(() => {
    const rank = (id: string) => {
      const idx = COUNTRY_ORDER.indexOf(id as (typeof COUNTRY_ORDER)[number])
      return idx === -1 ? 99 : idx
    }
    return [...countries].sort((a, b) => rank(a.id) - rank(b.id))
  }, [countries])

  const availableStyles = useMemo(() => {
    const set = new Set<string>()
    trips.forEach((t) => {
      if (t.style) set.add(t.style)
    })
    return Array.from(set).sort()
  }, [trips])

  const matchingCount = useMemo(() => {
    return trips.filter((trip) => {
      if (selectedCountry && trip.country !== selectedCountry) return false
      if (selectedStyle && trip.style !== selectedStyle) return false
      return true
    }).length
  }, [trips, selectedCountry, selectedStyle])

  const findHref = useMemo(() => {
    const params = new URLSearchParams()
    if (selectedCountry) params.set('country', selectedCountry)
    if (selectedStyle) params.set('style', selectedStyle)
    if (selectedGroup) params.set('group', selectedGroup)
    const qs = params.toString()
    if (matchingCount === 0) {
      return qs ? `/plan?${qs}` : '/plan'
    }
    return qs ? `/safaris?${qs}` : '/safaris'
  }, [matchingCount, selectedCountry, selectedStyle, selectedGroup])

  const mapHref = selectedCountry ? `/map?country=${selectedCountry}` : '/map'

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    router.push(findHref)
  }

  return (
    <section
      aria-label="Safari finder"
      className="border-b border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
    >
      <div className="mx-auto max-w-[1320px] px-5 py-5 sm:px-8 lg:px-10 lg:py-6">
        <form
          onSubmit={handleSubmit}
          className="grid items-end gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-4"
        >
          <div className="min-w-0 lg:col-span-3">
            <span className="mb-1.5 block text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
              Country
            </span>
            <CustomSelect
              ariaLabel="Filter safaris by country"
              value={selectedCountry}
              onChange={setSelectedCountry}
              options={[
                { value: '', label: 'All 6 countries' },
                ...orderedCountries.map((c) => ({
                  value: c.id,
                  label: c.name,
                  flagSrc: getFlagSrc(c.id),
                })),
              ]}
            />
          </div>

          <div className="min-w-0 lg:col-span-3">
            <span className="mb-1.5 block text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
              Safari style
            </span>
            <CustomSelect
              ariaLabel="Filter safaris by style"
              value={selectedStyle}
              onChange={setSelectedStyle}
              options={[
                { value: '', label: 'All styles' },
                ...availableStyles.map((styleName) => ({
                  value: styleName,
                  label: styleName,
                })),
              ]}
            />
          </div>

          <div className="min-w-0 sm:col-span-2 lg:col-span-3">
            <span className="mb-1.5 block text-[11.5px] font-medium tracking-[0.03em] text-[#867E74]">
              Who&apos;s going
            </span>
            <CustomSelect
              ariaLabel="Select who is travelling"
              value={selectedGroup}
              onChange={setSelectedGroup}
              options={GROUP_OPTIONS}
            />
          </div>

          <div className="flex flex-col gap-2.5 sm:col-span-2 sm:flex-row sm:items-center lg:col-span-3 lg:justify-end">
            <button
              type="submit"
              className="tactile inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-4 text-[13.5px] font-normal text-white hover:bg-[#9F5F41] sm:w-auto sm:flex-1 lg:flex-initial"
            >
              <span>{matchingCount > 0 ? 'Find safaris' : 'Plan safari'}</span>
              <ArrowRight size={14} />
            </button>

            <Link
              href={mapHref}
              className="tactile inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-3.5 text-[13px] font-normal text-[#262421] hover:border-[rgba(43,41,38,0.34)] hover:bg-[#EAE4DA] sm:w-auto"
            >
              <AfricaIcon size={14} className="text-[#B87352]" />
              <span>Map</span>
            </Link>
          </div>
        </form>
      </div>
    </section>
  )
}
