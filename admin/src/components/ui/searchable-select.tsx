"use client"

import * as React from "react"
import { Check, ChevronDown, Plus, Search, X } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useInsideSheet } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export interface SelectOption {
  value: string
  label: string
  hint?: string
  keywords?: string
  icon?: React.ReactNode
}

interface SearchableSelectProps {
  value: string
  onValueChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  leadingIcon?: React.ReactNode
  searchable?: boolean
  allowCustom?: boolean
  disabled?: boolean
  size?: "sm" | "default"
  className?: string
  contentClassName?: string
  "aria-label"?: string
}

export function SearchableSelect({
  value,
  onValueChange,
  options,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyText = "No matches",
  leadingIcon,
  searchable,
  allowCustom = false,
  disabled = false,
  size = "default",
  className,
  contentClassName,
  "aria-label": ariaLabel,
}: SearchableSelectProps) {
  const insideSheet = useInsideSheet()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [activeIndex, setActiveIndex] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)

  const showSearch = searchable ?? (options.length >= 6 || allowCustom)

  const selected = React.useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value],
  )

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((opt) =>
      `${opt.label} ${opt.hint || ""} ${opt.keywords || ""} ${opt.value}`
        .toLowerCase()
        .includes(q),
    )
  }, [options, query])

  const customCandidate = React.useMemo(() => {
    if (!allowCustom) return ""
    const clean = query.trim()
    if (!clean) return ""
    const exact = options.some(
      (opt) => opt.value.toLowerCase() === clean.toLowerCase() || opt.label.toLowerCase() === clean.toLowerCase(),
    )
    return exact ? "" : clean
  }, [allowCustom, options, query])

  const totalItems = filtered.length + (customCandidate ? 1 : 0)

  React.useEffect(() => {
    if (!open) {
      setQuery("")
      return
    }
    const idx = options.findIndex((o) => o.value === value)
    setActiveIndex(idx >= 0 ? idx : 0)
    if (showSearch) {
      const raf = requestAnimationFrame(() => inputRef.current?.focus())
      return () => cancelAnimationFrame(raf)
    }
  }, [open, showSearch, options, value])

  React.useEffect(() => {
    setActiveIndex(0)
  }, [query])

  React.useEffect(() => {
    if (!open) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-opt-idx="${activeIndex}"]`)
    el?.scrollIntoView({ block: "nearest" })
  }, [activeIndex, open])

  function commit(nextValue: string) {
    onValueChange(nextValue)
    setOpen(false)
    setQuery("")
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      if (totalItems > 0) setActiveIndex((i) => (i + 1) % totalItems)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      if (totalItems > 0) setActiveIndex((i) => (i - 1 + totalItems) % totalItems)
    } else if (e.key === "Home") {
      e.preventDefault()
      setActiveIndex(0)
    } else if (e.key === "End") {
      e.preventDefault()
      if (totalItems > 0) setActiveIndex(totalItems - 1)
    } else if (e.key === "Enter") {
      e.preventDefault()
      if (activeIndex < filtered.length) {
        commit(filtered[activeIndex].value)
      } else if (customCandidate) {
        commit(customCandidate)
      }
    } else if (e.key === "Escape") {
      e.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen} modal={insideSheet}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "studio-select-trigger group flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-sm text-foreground shadow-xs outline-none transition-[border-color,box-shadow,background-color] duration-150 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30",
            size === "sm" ? "h-8 px-2.5 text-xs" : "h-9",
            className,
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {leadingIcon && <span className="shrink-0 text-muted-foreground">{leadingIcon}</span>}
            {selected?.icon && <span className="shrink-0">{selected.icon}</span>}
            <span className={cn("truncate", !selected && !value && "text-muted-foreground")}>
              {selected ? selected.label : value || placeholder}
            </span>
          </span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 text-muted-foreground/80 transition-transform duration-150 ease-out",
              open && "rotate-180",
            )}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className={cn(
          "w-(--radix-popover-trigger-width) min-w-[13rem] max-w-[calc(100vw-2rem)] overflow-hidden p-0",
          contentClassName,
        )}
        onKeyDown={handleKeyDown}
        onOpenAutoFocus={(e) => {
          if (showSearch) {
            e.preventDefault()
            inputRef.current?.focus()
          }
        }}
      >
        {showSearch && (
          <div className="flex items-center gap-2 border-b border-border/80 px-2.5 py-2">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
              aria-label={searchPlaceholder}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("")
                  inputRef.current?.focus()
                }}
                aria-label="Clear search"
                className="rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            )}
          </div>
        )}

        <div
          ref={listRef}
          role="listbox"
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          className="max-h-60 overflow-y-auto p-1"
        >
          {totalItems === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-muted-foreground">{emptyText}</div>
          ) : (
            <>
              {filtered.map((opt, idx) => {
                const isSelected = opt.value === value
                const isActive = idx === activeIndex
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-opt-idx={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => commit(opt.value)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs outline-none",
                      isActive ? "bg-accent text-accent-foreground" : "text-foreground",
                      isSelected && "font-semibold",
                    )}
                  >
                    {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                    <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                    {opt.hint && (
                      <span className="shrink-0 text-[11px] font-normal text-muted-foreground">
                        {opt.hint}
                      </span>
                    )}
                    <Check
                      className={cn(
                        "size-3.5 shrink-0 text-primary",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                  </button>
                )
              })}

              {customCandidate && (
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  data-opt-idx={filtered.length}
                  onMouseEnter={() => setActiveIndex(filtered.length)}
                  onClick={() => commit(customCandidate)}
                  className={cn(
                    "mt-0.5 flex w-full items-center gap-2 rounded-lg border-t border-border/60 px-2.5 py-2 text-left text-xs outline-none",
                    activeIndex === filtered.length ? "bg-accent text-accent-foreground" : "text-foreground",
                  )}
                >
                  <Plus className="size-3.5 shrink-0 text-primary" />
                  <span className="truncate">
                    Use <strong className="font-semibold">“{customCandidate}”</strong>
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
