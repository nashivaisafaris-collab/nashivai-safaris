# Nashivai Safaris

Private tailor-made safari platform and Studio CMS for **Nashivai Safaris** (Arusha, Tanzania) covering Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.

## Architecture

- **Public Storefront (`web/`)**: Next.js 15 App Router (SSR + React 19 + TypeScript, `output: 'standalone'`) with PostgreSQL-backed dynamic `<title>`, `<meta>`, and OpenGraph metadata per safari, park, experience, stay, guide, and journal article, plus instant client-side transitions and zero-waterfall hydration.
- **Studio Admin (`admin/`)**: Next.js 15 App Router + React 19 + TypeScript + Tailwind v4 / shadcn Studio CMS exported to `public/admin-app/` with 7 sections (Overview, Enquiries & Notifications, Packages & Itineraries, Destinations & Africa Map, Experiences & Stays, Photo Library, Site & Content).
- **API & Media Server (`server/`)**: Node 22 + Express 5 + PostgreSQL 17 (`api` container on internal port `5174`) with ETag-cached `/api/catalogue`, automatic cache invalidation on Admin edits, Brotli/Gzip response compression, local WebP photography + faststart MP4 films (`public/assets/`, `public/media/`), and parameterized SQL queries.
- **Database (`database/`)**: PostgreSQL 17 with ordered SQL migrations (`001_local.sql` through `005_production_ops.sql`) and seed manifests (`archive.json`, `destinations.json`, `hubs.json`, `faq.json`, `photography.json`).

## Quick Start (Docker Compose)

1. Generate the database secret once (kept in `.local/password`, gitignored):
   ```bash
   node server/init.mjs
   ```
2. Build and start all three services (`web` Next.js storefront, `api` Express + Admin Studio, and `db` PostgreSQL 17):
   ```bash
   docker compose up -d --build --wait
   ```
3. Open:
   - Storefront (Next.js 15 SSR): `http://localhost:5173/`
   - Safari Map: `http://localhost:5173/map`
   - Trip Planner: `http://localhost:5173/plan`
   - Nashivai Studio (Next.js 15 Admin): `http://localhost:5173/admin/dashboard`

## Native Development

```bash
npm ci
npm --prefix admin ci
npm --prefix web ci
npm run build:admin && npm run build:static
npm run dev:api   # Terminal 1: starts PostgreSQL + Express API on :5174
npm run dev:web   # Terminal 2: starts Next.js storefront dev server on :5173
```

## Scripts

- `npm run up` — Initialize DB secret and build + start the full Docker stack (`db`, `api`, `web`).
- `npm run build` — Build Admin Studio (`admin/`), pre-compress static assets, and build Storefront (`web/`).
- `npm run build:web` — Compile storefront runtime and build Next.js 15 storefront (`web/`).
- `npm run build:admin` — Typecheck and export Next.js 15 Admin Studio (`admin/`).
- `npm run db:up` — Ensure `.local/password`, start PostgreSQL, and run migrations.
