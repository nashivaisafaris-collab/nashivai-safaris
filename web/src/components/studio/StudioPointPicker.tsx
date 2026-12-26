'use client'

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaretDown, Check, MagnifyingGlass, MapPin, X } from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import {
  resolvePointRaw,
  type RouteCatalogPoint,
  type RoutePointKind,
} from '@/lib/routeMaps'
import type { Destination } from '@/lib/types'

const KIND_LABELS: Record<RoutePointKind, string> = {
  hub: 'Transit Hubs & Airports',
  reserve: 'Mapped Reserves & Parks',
  camp: 'Mountain Trek Camps',
}

interface StudioPointPickerProps {
  value: string
  catalog: RouteCatalogPoint[]
  parks: Destination[]
  onChange: (key: string) => void
  placeholder?: string
  ariaLabel?: string
  allowClear?: boolean
  clearLabel?: string
  preferKind?: RoutePointKind
  countryHint?: string
  size?: 'sm' | 'md'
  className?: string
}

export function StudioPointPicker({
  value,
  catalog,
  parks,
  onChange,
  placeholder = 'Select mapped destination...',
  ariaLabel = 'Select destination point',
  allowClear = false,
  clearLabel = 'No separate starting hub',
  preferKind,
  countryHint,
  size = 'md',
  className = '',
}: StudioPointPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({})
  const [openUp, setOpenUp] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const selectedEntry = useMemo(() => {
    const clean = value.trim()
    if (!clean) return null
    const lower = clean.toLowerCase()
    const direct = catalog.find((c) => c.key.toLowerCase() === lower)
    if (direct) return direct
    const resolved = resolvePointRaw(clean, parks)
    if (!resolved) return null
    const byName = catalog.find(
      (c) =>
        c.key.toLowerCase() === resolved.key.toLowerCase() ||
        c.name.toLowerCase() === resolved.name.toLowerCase(),
    )
    if (byName) return byName
    return {
      key: resolved.key,
      name: resolved.name,
      country: 'tanzania',
      region: 'Mapped area',
      lat: resolved.lat,
      lng: resolved.lng,
      kind: 'reserve' as RoutePointKind,
    }
  }, [value, catalog, parks])

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = catalog.filter((item) => {
      if (!q) return true
      const countryName = getCountryName(item.country)
      const hay = `${item.name} ${item.key} ${item.region} ${countryName}`.toLowerCase()
      return hay.includes(q)
    })

    const order: RoutePointKind[] =
      preferKind === 'reserve'
        ? ['reserve', 'hub', 'camp']
        : preferKind === 'camp'
          ? ['camp', 'hub', 'reserve']
          : ['hub', 'reserve', 'camp']

    const hint = countryHint?.trim().toLowerCase() || ''
    if (hint) {
      const kindRank = (kind: RoutePointKind) => order.indexOf(kind)
      const matching = filtered
        .filter((i) => i.country.toLowerCase() === hint)
        .sort((a, b) => kindRank(a.kind) - kindRank(b.kind))
      const others = filtered.filter((i) => i.country.toLowerCase() !== hint)

      const groups: { id: string; label: string; items: RouteCatalogPoint[] }[] = []
      if (matching.length > 0) {
        groups.push({
          id: `recommended-${hint}`,
          label: `Recommended · ${getCountryName(hint)}`,
          items: matching,
        })
      }
      for (const kind of order) {
        const items = others.filter((i) => i.kind === kind)
        if (items.length > 0) {
          groups.push({
            id: `other-${kind}`,
            label: matching.length > 0 ? `Other ${KIND_LABELS[kind]}` : KIND_LABELS[kind],
            items,
          })
        }
      }
      return groups
    }

    return order
      .map((kind) => ({
        id: kind,
        label: KIND_LABELS[kind],
        items: filtered.filter((i) => i.kind === kind),
      }))
      .filter((g) => g.items.length > 0)
  }, [catalog, query, preferKind, countryHint])

  const updatePosition = () => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const estHeight = 320
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const flipUp = spaceBelow < estHeight && spaceAbove > spaceBelow
    const menuWidth = Math.max(rect.width, 280)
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
        ? { bottom: window.innerHeight - rect.top + 5 }
        : { top: rect.bottom + 5 }),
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

  const heightClass =
    size === 'sm' ? 'h-8 px-2.5 text-[12.5px]' : 'h-9 px-3 text-[13.5px]'

  const listbox =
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
            className="z-[135] flex max-h-[340px] flex-col overflow-hidden rounded-[6px] border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] shadow-[0_16px_40px_-8px_rgba(29,28,25,0.24)]"
          >
            <div className="relative border-b border-[rgba(43,41,38,0.1)] p-2">
              <MagnifyingGlass
                size={14}
                className="pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 text-[#635B52]"
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search parks, cities, airports…"
                className="h-8 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/70 pr-7 pl-8 text-[12.5px] font-normal text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 p-0.5 text-[#635B52] hover:text-[#1F1D1A]"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="no-scrollbar flex-1 overflow-y-auto p-1">
              {allowClear && !query && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('')
                    setQuery('')
                    setOpen(false)
                  }}
                  className={`tactile mb-1 flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[12.5px] ${
                    !value.trim()
                      ? 'bg-[#EAE4DA] font-medium text-[#1F1D1A]'
                      : 'text-[#635B52] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]'
                  }`}
                >
                  <span>{clearLabel}</span>
                  {!value.trim() && <Check size={13} weight="bold" className="text-[#B87352]" />}
                </button>
              )}

              {grouped.length === 0 ? (
                <div className="px-3 py-6 text-center text-[12.5px] text-[#635B52]">
                  No mapped places matched “{query}”.
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.id} className="mb-1.5 last:mb-0">
                    <div className="px-2.5 pt-1.5 pb-1 text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#635B52]">
                      {group.label}
                    </div>
                    {group.items.map((item) => {
                      const active =
                        selectedEntry?.key.toLowerCase() === item.key.toLowerCase()
                      const flag = getCountryFlagSrc(item.country)
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            onChange(item.key)
                            setQuery('')
                            setOpen(false)
                          }}
                          className={`tactile flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-1.5 text-left ${
                            active
                              ? 'bg-[#EAE4DA] text-[#1F1D1A]'
                              : 'text-[#1F1D1A] hover:bg-[#F4F1EC]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {flag ? (
                              <img
                                src={flag}
                                alt=""
                                className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                              />
                            ) : (
                              <MapPin size={13} className="shrink-0 text-[#B87352]" />
                            )}
                            <span className="min-w-0">
                              <span
                                className={`block truncate text-[13px] leading-tight ${
                                  active ? 'font-semibold' : 'font-medium'
                                }`}
                              >
                                {item.name}
                              </span>
                              <span className="block truncate text-[11px] font-normal text-[#635B52]">
                                {getCountryName(item.country)} · {item.region}
                              </span>
                            </span>
                          </span>
                          {active && (
                            <Check size={13} weight="bold" className="shrink-0 text-[#B87352]" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className={`relative ${className}`}>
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
        className={`tactile flex w-full items-center justify-between gap-2 rounded-[4px] border border-[rgba(43,41,38,0.2)] bg-[#FCFBF8] text-left font-normal text-[#1F1D1A] outline-none hover:border-[rgba(43,41,38,0.34)] focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15 ${heightClass}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selectedEntry ? (
            <>
              {getCountryFlagSrc(selectedEntry.country) ? (
                <img
                  src={getCountryFlagSrc(selectedEntry.country)!}
                  alt=""
                  className="h-3.5 w-5 shrink-0 rounded-[2px] border border-black/10 object-cover"
                />
              ) : (
                <MapPin size={13} className="shrink-0 text-[#B87352]" />
              )}
              <span className="truncate font-medium">{selectedEntry.name}</span>
            </>
          ) : (
            <span className="truncate text-[#6E665D]">{placeholder}</span>
          )}
        </span>
        <CaretDown
          size={12}
          weight="bold"
          className={`shrink-0 text-[#635B52] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#B87352]' : ''
          }`}
        />
      </button>

      {listbox}
    </div>
  )
}
