'use client'

import { useState } from 'react'
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react'
import type { Review } from '@/lib/types'

export function HomeGuestVoices({ reviews }: { reviews: Review[] }) {
  const [index, setIndex] = useState(0)

  if (reviews.length === 0) return null

  const current = reviews[index % reviews.length]
  const prev = () => setIndex((i) => (i - 1 + reviews.length) % reviews.length)
  const next = () => setIndex((i) => (i + 1) % reviews.length)

  return (
    <div className="mx-auto max-w-[920px] text-center">
      <div className="text-[12.5px] font-light tracking-[0.04em] text-[#867E74]">
        Words from recent travellers
      </div>

      <blockquote className="mt-4">
        <p className="pb-1 font-editorial text-[24px] font-light italic leading-[1.32] text-[#262421] sm:text-[32px] lg:text-[36px]">
          <span aria-hidden="true">“</span>
          <span>{current.quote}</span>
          <span aria-hidden="true">”</span>
        </p>

        <footer className="mt-4 text-[14px] font-light text-[#5E5850]">
          <span className="font-normal text-[#262421]">{current.guestName}</span>
          {current.country && (
            <>
              <span aria-hidden="true"> · </span>
              <span>{current.country}</span>
            </>
          )}
          {current.tripTitle && (
            <span className="mt-1 block text-[13px] text-[#867E74]">
              <span>{current.tripTitle}</span>
              {current.travelDate ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{current.travelDate}</span>
                </>
              ) : null}
            </span>
          )}
        </footer>
      </blockquote>

      {reviews.length > 1 && (
        <div className="mt-5 flex items-center justify-center gap-5">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous guest note"
            className="tactile flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(43,41,38,0.16)] text-[#5E5850] hover:border-[rgba(43,41,38,0.34)] hover:text-[#262421]"
          >
            <ArrowLeft size={15} weight="light" />
          </button>

          <div className="flex items-center gap-2">
            {reviews.slice(0, 6).map((rev, idx) => {
              const active = idx === index
              return (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => setIndex(idx)}
                  aria-label={`Read note from ${rev.guestName}`}
                  className={`h-1.5 rounded-full transition-[width,background-color] duration-240 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                    active ? 'w-6 bg-[#B87352]' : 'w-1.5 bg-[rgba(43,41,38,0.22)] hover:bg-[rgba(43,41,38,0.45)]'
                  }`}
                />
              )
            })}
          </div>

          <button
            type="button"
            onClick={next}
            aria-label="Next guest note"
            className="tactile flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(43,41,38,0.16)] text-[#5E5850] hover:border-[rgba(43,41,38,0.34)] hover:text-[#262421]"
          >
            <ArrowRight size={15} weight="light" />
          </button>
        </div>
      )}
    </div>
  )
}
