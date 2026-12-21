# Nashivai Safaris

Private tailor-made safari platform and Studio CMS for **Nashivai Safaris** (Arusha, Tanzania) covering Tanzania, Kenya, Rwanda, Uganda, Botswana, and South Africa.

## Architecture

- **Storefront (`public/`)**: Vanilla HTML/CSS/JS bundled by [server/build-public.mjs](server/build-public.mjs) into hashed Brotli/Gzip assets (`public/dist/app.<hash>.css` & `app.<hash>.js`), with 100% local WebP photography and faststart MP4 background films.
- **Studio Admin (`admin/`)**: Next.js 15 App Router + React 19 + TypeScript + Tailwind v4 / shadcn Studio CMS exported to `public/admin-app/` with 7 sections (Overview, Enquiries & Notifications, Packages & Itineraries, Destinations & Africa Map, Experiences & Stays, Photo Library, Site & Content).
- **API & Server (`server/`)**: Node 22 + Express 5 + PostgreSQL 17 with ETag-cached `/api/catalogue`, automatic cache invalidation on Admin edits, Brotli/Gzip response compression, and parameterized SQL queries.
- **Database (`database/`)**: Ordered SQL migrations (`001_local.sql` through `005_production_ops.sql`) and seed manifests (`archive.json`, `destinations.json`, `hubs.json`, `faq.json`, `photography.json`).

## Quick Start (Docker Compose)

1. Generate the database secret once (kept in `.local/password`, gitignored):
   ```bash
   node server/init.mjs
   ```
2. Build and start the web app + PostgreSQL 17:
   ```bash
   docker compose up -d --build --wait
   ```
3. Open:
   - Storefront: `http://localhost:5173/`
   - Safari Map: `http://localhost:5173/map`
   - Trip Planner: `http://localhost:5173/plan`
   - Nashivai Studio (Admin): `http://localhost:5173/admin/dashboard`

## Native Development

```bash
npm ci
npm --prefix admin ci
npm run build
npm run dev
```

## Scripts

- `npm run build` — Build Admin Studio (`admin/`) and bundle + pre-compress Storefront (`public/dist/`).
- `npm run build:admin` — Typecheck and build React Admin Studio.
- `npm run build:public` — Bundle storefront CSS/JS and generate `.br` / `.gz` assets.
- `npm run db:up` — Ensure `.local/password`, start PostgreSQL, and run migrations.
- `npm start` — Run the Express server on `127.0.0.1:5173`.
