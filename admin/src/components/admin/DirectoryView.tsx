'use client'

import { photoUrl, storefrontUrl } from '@/lib/adminApi'
import { useMemo, useState } from 'react'
import { ExternalLink, Globe, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { COUNTRIES, countryInfo, type DirectoryEntry } from '@/data/studioData'
import type { Trip } from '@/types/admin'

interface DirectoryViewProps {
  items: DirectoryEntry[]
  tripsMap: Record<string, Trip>
  onInspectTrip: (trip: Trip) => void
  placeholder: string
  onEdit?: (id: string) => void
}

export function DirectoryView({
  items,
  tripsMap,
  onInspectTrip,
  placeholder,
  onEdit,
}: DirectoryViewProps) {
  const [query, setQuery] = useState('')
  const [countryFilter, setCountryFilter] = useState('all')
  const hasCountries = useMemo(() => items.some((i) => Boolean(i.country)), [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (hasCountries && countryFilter !== 'all' && item.country !== countryFilter) return false
      if (!q) return true
      const cName = item.country ? countryInfo(item.country).name : ''
      return `${item.name} ${item.region} ${cName} ${item.summary} ${item.notes}`
        .toLowerCase()
        .includes(q)
    })
  }, [items, query, countryFilter, hasCountries])

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="pl-9"
            />
          </div>
          {hasCountries && (
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger className="w-[164px]" aria-label="Filter destinations by country">
                <Globe className="mr-1.5 size-3.5 text-muted-foreground" />
                <SelectValue placeholder="Country" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All countries</SelectItem>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="inline-flex items-center gap-2">
                      <img
                        src={`/assets/${c.flag}.svg`}
                        alt=""
                        className="h-3 w-4 rounded-[2px] object-cover"
                      />
                      {c.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} of {items.length} entries
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => {
          const c = item.country ? countryInfo(item.country) : null
          return (
            <Card key={item.id} className="flex flex-col overflow-hidden">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                <img
                  src={photoUrl(item.pic)}
                  alt={item.name}
                  className="size-full object-cover"
                  loading="lazy"
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5">
                  {c && (
                    <Badge className="gap-1.5 bg-background/90 text-foreground backdrop-blur-sm hover:bg-background/90">
                      <img
                        src={`/assets/${c.flag}.svg`}
                        alt=""
                        className="h-3 w-4 rounded-[2px] object-cover"
                      />
                      {c.name}
                    </Badge>
                  )}
                  <Badge className="bg-background/90 text-foreground backdrop-blur-sm hover:bg-background/90">
                    {item.region}
                  </Badge>
                </div>
              </div>

              <CardHeader className="pb-2">
                <CardTitle className="text-base">{item.name}</CardTitle>
                <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                  {item.summary}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1 space-y-3 pt-1">
                <p className="rounded-md border bg-muted/40 p-2.5 text-xs leading-relaxed text-muted-foreground">
                  {item.notes}
                </p>

                <div className="flex flex-wrap items-center gap-1.5">
                  {item.linkedTrips.map((code) => {
                    const trip = tripsMap[code]
                    return (
                      <Button
                        key={code}
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 font-mono text-[11px]"
                        disabled={!trip}
                        onClick={() => trip && onInspectTrip(trip)}
                      >
                        {code}
                      </Button>
                    )
                  })}
                </div>
              </CardContent>

              <CardFooter className="border-t pt-3">
                {onEdit && <Button size="sm" variant="outline" onClick={() => onEdit(item.id)}>Edit guide</Button>}
                <Button variant="ghost" size="sm" asChild className="ml-auto h-8 text-xs">
                  <a href={storefrontUrl(item.publicPath)} target="_blank" rel="noopener noreferrer">
                    View public page
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              </CardFooter>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
