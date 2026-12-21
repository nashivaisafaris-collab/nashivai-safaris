'use client'

import { useEffect } from 'react'
import type { CataloguePayload } from '@/lib/catalogue'
import { bootStorefront } from '@/generated/storefrontRuntime'

interface StorefrontClientProps {
  initialCatalogue: CataloguePayload
}

export function StorefrontClient({ initialCatalogue }: StorefrontClientProps) {
  useEffect(() => {
    bootStorefront(initialCatalogue)
  }, [initialCatalogue])

  return (
    <>
      <div id="screen" />
      <dialog aria-label="Options" />
      <div id="toastStack" className="toastStack" aria-live="polite" aria-atomic="true" />
      <button
        id="backToTop"
        className="backToTop"
        type="button"
        aria-label="Back to top"
        title="Back to top"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 19V5" />
          <path d="m5 12 7-7 7 7" />
        </svg>
      </button>
    </>
  )
}
