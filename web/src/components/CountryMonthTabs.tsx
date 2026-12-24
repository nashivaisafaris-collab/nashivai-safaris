'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from '@phosphor-icons/react'
import { MONTH_FULL, MONTH_SHORT, seasonToneClasses } from '@/lib/format'
import type { MonthSeason } from '@/lib/types'

export function CountryMonthTabs({
  countryName,
  months,
}: {
  countryName: string
  months: MonthSeason[]
}) {
  const [idx, setIdx] = useState(() => new Date().getMonth())
  const current = months[idx] || months[0]
  if (!current) return null
  const tone = seasonToneClasses(current.tone)

  return (
    <section className="rounded-[3px] bg-[#EAE4DA] p-6 sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-editorial text-[30px] font-light text-[#262421] sm:text-[34px]">
          When to visit {countryName}
        </h2>
        <span
          className={`rounded-[2px] border px-2.5 py-0.5 text-[12px] font-normal ${tone.bg} ${tone.border} ${tone.text}`}
        >
          {MONTH_FULL[idx]} · {current.tag}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-12">
        {months.map((m, mIdx) => {
          const mTone = seasonToneClasses(m.tone)
          const active = mIdx === idx
          return (
            <button
              key={mIdx}
              type="button"
              onClick={() => setIdx(mIdx)}
              className={`tactile flex flex-col items-center rounded-[2px] border px-2 py-2 ${
                active
                  ? 'border-[#B87352] bg-[#B87352] text-white'
                  : `${mTone.bg} ${mTone.border} ${mTone.text} hover:border-[rgba(43,41,38,0.28)]`
              }`}
            >
              <span className="text-[12px] font-normal">{MONTH_SHORT[mIdx]}</span>
              <span className="mt-0.5 truncate text-[10px] font-light opacity-90">{m.tag}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 border-t border-[rgba(43,41,38,0.12)] pt-6 sm:grid-cols-12">
        <div className="min-w-0 sm:col-span-8">
          <h3 className="font-editorial text-[26px] font-light text-[#262421]">
            {current.heading}
          </h3>
          <p className="mt-2 text-[14.5px] font-light leading-[1.7] text-[#5E5850]">
            {current.tip}
          </p>
          {current.description && (
            <p className="mt-2 text-[13.5px] font-light leading-relaxed text-[#867E74]">
              {current.description}
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-3 sm:col-span-4 sm:items-end">
          <div className="text-[12px] font-light text-[#867E74]">
            Suggested safaris for {MONTH_FULL[idx]}
          </div>
          <div className="flex flex-wrap gap-2">
            {current.routes.map((code) => (
              <Link
                key={code}
                href={`/safaris/${code}`}
                className="tactile inline-flex items-center gap-1.5 rounded-[3px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] px-3 py-1.5 text-[12.5px] text-[#262421] hover:border-[#B87352] hover:text-[#B87352]"
              >
                Route {code}
                <ArrowRight size={11} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
