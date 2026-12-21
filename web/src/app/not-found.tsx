import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="wrap block" style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
      <div style={{ maxWidth: 460, textAlign: 'center', display: 'grid', gap: 16 }}>
        <img
          src="/assets/nashivai.webp"
          alt="Nashivai Safaris"
          width={148}
          height={44}
          style={{ margin: '0 auto', objectFit: 'contain' }}
        />
        <h1 style={{ margin: 0 }}>Page not found</h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          The safari route or destination page you requested is not available. Explore all itineraries or return home.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginTop: 8 }}>
          <Link href="/" className="btn">
            Back to home
          </Link>
          <Link href="/safaris" className="btn ghost">
            Browse safaris
          </Link>
        </div>
      </div>
    </main>
  )
}
