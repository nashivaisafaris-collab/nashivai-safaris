"use client"

import * as React from "react"
import { Check, ChevronDown, ImageIcon, Search, X } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useInsideSheet } from "@/components/ui/sheet"
import { photoUrl } from "@/lib/adminApi"
import { cn } from "@/lib/utils"

interface PhotoPickerProps {
  photos: Record<string, string>
  pic: number | null
  change: (value: number) => void
  label?: string
  emptyLabel?: string
}

const INITIAL_VISIBLE = 16
const FILTERED_VISIBLE = 24

export function PhotoPicker({
  photos,
  pic,
  change,
  label = "Photo",
  emptyLabel,
}: PhotoPickerProps) {
  const insideSheet = useInsideSheet()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [debouncedQuery, setDebouncedQuery] = React.useState("")
  const [showAll, setShowAll] = React.useState(false)
  const [activeIndex, setActiveIndex] = React.useState(0)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setDebouncedQuery("")
      return
    }
    const timer = setTimeout(() => setDebouncedQuery(trimmed), 120)
    return () => clearTimeout(timer)
  }, [query])

  const allowReset = pic === null || Boolean(emptyLabel)
  const resetText = emptyLabel || (pic === null ? "Use default photo" : "Select a photo")

  const entries = React.useMemo(
    () =>
      Object.entries(photos)
        .map(([id, caption]) => ({ id: Number(id), key: id, caption }))
        .sort((a, b) => a.id - b.id),
    [photos],
  )

  const filtered = React.useMemo(() => {
    const q = debouncedQuery.toLowerCase()
    if (!q) return entries
    const numeric = q.replace(/^p0*/, "")
    return entries.filter((item) => {
      const code = `p${item.key}`
      const padded = `p${item.key.padStart(3, "0")}`
      return (
        code.includes(q) ||
        padded.includes(q) ||
        (numeric && item.key.includes(numeric)) ||
        item.caption.toLowerCase().includes(q)
      )
    })
  }, [entries, debouncedQuery])

  const cap = debouncedQuery ? FILTERED_VISIBLE : INITIAL_VISIBLE
  const visible = showAll ? filtered : filtered.slice(0, cap)
  const hasMore = visible.length < filtered.length

  const selectableCount = visible.length + (allowReset && !debouncedQuery ? 1 : 0)
  const selectedCaption = pic ? photos[String(pic)] || `Photo #${pic}` : ""

  React.useEffect(() => {
    if (!open) {
      setQuery("")
      setDebouncedQuery("")
      setShowAll(false)
      return
    }
    setActiveIndex(0)
    const raf = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(raf)
  }, [open])

  React.useEffect(() => {
    setActiveIndex(0)
    setShowAll(false)
  }, [debouncedQuery])

  React.useEffect(() => {
    if (!open) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-photo-idx="${activeIndex}"]`)
    el?.scrollIntoView({ block: "nearest" })
  }, [activeIndex, open])

  function commit(id: number) {
    change(id)
    setOpen(false)
    setQuery("")
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      if (selectableCount > 0) setActiveIndex((i) => (i + 1) % selectableCount)
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      if (selectableCount > 0) setActiveIndex((i) => (i - 1 + selectableCount) % selectableCount)
    } else if (e.key === "Enter") {
      e.preventDefault()
      const hasResetRow = allowReset && !debouncedQuery
      if (hasResetRow && activeIndex === 0) {
        commit(0)
        return
      }
      const item = visible[hasResetRow ? activeIndex - 1 : activeIndex]
      if (item) commit(item.id)
    } else if (e.key === "Escape") {
      e.stopPropagation()
      setOpen(false)
    }
  }

  const hasResetRow = allowReset && !debouncedQuery

  return (
    <div className="space-y-1.5">
      <span className="block text-sm font-medium text-foreground">{label}</span>
      <Popover open={open} onOpenChange={setOpen} modal={insideSheet}>
        <PopoverTrigger asChild>
          <button
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={label}
            className="studio-select-trigger flex w-full items-center gap-3 rounded-lg border border-input bg-background p-1.5 pr-3 text-left text-sm shadow-xs outline-none transition-[border-color,box-shadow,background-color] duration-150 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 dark:bg-input/30"
          >
            {pic ? (
              <img
                src={photoUrl(pic)}
                alt={selectedCaption}
                className="h-10 w-14 shrink-0 rounded-md border border-border/60 bg-muted object-cover"
              />
            ) : (
              <span className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md border border-dashed border-border bg-muted/50 text-muted-foreground">
                <ImageIcon className="size-4" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              {pic ? (
                <>
                  <p className="truncate text-sm font-medium text-foreground">{selectedCaption}</p>
                  <p className="font-mono text-[11px] text-muted-foreground">P{pic}</p>
                </>
              ) : (
                <p className="truncate text-sm text-muted-foreground">{resetText}</p>
              )}
            </div>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground/80 transition-transform duration-150 ease-out",
                open && "rotate-180",
              )}
            />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) min-w-[18rem] max-w-[calc(100vw-2rem)] overflow-hidden p-0"
          onKeyDown={handleKeyDown}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            inputRef.current?.focus()
          }}
        >
          <div className="flex items-center gap-2 border-b border-border/80 px-3 py-2.5">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search photos by name or # (e.g. P20, beach)..."
              className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none"
              aria-label="Search photos"
            />
            {query ? (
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
            ) : (
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                {entries.length}
              </span>
            )}
          </div>

          <div
            ref={listRef}
            role="listbox"
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            className="max-h-72 overflow-y-auto p-1.5"
          >
            {hasResetRow && (
              <button
                type="button"
                role="option"
                aria-selected={!pic}
                data-photo-idx={0}
                onMouseEnter={() => setActiveIndex(0)}
                onClick={() => commit(0)}
                className={cn(
                  "mb-1 flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs outline-none",
                  activeIndex === 0 ? "bg-accent text-accent-foreground" : "text-muted-foreground",
                )}
              >
                <span className="flex h-9 w-12 shrink-0 items-center justify-center rounded border border-dashed border-border bg-muted/40">
                  <ImageIcon className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{resetText}</span>
                {!pic && <Check className="size-3.5 shrink-0 text-primary" />}
              </button>
            )}

            {visible.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                No photos match “{query}”
              </div>
            ) : (
              <>
                {visible.map((item, i) => {
                  const optIdx = hasResetRow ? i + 1 : i
                  const isSelected = pic === item.id
                  const isActive = optIdx === activeIndex
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-photo-idx={optIdx}
                      onMouseEnter={() => setActiveIndex(optIdx)}
                      onClick={() => commit(item.id)}
                      className={cn(
                        "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-xs outline-none",
                        isActive ? "bg-accent text-accent-foreground" : "text-foreground",
                      )}
                    >
                      <img
                        src={photoUrl(item.id)}
                        alt=""
                        loading={debouncedQuery ? "eager" : "lazy"}
                        fetchPriority={debouncedQuery && visible.length <= 12 ? "high" : "auto"}
                        className="h-9 w-12 shrink-0 rounded border border-border/60 bg-muted object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className={cn("truncate leading-snug", isSelected && "font-semibold")}>
                          {item.caption}
                        </p>
                        <p className="font-mono text-[10px] text-muted-foreground">P{item.key}</p>
                      </div>
                      <Check
                        className={cn(
                          "size-3.5 shrink-0 text-primary",
                          isSelected ? "opacity-100" : "opacity-0",
                        )}
                      />
                    </button>
                  )
                })}

                {hasMore && (
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="mt-1 w-full rounded-lg border border-dashed border-border py-2 text-center text-xs font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  >
                    Show all {filtered.length} photos
                  </button>
                )}
              </>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
