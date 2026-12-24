# Nashivai Safaris

Private African safaris platform and Admin CMS, built with Next.js 15, React 19, and Tailwind CSS v4.

## Project Layout

- `web/` — Main Next.js application serving the public storefront (`nashivaisafaris.com`) and isolated Nashivai Admin CMS (`/admin`, routed to `admin.nashivaisafaris.com` on Vercel).
- `Dockerfile` & `compose.yaml` — Standalone Docker setup with persistent admin data and media upload storage on port `5173`.

## Local Development

```bash
npm --prefix web install
npm run dev
```

- Storefront: `http://localhost:3001`
- Nashivai Admin: `http://localhost:3001/admin`

## Production Build & Docker

```bash
npm run build
npm run start
```

Or via Docker Compose:

```bash
npm run up
```

## Vercel Deployment

- **Root Directory:** `web`
- **Recommended Environment Variables:**
  - `ADMIN_PASSWORD` — Required in Vercel to enable Studio sign-in on `admin.nashivaisafaris.com`
  - `ADMIN_SESSION_SECRET` — Optional random 32+ character signing key for Studio session cookies
  - `NEXT_PUBLIC_SITE_URL` — `https://nashivaisafaris.com`
  - `NEXT_PUBLIC_ADMIN_HOST` — `admin.nashivaisafaris.com`
