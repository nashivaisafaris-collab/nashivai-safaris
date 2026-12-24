'use client'

import React, { useEffect, useRef, useState } from 'react'
import { CaretDown, Check } from '@phosphor-icons/react'

export interface SelectOption {
  value: string
  label: string
  flagSrc?: string | null
}

export function CustomSelect({
  value,
  options,
  onChange,
  ariaLabel,
  className = '',
}: {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((o) => o.value === value)

  function toggleOpen() {
    if (!open && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect()
      const estHeight = Math.min(340, options.length * 38 + 16)
      const spaceBelow = window.innerHeight - rect.bottom - 12
      const spaceAbove = rect.top - 12
      setOpenUp(spaceBelow < estHeight && spaceAbove > spaceBelow)
    }
    setOpen((p) => !p)
  }

  useEffect(() => {
    if (!open) return
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={toggleOpen}
        className="tactile flex h-10 w-full items-center justify-between gap-2 rounded-[3px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] px-3 text-left text-[13.5px] font-light text-[#262421] outline-none hover:border-[rgba(43,41,38,0.3)] focus:border-[#B87352]"
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.flagSrc ? (
            <img
              src={selected.flagSrc}
              alt=""
              className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
            />
          ) : null}
          <span className="truncate">{selected?.label}</span>
        </span>
        <CaretDown
          size={13}
          className={`shrink-0 text-[#867E74] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#B87352]' : ''
          }`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          style={{ transformOrigin: openUp ? 'bottom center' : 'top center' }}
          className={`no-scrollbar absolute right-0 left-0 z-50 max-h-[340px] min-w-[180px] overflow-y-auto rounded-[4px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-1 shadow-[0_14px_32px_-12px_rgba(38,36,33,0.22)] ${
            openUp ? 'bottom-[calc(100%+5px)]' : 'top-[calc(100%+5px)]'
          }`}
        >
          {options.map((opt) => {
            const active = opt.value === value
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(opt.value)
                  setOpen(false)
                }}
                className={`tactile flex w-full items-center justify-between gap-2 rounded-[3px] px-2.5 py-2 text-left text-[13px] ${
                  active
                    ? 'bg-[#EAE4DA] font-medium text-[#262421]'
                    : 'font-light text-[#5E5850] hover:bg-[#F4F1EC] hover:text-[#262421]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {opt.flagSrc ? (
                    <img
                      src={opt.flagSrc}
                      alt=""
                      className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                    />
                  ) : null}
                  <span className="truncate">{opt.label}</span>
                </span>
                {active ? <Check size={13} className="shrink-0 text-[#B87352]" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
