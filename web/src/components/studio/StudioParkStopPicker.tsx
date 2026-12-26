'use client'

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaretDown, Check, MagnifyingGlass, MapPin, Plus, X } from '@phosphor-icons/react'
import { getCountryFlagSrc, getCountryName } from '@/lib/africanCountries'
import { assetPath } from '@/lib/format'
import { buildRoutePointCatalog } from '@/lib/routeMaps'
import type { Destination, PicRef } from '@/lib/types'

interface StopOption {
  id: string
  name: string
  country: string
  region: string
  pic?: PicRef
  kind: 'reserve' | 'hub'
}

interface StudioParkStopPickerProps {
  values: string[]
  parks: Destination[]
  onChange: (stops: string[]) => void
  countryHint?: string
  label?: string
  placeholder?: string
  ariaLabel?: string
  className?: string
}

export function StudioParkStopPicker({
  values,
  parks,
  onChange,
  countryHint,
  label = 'Key Parks / Stops',
  placeholder = 'Search and select parks or stops...',
  ariaLabel = 'Select key parks and stops',
  className = '',
}: StudioParkStopPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({})
  const [openUp, setOpenUp] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const options = useMemo<StopOption[]>(() => {
    const list: StopOption[] = []
    const seenNames = new Set<string>()

    for (const p of parks) {
      const key = p.name.trim().toLowerCase()
      if (!key || seenNames.has(key)) continue
      seenNames.add(key)
      list.push({
        id: `park:${p.id}`,
        name: p.name.trim(),
        country: p.country,
        region: p.region || 'Safari Reserve',
        pic: p.pic,
        kind: 'reserve',
      })
    }

    const catalog = buildRoutePointCatalog(parks)
    for (const item of catalog) {
      if (item.kind === 'camp') continue
      const key = item.name.trim().toLowerCase()
      if (!key || seenNames.has(key)) continue
      seenNames.add(key)
      list.push({
        id: `pt:${item.key}`,
        name: item.name.trim(),
        country: item.country,
        region: item.region,
        kind: item.kind === 'hub' ? 'hub' : 'reserve',
      })
    }

    return list
  }, [parks])

  const optionByLowerName = useMemo(() => {
    const map = new Map<string, StopOption>()
    for (const opt of options) {
      map.set(opt.name.toLowerCase(), opt)
    }
    return map
  }, [options])

  const findDisplayOption = (stopName: string): StopOption | undefined => {
    const lower = stopName.trim().toLowerCase()
    const exact = optionByLowerName.get(lower)
    if (exact) return exact
    return options.find(
      (opt) =>
        opt.name.toLowerCase().startsWith(lower) ||
        lower.startsWith(opt.name.toLowerCase()),
    )
  }

  const selectedList = useMemo(() => {
    const out: string[] = []
    const seen = new Set<string>()
    for (const raw of values) {
      const clean = raw.trim()
      if (!clean) continue
      const lower = clean.toLowerCase()
      if (seen.has(lower)) continue
      seen.add(lower)
      out.push(clean)
    }
    return out
  }, [values])

  const selectedLowerSet = useMemo(
    () => new Set(selectedList.map((s) => s.toLowerCase())),
    [selectedList],
  )

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = options.filter((item) => {
      if (!q) return true
      const countryName = getCountryName(item.country)
      const hay = `${item.name} ${item.region} ${countryName}`.toLowerCase()
      return hay.includes(q)
    })

    if (countryHint) {
      const hint = countryHint.toLowerCase()
      const matching = filtered.filter((i) => i.country.toLowerCase() === hint)
      const others = filtered.filter((i) => i.country.toLowerCase() !== hint)
      const groups: { title: string; items: StopOption[] }[] = []
      if (matching.length > 0) {
        groups.push({ title: `${getCountryName(hint)} Parks & Hubs`, items: matching })
      }
      if (others.length > 0) {
        groups.push({ title: 'Other Countries', items: others })
      }
      return groups
    }

    const reserves = filtered.filter((i) => i.kind === 'reserve')
    const hubs = filtered.filter((i) => i.kind === 'hub')
    const groups: { title: string; items: StopOption[] }[] = []
    if (reserves.length > 0) groups.push({ title: 'Parks & Reserves', items: reserves })
    if (hubs.length > 0) groups.push({ title: 'Transit Hubs & Cities', items: hubs })
    return groups
  }, [options, query, countryHint])

  const trimmedQuery = query.trim()
  const canAddCustom =
    trimmedQuery.length >= 2 &&
    !optionByLowerName.has(trimmedQuery.toLowerCase()) &&
    !selectedLowerSet.has(trimmedQuery.toLowerCase())

  const updatePosition = () => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const estHeight = 360
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const flipUp = spaceBelow < estHeight && spaceAbove > spaceBelow
    const menuWidth = Math.max(rect.width, 320)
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

  const toggleStop = (name: string) => {
    const lower = name.toLowerCase()
    if (selectedLowerSet.has(lower)) {
      onChange(selectedList.filter((s) => s.toLowerCase() !== lower))
    } else {
      onChange([...selectedList, name])
    }
  }

  const addCustomStop = () => {
    if (!canAddCustom) return
    onChange([...selectedList, trimmedQuery])
    setQuery('')
  }

  const removeStop = (name: string) => {
    const lower = name.toLowerCase()
    onChange(selectedList.filter((s) => s.toLowerCase() !== lower))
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    if (canAddCustom) addCustomStop()
                  }
                }}
                placeholder="Search parks, reserves, cities..."
                className="h-8.5 w-full rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#F4F1EC]/75 pr-8 pl-8 text-[12.5px] font-normal text-[#1F1D1A] placeholder-[#6E665D] outline-none focus:border-[#B87352] focus:bg-[#FCFBF8]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear park search"
                  className="absolute top-1/2 right-4 -translate-y-1/2 p-0.5 text-[#635B52] hover:text-[#1F1D1A]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="no-scrollbar flex-1 overflow-y-auto p-1.5">
              {canAddCustom && (
                <button
                  type="button"
                  onClick={addCustomStop}
                  className="tactile mb-1.5 flex w-full items-center gap-2 rounded-[5px] border border-dashed border-[#B87352]/45 bg-[#B87352]/[0.06] px-2.5 py-2 text-left text-[12.5px] font-medium text-[#8C4E31] hover:bg-[#B87352]/[0.12]"
                >
                  <Plus size={13} weight="bold" className="shrink-0" />
                  <span className="truncate">Add custom stop &ldquo;{trimmedQuery}&rdquo;</span>
                </button>
              )}

              {grouped.length === 0 ? (
                <div className="px-3 py-6 text-center text-[12.5px] text-[#635B52]">
                  No mapped parks matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.title} className="mb-1.5 last:mb-0">
                    <div className="px-2 pt-1.5 pb-1 text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#635B52]">
                      {group.title}
                    </div>
                    <div className="space-y-0.5">
                      {group.items.map((item) => {
                        const active = selectedLowerSet.has(item.name.toLowerCase())
                        const flag = getCountryFlagSrc(item.country)
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleStop(item.name)}
                            className={`tactile flex w-full items-center gap-2.5 rounded-[5px] p-1.5 text-left transition-colors ${
                              active
                                ? 'bg-[#EAE4DA]/90 text-[#1F1D1A]'
                                : 'text-[#1F1D1A] hover:bg-[#F4F1EC]'
                            }`}
                          >
                            {item.pic ? (
                              <div className="h-8 w-11 shrink-0 overflow-hidden rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#EAE4DA]">
                                <img
                                  src={assetPath(item.pic)}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex h-8 w-11 shrink-0 items-center justify-center rounded-[3px] border border-[rgba(43,41,38,0.12)] bg-[#F4F1EC] text-[#B87352]">
                                <MapPin size={14} weight="fill" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-[13px] font-medium text-[#1F1D1A]">
                                {item.name}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#635B52]">
                                {flag && (
                                  <img
                                    src={flag}
                                    alt=""
                                    className="h-3 w-4 shrink-0 rounded-[1px] border border-black/10 object-cover"
                                  />
                                )}
                                <span className="truncate">
                                  {getCountryName(item.country)} · {item.region}
                                </span>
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

            <div className="flex items-center justify-between border-t border-[rgba(43,41,38,0.1)] bg-[#F4F1EC]/70 px-3 py-2 text-[12px]">
              <span className="text-[#635B52]">
                {selectedList.length} {selectedList.length === 1 ? 'stop' : 'stops'} selected
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="tactile rounded-[4px] bg-[#1D1C19] px-3 py-1 text-[12px] font-medium text-[#FCFBF8] hover:bg-[#35322E]"
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef} className={`space-y-2 ${className}`}>
      {label && <label className="block text-[12px] font-medium text-[#262421]">{label}</label>}

      {selectedList.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedList.map((stop) => {
            const matched = findDisplayOption(stop)
            const flag = matched ? getCountryFlagSrc(matched.country) : null
            return (
              <span
                key={stop}
                className="inline-flex max-w-full items-center gap-1.5 rounded-[4px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] py-1 pr-1.5 pl-1.5 text-[12px] font-medium text-[#1F1D1A]"
              >
                {matched?.pic ? (
                  <img
                    src={assetPath(matched.pic)}
                    alt=""
                    className="h-4.5 w-6 shrink-0 rounded-[2px] border border-black/10 object-cover"
                  />
                ) : flag ? (
                  <img
                    src={flag}
                    alt=""
                    className="h-3 w-4 shrink-0 rounded-[1px] border border-black/10 object-cover"
                  />
                ) : (
                  <MapPin size={12} className="shrink-0 text-[#B87352]" />
                )}
                <span className="truncate">{stop}</span>
                <button
                  type="button"
                  onClick={() => removeStop(stop)}
                  aria-label={`Remove ${stop}`}
                  title={`Remove ${stop}`}
                  className="tactile flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] text-[#635B52] hover:bg-[#B84A39]/10 hover:text-[#B84A39]"
                >
                  <X size={11} weight="bold" />
                </button>
              </span>
            )
          })}
        </div>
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
          <span>{placeholder}</span>
        </span>
        <CaretDown
          size={12}
          weight="bold"
          className={`shrink-0 text-[#635B52] transition-transform duration-150 ${
            open ? 'rotate-180 text-[#B87352]' : ''
          }`}
        />
      </button>

      {dropdown}
    </div>
  )
}
