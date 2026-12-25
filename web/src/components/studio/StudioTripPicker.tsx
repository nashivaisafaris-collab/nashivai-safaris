'use client'

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaretDown, Check, MagnifyingGlass, Plus, X } from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { assetPath, formatUsd } from '@/lib/format'
import type { Trip } from '@/lib/types'

interface BaseProps {
  trips: Trip[]
  label?: string
  placeholder?: string
  ariaLabel?: string
  countryHint?: string
  emptyMessage?: string
  className?: string
}

interface MultiProps extends BaseProps {
  mode?: 'multi'
  values: string[]
  onChange: (codes: string[]) => void
  value?: never
  allowClear?: never
}

interface SingleProps extends BaseProps {
  mode: 'single'
  value: string
  onChange: (code: string) => void
  values?: never
  allowClear?: boolean
}

export type StudioTripPickerProps = MultiProps | SingleProps

export function StudioTripPicker(props: StudioTripPickerProps) {
  const {
    trips,
    label,
    placeholder,
    ariaLabel = 'Select safari route',
    countryHint,
    emptyMessage = 'No safaris selected yet.',
    className = '',
  } = props
  const isSingle = props.mode === 'single'

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({})
  const [openUp, setOpenUp] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const tripByCode = useMemo(() => {
    const map = new Map<string, Trip>()
    for (const t of trips) map.set(t.id.toUpperCase(), t)
    return map
  }, [trips])

  const selectedCodes = useMemo(() => {
    if (isSingle) {
      const c = (props.value || '').trim().toUpperCase()
      return c ? [c] : []
    }
    return Array.from(
      new Set((props.values || []).map((c) => c.trim().toUpperCase()).filter(Boolean)),
    )
  }, [isSingle, props.value, props.values])

  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes])

  const selectedTripSingle = isSingle && selectedCodes[0] ? tripByCode.get(selectedCodes[0]) : undefined

  const groupedTrips = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = trips.filter((t) => {
      if (!q) return true
      const countryName = getCountryName(t.country)
      const hay = `${t.id} ${t.title} ${countryName} ${t.style} ${t.stops.join(' ')}`.toLowerCase()
      return hay.includes(q)
    })

    if (countryHint) {
      const hint = countryHint.toLowerCase()
      const matching = filtered.filter((t) => t.country.toLowerCase() === hint)
      const others = filtered.filter((t) => t.country.toLowerCase() !== hint)
      const groups: { title: string; items: Trip[] }[] = []
      if (matching.length > 0) {
        groups.push({ title: `${getCountryName(hint)} Safaris`, items: matching })
      }
      if (others.length > 0) {
        groups.push({ title: 'Other Countries', items: others })
      }
      return groups
    }

    return filtered.length > 0 ? [{ title: '', items: filtered }] : []
  }, [trips, query, countryHint])

  const updatePosition = () => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const estHeight = 360
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const flipUp = spaceBelow < estHeight && spaceAbove > spaceBelow
    const menuWidth = Math.max(rect.width, 340)
    const maxWidth = window.innerWidth - 16
    const clampedWidth = Math.min(menuWidth, maxWidth)
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - clampedWidth - 8))
    const triggerFont = window.getComputedStyle(el).fontFamily

    setOpenUp(flipUp)
    setMenuStyle({
      position: 'fixed',
      left,
      width: clampedWidth,
      fontFamily: triggerFont,
      ...(flipUp
        ? { bottom: window.innerHeight - rect.top + 6 }
        : { top: rect.bottom + 6 }),
    })
  }

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    const onViewport = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return
      updatePosition()
    }
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onViewport)
    window.addEventListener('scroll', onViewport, true)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onViewport)
      window.removeEventListener('scroll', onViewport, true)
    }
  }, [open])

  const handleToggleCode = (code: string) => {
    const upper = code.toUpperCase()
    if (isSingle) {
      props.onChange(upper)
      setQuery('')
      setOpen(false)
      return
    }
    if (selectedSet.has(upper)) {
      props.onChange(selectedCodes.filter((c) => c !== upper))
    } else {
      props.onChange([...selectedCodes, upper])
    }
  }

  const handleRemoveMulti = (code: string) => {
    if (isSingle) return
    props.onChange(selectedCodes.filter((c) => c !== code.toUpperCase()))
  }

  const dropdown =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="dialog"
            aria-label={ariaLabel}
            style={{
              ...menuStyle,
              transformOrigin: openUp ? 'bottom center' : 'top center',
            }}
            className="z-[140] flex max-h-[380px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] shadow-[0_18px_44px_-8px_rgba(29,28,25,0.26)]"
          >
            <div className="relative border-b border-[rgba(43,41,38,0.1)] p-2.5">
              <MagnifyingGlass
                size={14}
                className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-[#635B52]"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search safaris by code, name, or park…"
                className="h-8.5 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/75 pr-8 pl-8 text-[12.5px] font-normal text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear safari search"
                  className="absolute top-1/2 right-4 -translate-y-1/2 p-0.5 text-[#635B52] hover:text-[#1F1D1A]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="no-scrollbar flex-1 overflow-y-auto p-1.5">
              {isSingle && props.allowClear && !query && (
                <button
                  type="button"
                  onClick={() => {
                    props.onChange('')
                    setQuery('')
                    setOpen(false)
                  }}
                  className={`tactile mb-1 flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[12.5px] ${
                    !selectedCodes[0]
                      ? 'bg-[#EAE4DA] font-medium text-[#1F1D1A]'
                      : 'text-[#635B52] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]'
                  }`}
                >
                  <span>None selected</span>
                  {!selectedCodes[0] && <Check size={13} weight="bold" className="text-[#B87352]" />}
                </button>
              )}

              {groupedTrips.length === 0 ? (
                <div className="px-3 py-6 text-center text-[12.5px] text-[#635B52]">
                  No safaris matched “{query}”.
                </div>
              ) : (
                groupedTrips.map((group) => (
                  <div key={group.title || 'all'} className="mb-1.5 last:mb-0">
                    {group.title && (
                      <div className="px-2 pt-1.5 pb-1 text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#635B52]">
                        {group.title}
                      </div>
                    )}
                    <div className="space-y-0.5">
                      {group.items.map((t) => {
                        const active = selectedSet.has(t.id.toUpperCase())
                        const flag = getCountryFlagSrc(t.country)
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => handleToggleCode(t.id)}
                            className={`tactile flex w-full items-center gap-2.5 rounded-[5px] p-1.5 text-left transition-colors ${
                              active
                                ? 'bg-[#EAE4DA]/90 text-[#1F1D1A]'
                                : 'text-[#1F1D1A] hover:bg-[#F4F1EC]'
                            }`}
                          >
                            <div className="h-10 w-14 shrink-0 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
                              <img
                                src={assetPath(t.pic)}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="shrink-0 rounded-[3px] bg-[#FCFBF8] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#8C4E31] ring-1 ring-[rgba(43,41,38,0.14)]">
                                  {t.id}
                                </span>
                                <span className="truncate text-[13px] font-medium text-[#1F1D1A]">
                                  {t.title}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#635B52]">
                                {flag && (
                                  <img
                                    src={flag}
                                    alt=""
                                    className="h-3 w-4 shrink-0 rounded-[1px] border border-black/10 object-cover"
                                  />
                                )}
                                <span className="truncate">{getCountryName(t.country)}</span>
                                <span>·</span>
                                <span className="tabular-nums">{t.days}d</span>
                                {t.fromPrice ? (
                                  <>
                                    <span>·</span>
                                    <span className="tabular-nums">{formatUsd(t.fromPrice)}</span>
                                  </>
                                ) : null}
                                {t.status !== 'published' && (
                                  <span className="rounded-[2px] bg-[#EAE4DA] px-1 text-[10px] uppercase">
                                    {t.status}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                active
                                  ? 'border-[#B87352] bg-[#B87352] text-white'
                                  : 'border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] text-transparent'
                              }`}
                            >
                              <Check size={11} weight="bold" />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {!isSingle && (
              <div className="flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 px-3 py-2 text-[12px]">
                <span className="text-[#635B52]">
                  {selectedCodes.length} {selectedCodes.length === 1 ? 'safari' : 'safaris'} selected
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="tactile rounded-[4px] bg-[#1D1C19] px-3 py-1 text-[12px] font-medium text-[#FCFBF8] hover:bg-[#35322E]"
                >
                  Done
                </button>
              </div>
            )}
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className={`space-y-2 ${className}`}>
      {label && <label className="block text-[12.5px] font-medium text-[#1F1D1A]">{label}</label>}

      {isSingle ? (
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          onClick={() => {
            if (!open) updatePosition()
            setOpen((p) => !p)
          }}
          className="tactile flex w-full items-center justify-between gap-2.5 rounded-[5px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] p-1.5 pr-3 text-left outline-none hover:border-[rgba(43,41,38,0.34)] focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15"
        >
          {selectedTripSingle ? (
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="h-9 w-12 shrink-0 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
                <img
                  src={assetPath(selectedTripSingle.pic)}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5">
                  <span className="rounded-[3px] bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#8C4E31]">
                    {selectedTripSingle.id}
                  </span>
                  <span className="truncate text-[13px] font-medium text-[#1F1D1A]">
                    {selectedTripSingle.title}
                  </span>
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#635B52]">
                  {getCountryFlagSrc(selectedTripSingle.country) && (
                    <img
                      src={getCountryFlagSrc(selectedTripSingle.country)!}
                      alt=""
                      className="h-3 w-4 shrink-0 rounded-[1px] border border-black/10 object-cover"
                    />
                  )}
                  <span>{getCountryName(selectedTripSingle.country)}</span>
                  <span>·</span>
                  <span>{selectedTripSingle.days}d</span>
                </span>
              </span>
            </span>
          ) : (
            <span className="px-1.5 py-1.5 text-[13px] text-[#6E665D]">
              {placeholder || 'Select a safari…'}
            </span>
          )}
          <CaretDown
            size={13}
            weight="bold"
            className={`shrink-0 text-[#635B52] transition-transform duration-150 ${
              open ? 'rotate-180 text-[#B87352]' : ''
            }`}
          />
        </button>
      ) : (
        <>
          {selectedCodes.length > 0 ? (
            <div className="space-y-1.5">
              {selectedCodes.map((code) => {
                const trip = tripByCode.get(code)
                const flag = trip ? getCountryFlagSrc(trip.country) : null
                return (
                  <div
                    key={code}
                    className="flex items-center gap-2.5 rounded-[5px] border border-[rgba(43,41,38,0.14)] bg-[#FCFBF8] p-1.5 pr-2"
                  >
                    <div className="h-9 w-12 shrink-0 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.1)] bg-[#EAE4DA]">
                      {trip ? (
                        <img
                          src={assetPath(trip.pic)}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[#635B52]">
                          {code}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="shrink-0 rounded-[3px] bg-[#F4F1EC] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#8C4E31]">
                          {code}
                        </span>
                        <span className="truncate text-[12.5px] font-medium text-[#1F1D1A]">
                          {trip ? trip.title : 'Unlinked safari code'}
                        </span>
                      </div>
                      {trip && (
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#635B52]">
                          {flag && (
                            <img
                              src={flag}
                              alt=""
                              className="h-2.5 w-3.5 shrink-0 rounded-[1px] border border-black/10 object-cover"
                            />
                          )}
                          <span>{getCountryName(trip.country)}</span>
                          <span>·</span>
                          <span className="tabular-nums">{trip.days}d</span>
                          {trip.fromPrice ? (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">{formatUsd(trip.fromPrice)}</span>
                            </>
                          ) : null}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMulti(code)}
                      aria-label={`Remove ${code}`}
                      title={`Remove ${code}`}
                      className="tactile flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] text-[#635B52] hover:bg-[#B84A39]/10 hover:text-[#B84A39]"
                    >
                      <X size={14} weight="bold" />
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="rounded-[4px] border border-dashed border-[rgba(43,41,38,0.18)] bg-[#F4F1EC]/40 px-3 py-2 text-[12px] text-[#635B52]">
              {emptyMessage}
            </p>
          )}

          <button
            ref={triggerRef}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-label={ariaLabel}
            onClick={() => {
              if (!open) updatePosition()
              setOpen((p) => !p)
            }}
            className="tactile flex h-9 w-full items-center justify-between gap-2 rounded-[4px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] px-3 text-left text-[12.5px] font-medium text-[#1F1D1A] outline-none hover:border-[#B87352] focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15"
          >
            <span className="inline-flex items-center gap-1.5 text-[#5E5850]">
              <Plus size={13} weight="bold" className="text-[#B87352]" />
              <span>{placeholder || 'Add or search safari routes…'}</span>
            </span>
            <CaretDown
              size={12}
              weight="bold"
              className={`shrink-0 text-[#635B52] transition-transform duration-150 ${
                open ? 'rotate-180 text-[#B87352]' : ''
              }`}
            />
          </button>
        </>
      )}

      {dropdown}
    </div>
  )
}
