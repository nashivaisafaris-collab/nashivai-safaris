'use client'

import { useEffect, useState } from 'react'
import { Newspaper, Phone, Question, Star } from '@phosphor-icons/react'
import type {
  Article,
  ContactInfo,
  FaqItem,
  MediaAssetItem,
  Review,
  StudioPayload,
} from '@/lib/types'
import { StudioContact } from './StudioContact'
import { StudioFaqEditor } from './StudioFaqEditor'
import { StudioJournalEditor } from './StudioJournalEditor'
import type { PhotoChoice } from './StudioPhotoPicker'
import { StudioReviews } from './StudioReviews'

export type WebsiteTabId = 'contact' | 'journal' | 'reviews' | 'faqs'

interface StudioWebsiteContentProps {
  data: StudioPayload
  photoChoices: PhotoChoice[]
  storefrontHref: string
  initialTab?: WebsiteTabId
  onTabChange?: (tab: WebsiteTabId) => void
  onContactUpdated: (contact: ContactInfo) => void
  onReviewCreated: (rev: Review) => void
  onReviewUpdated: (rev: Review) => void
  onReviewDeleted: (id: string) => void
  onArticleCreated: (article: Article) => void
  onArticleUpdated: (article: Article) => void
  onArticleDeleted: (id: string) => void
  onFaqsUpdated: (faqs: FaqItem[]) => void
  onMediaCreated: (asset: MediaAssetItem) => void
}

export function StudioWebsiteContent({
  data,
  photoChoices,
  storefrontHref,
  initialTab = 'contact',
  onTabChange,
  onContactUpdated,
  onReviewCreated,
  onReviewUpdated,
  onReviewDeleted,
  onArticleCreated,
  onArticleUpdated,
  onArticleDeleted,
  onFaqsUpdated,
  onMediaCreated,
}: StudioWebsiteContentProps) {
  const [tab, setTab] = useState<WebsiteTabId>(initialTab)

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  const selectTab = (next: WebsiteTabId) => {
    setTab(next)
    onTabChange?.(next)
  }

  const TABS: { id: WebsiteTabId; label: string; count?: number; icon: typeof Phone }[] = [
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'journal', label: 'Journal', count: data.articles.length, icon: Newspaper },
    { id: 'reviews', label: 'Reviews', count: data.allReviews.length, icon: Star },
    { id: 'faqs', label: 'FAQs', count: data.faq.length, icon: Question },
  ]

  return (
    <div className="space-y-6">
      <div
        role="tablist"
        aria-label="Site and content sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[rgba(43,41,38,0.12)] pb-3"
      >
        {TABS.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectTab(item.id)}
              className={`tactile inline-flex items-center gap-2 rounded-[4px] border px-3.5 py-2 text-[13px] ${
                active
                  ? 'border-[#1D1C19] bg-[#1D1C19] font-normal text-[#FCFBF8]'
                  : 'border-[rgba(43,41,38,0.12)] bg-[#FCFBF8] font-light text-[#5E5850] hover:border-[rgba(43,41,38,0.28)] hover:text-[#262421]'
              }`}
            >
              <Icon
                size={15}
                weight={active ? 'regular' : 'light'}
                className={active ? 'text-[#E3A98A]' : 'text-[#867E74]'}
              />
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span
                  className={`rounded-full px-1.5 py-0.5 tabular-nums text-[10.5px] leading-none ${
                    active ? 'bg-white/15 text-[#F4F1EC]' : 'bg-[#EAE4DA] text-[#5E5850]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {tab === 'contact' && <StudioContact contact={data.contact} onUpdated={onContactUpdated} />}

      {tab === 'journal' && (
        <StudioJournalEditor
          articles={data.articles}
          photoChoices={photoChoices}
          storefrontHref={storefrontHref}
          onCreated={onArticleCreated}
          onUpdated={onArticleUpdated}
          onDeleted={onArticleDeleted}
          onMediaCreated={onMediaCreated}
        />
      )}

      {tab === 'reviews' && (
        <StudioReviews
          reviews={data.allReviews}
          onCreated={onReviewCreated}
          onUpdated={onReviewUpdated}
          onDeleted={onReviewDeleted}
        />
      )}

      {tab === 'faqs' && (
        <StudioFaqEditor
          faqs={data.faq}
          storefrontHref={storefrontHref}
          onSaved={onFaqsUpdated}
        />
      )}
    </div>
  )
}
