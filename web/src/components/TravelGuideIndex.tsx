import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react/dist/ssr'
import { AfricaIcon } from '@/components/AfricaIcon'
import { GUIDE_GROUPS, GUIDE_INTROS } from '@/lib/travelGuide'

export function TravelGuideIndex() {
  const hero = GUIDE_INTROS.guide

  return (
    <div className="mx-auto max-w-[1320px] px-5 pt-12 pb-24 sm:px-8 lg:px-10 lg:pt-16">
      {/* Split Hero */}
      <section className="grid items-center gap-8 border-b border-[rgba(43,41,38,0.12)] pb-14 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-6">
          <div className="text-[12px] font-medium tracking-[0.08em] uppercase text-[#8C4E31]">
            Travel guide
          </div>
          <h1 className="mt-3 font-editorial text-[42px] font-light leading-[1.06] text-[#262421] sm:text-[54px] lg:text-[58px]">
            {hero.title}
          </h1>
          <p className="mt-4 max-w-[50ch] text-[15.5px] font-light leading-[1.72] text-[#5E5850]">
            {hero.intro}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/map"
              className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-5 py-2.5 text-[13.5px] font-normal tracking-[0.02em] text-white hover:bg-[#9F5F41]"
            >
              <AfricaIcon size={15} />
              <span>Explore the map</span>
            </Link>
            <Link
              href="/plan"
              className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-5 py-2.5 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
            >
              <span>Plan your trip</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
            <img
              src={hero.heroPhoto}
              alt={hero.photoAlt}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Three Editorial Guide Groups */}
      <div className="mt-14 space-y-16">
        {GUIDE_GROUPS.map((group) => (
          <section key={group.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[rgba(43,41,38,0.12)] pb-3.5">
              <h2 className="font-editorial text-[30px] font-light leading-[1.12] text-[#262421] sm:text-[36px]">
                {group.title}
              </h2>
              <span className="tabular-nums text-[12.5px] font-light text-[#867E74]">
                {group.items.length} {group.items.length === 1 ? 'guide' : 'guides'}
              </span>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {group.items.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className="editorial-card hover-hairline group flex min-w-0 flex-col overflow-hidden rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8]"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAE4DA]">
                    <img
                      src={item.photo}
                      alt={item.photoAlt}
                      loading="lazy"
                      className="editorial-img h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-editorial text-[22px] font-normal leading-[1.2] text-[#262421] transition-colors group-hover:text-[#B87352]">
                        {item.title}
                      </h3>
                      <ArrowUpRight
                        size={16}
                        weight="light"
                        className="mt-1 shrink-0 text-[#867E74] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#B87352]"
                      />
                    </div>
                    <p className="mt-2 text-[13.5px] font-light leading-[1.64] text-[#5E5850]">
                      {item.summary}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Quiet Closing Invitation Band */}
      <section className="mt-20 flex flex-col items-start justify-between gap-6 rounded-[4px] border border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] p-7 sm:flex-row sm:items-center sm:p-10">
        <div className="max-w-[580px]">
          <div className="text-[12px] font-medium tracking-[0.08em] uppercase text-[#8C4E31]">
            Plan your trip
          </div>
          <h2 className="mt-2 font-editorial text-[30px] font-light leading-[1.15] text-[#262421] sm:text-[36px]">
            Ready to match seasons, flights and camps to your dates?
          </h2>
          <p className="mt-2 text-[14.5px] font-light leading-relaxed text-[#5E5850]">
            Share when you hope to travel and what you want to see. Our Nashivai specialists reply personally with a tailored route and written schedule.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Link
            href="/plan"
            className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-[#B87352] px-6 py-3 text-[13.5px] font-normal text-white hover:bg-[#9F5F41]"
          >
            <span>Plan your trip</span>
            <ArrowRight size={14} />
          </Link>
          <Link
            href="/contact"
            className="tactile inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC] px-5 py-3 text-[13.5px] font-normal text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
          >
            <span>Talk to Nashivai</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
