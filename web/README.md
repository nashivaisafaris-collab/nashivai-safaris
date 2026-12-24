# Nashivai Safaris: Redesign Direction 01: Quiet Wilderness Sanctuary

A calm, hospitality-first luxury African safari website for Nashivai Safaris built with **Next.js 15.5 (App Router)**, **React 19**, **Tailwind CSS v4**, and **Phosphor Icons**, backed by local JSON persistence (`.data/store.json`) and 183 real African wildlife `.webp` assets + safari videos.

## Quick Start

```bash
npm install
npm run dev
```

The development server starts on **[http://localhost:3101](http://localhost:3101)**.

### Production Build & Start

```bash
npm run typecheck
npm run build
npm start
```

Production mode also listens on port **3101** (`http://localhost:3101`).

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Full-bleed `100dvh` wildlife cinema hero with scene crossfades, staggered warm-plaster editorial opening spread, asymmetric Signature Journeys magazine spread, warm linen interactive Africa map preview, full-bleed Acacia Dusk 12-month seasonal chapter, Guest Voices, Field Journal stories, and warm architectural footer with inline newsletter signup. |
| `/safaris` | Editorial catalogue of all 51 private itineraries with horizontal country tabs, subtle style/duration/sort filters, persistent Shortlist saving, and a 3-journey Side-by-Side Comparison modal. |
| `/safaris/[code]` | Full-bleed photography hero, editorial overview, linked park waypoints, hairline Day-by-Day accordion, Included/Excluded lists, Seasonality & practical logistics, sticky unbleached-linen Rate & Enquiry Ledger with live 1–10 traveller estimator, and contextual mobile sticky CTA. |
| `/map` | Full-viewport warm-linen and terracotta interactive **Safari Map** plotting all 61 parks across 6 countries (`africa-map.json`) with smooth `viewBox` zoom-to-pin, drag pan, zoom controls, desktop warm-paper Park Dossier, and smooth mobile bottom sheet. |
| `/destinations` | Interactive **12-Month Wildlife Calendar** across 6 safari countries, tall photographic country portraits, and searchable 61-park directory. |
| `/destinations/[slug]` | Full-bleed country guides (with interactive 12-month seasonal tabs and regional parks) and park guides (with specialist notes, map zoom link, and connected itineraries). |
| `/experiences` | Alternating editorial photography spreads covering 9 Safari Experiences and 4 Camps & Lodges tiers with direct journey links. |
| `/journal` & `/journal/[id]` | Magazine-layout Field Journal (15 articles), searchable hairline 26-item FAQ accordion, unboxed Guest Voices, and focused `65ch` long-form reading view. |
| `/plan` | Calm 3-step concierge enquiry planner (`Where & When` → `Your Style & Party` → `Your Details`) with live right-hand Trip Summary, URL pre-fill (`?trip=T02`, `?place=serengeti`, `?country=tanzania`), real `POST /api/enquiries` persistence (`NSH-XXXXXX`), and direct WhatsApp continuation link. |
| `/contact` | Live Arusha HQ & Washington office spread (synced with Specialist Studio) plus working direct contact form. |
| `/studio` | Calm warm-paper **Specialist Studio** (linked quietly from the footer) with Overview metrics, Enquiries inbox triage + notes, 51-journey editor, interactive warm-linen Africa Map pin coordinate editor (`unprojectPoint()`), Guest Voices CRUD, and Contact Settings. |

## API Routes & Local Persistence

All mutations persist locally to `.data/store.json` (auto-created on first write, hydrated cleanly over `data/seed/*.json`):

- `GET /api/catalogue`: Live published catalogue payload
- `POST /api/enquiries`: Create planner or contact enquiry (returns `NSH-XXXXXX` reference code)
- `POST /api/newsletter`: Subscribe to seasonal field notes
- `GET /api/studio/data`: Full uncached Studio dataset
- `PATCH /api/studio/packages/[code]`: Update journey status, title, days, price, style, best season, or intro
- `PATCH` / `DELETE /api/studio/enquiries/[id]`: Update status, read flag, internal notes, or delete enquiry
- `PATCH /api/studio/destinations/[id]`: Update park coordinates (`lat`/`lng`), name, region, summary, or notes
- `POST /api/studio/reviews` & `PATCH` / `DELETE /api/studio/reviews/[id]`: Manage guest voices
- `PATCH /api/studio/contact`: Update public phone, WhatsApp, email, offices, and social links
