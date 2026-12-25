'use client'

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CaretDown, Check } from '@phosphor-icons/react'

export interface SelectOption {
  value: string
  label: string
  flagSrc?: string | null
  dotClassName?: string
}

export function CustomSelect({
  value,
  options,
  onChange,
  ariaLabel,
  placeholder,
  className = '',
  triggerClassName = '',
  size = 'default',
  disabled = false,
  compactMobile = false,
  menuAlign = 'left',
}: {
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  placeholder?: string
  className?: string
  triggerClassName?: string
  size?: 'sm' | 'md' | 'default'
  disabled?: boolean
  compactMobile?: boolean
  menuAlign?: 'left' | 'center' | 'right'
}) {
  const [open, setOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({})
  const [openUp, setOpenUp] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((o) => o.value === value)

  const updatePosition = () => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const estHeight = Math.min(300, options.length * 36 + 12)
    const spaceBelow = window.innerHeight - rect.bottom - 12
    const spaceAbove = rect.top - 12
    const flipUp = spaceBelow < estHeight && spaceAbove > spaceBelow
    const menuWidth = Math.max(rect.width, size === 'sm' ? 148 : 180)
    const maxWidth = window.innerWidth - 16
    const clampedWidth = Math.min(menuWidth, maxWidth)

    let left = rect.left
    if (menuAlign === 'right') {
      left = rect.right - clampedWidth
    } else if (menuAlign === 'center') {
      left = rect.left + rect.width / 2 - clampedWidth / 2
    }
    left = Math.max(8, Math.min(left, window.innerWidth - clampedWidth - 8))

    const triggerFont = window.getComputedStyle(el).fontFamily

    setOpenUp(flipUp)
    setMenuStyle({
      position: 'fixed',
      left,
      minWidth: clampedWidth,
      maxWidth: Math.min(360, maxWidth),
      fontFamily: triggerFont,
      ...(flipUp
        ? { bottom: window.innerHeight - rect.top + 5 }
        : { top: rect.bottom + 5 }),
    })
  }

  const toggleOpen = () => {
    if (disabled) return
    if (!open) {
      updatePosition()
    }
    setOpen((p) => !p)
  }

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
  }, [open, options.length])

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
    const onViewportChange = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return
      }
      updatePosition()
    }
    document.addEventListener('mousedown', onOutside)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      document.removeEventListener('mousedown', onOutside)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open])

  const heightClass =
    size === 'sm'
      ? 'h-8 px-2.5 text-[12px] gap-1.5 rounded-[4px]'
      : size === 'md'
        ? 'h-9 px-3 text-[13.5px] gap-2 rounded-[4px]'
        : compactMobile
          ? 'h-10 gap-1 px-2 text-[12px] sm:gap-2 sm:px-3 sm:text-[13.5px] rounded-[3px]'
          : 'h-10 gap-2 px-3 text-[13.5px] rounded-[3px]'

  const listbox =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              ...menuStyle,
              transformOrigin: openUp ? 'bottom center' : 'top center',
            }}
            className="no-scrollbar z-[130] max-h-[300px] overflow-y-auto rounded-[6px] border border-[rgba(43,41,38,0.16)] bg-[#FCFBF8] p-1 shadow-[0_14px_34px_-8px_rgba(29,28,25,0.22)]"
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
                  className={`tactile flex w-full items-center justify-between gap-2 rounded-[4px] px-2.5 py-2 text-left text-[13px] ${
                    active
                      ? 'bg-[#EAE4DA] font-medium text-[#1F1D1A]'
                      : 'font-normal text-[#46403A] hover:bg-[#F4F1EC] hover:text-[#1F1D1A]'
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
                    {opt.dotClassName ? (
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClassName}`}
                      />
                    ) : null}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {active ? <Check size={13} weight="bold" className="shrink-0 text-[#B87352]" /> : null}
                </button>
              )
            })}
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
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={toggleOpen}
        className={`tactile flex w-full items-center justify-between border border-[rgba(43,41,38,0.18)] bg-[#FCFBF8] text-left font-normal text-[#1F1D1A] outline-none hover:border-[rgba(43,41,38,0.34)] focus:border-[#B87352] focus:ring-2 focus:ring-[#B87352]/15 disabled:opacity-55 ${heightClass} ${triggerClassName}`}
      >
        <span
          className={`flex min-w-0 items-center ${
            compactMobile ? 'gap-1.5 sm:gap-2' : 'gap-2'
          }`}
        >
          {selected?.flagSrc ? (
            <img
              src={selected.flagSrc}
              alt=""
              className={`shrink-0 rounded-[2px] border border-black/10 object-cover ${
                compactMobile ? 'h-3 w-4 sm:h-3.5 sm:w-5' : 'h-3.5 w-5'
              }`}
            />
          ) : null}
          {selected?.dotClassName ? (
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${selected.dotClassName}`}
            />
          ) : null}
          <span className={`truncate ${!selected ? 'text-[#6E665D]' : ''}`}>
            {selected?.label ?? placeholder ?? ''}
          </span>
        </span>
        <CaretDown
          size={size === 'sm' ? 12 : 13}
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
