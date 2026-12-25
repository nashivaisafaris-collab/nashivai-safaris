import { getCountryName } from './africanCountries'
import { assetPath, formatDateShort, formatDaysLabel, formatUsd } from './format'
import type { ContactInfo, Enquiry, Trip } from './types'

function esc(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function absUrl(path: string): string {
  if (typeof window === 'undefined') return path
  if (/^https?:\/\//i.test(path)) return path
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${window.location.origin}${clean}`
}

const PRINT_STYLES = `
  @page {
    size: A4;
    margin: 14mm 15mm 16mm 15mm;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #FFFFFF;
    color: #262421;
    font-family: "Jost", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
    font-size: 10.5pt;
    line-height: 1.55;
  }
  .serif {
    font-family: "Cormorant Garamond", Georgia, "Times New Roman", serif;
  }
  .doc {
    width: 100%;
  }
  .letterhead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 11px;
    border-bottom: 1.5px solid #262421;
    margin-bottom: 16px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .brand img {
    width: 34px;
    height: 34px;
    object-fit: contain;
  }
  .brand-name {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 22pt;
    font-weight: 500;
    letter-spacing: 0.02em;
    line-height: 1;
    color: #262421;
  }
  .brand-sub {
    font-size: 7.5pt;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #867E74;
    margin-top: 3px;
  }
  .meta-right {
    text-align: right;
    font-size: 8.5pt;
    color: #5E5850;
  }
  .meta-right strong {
    display: block;
    font-size: 9pt;
    color: #262421;
    font-weight: 600;
  }
  .banner {
    background: #1D1C19;
    color: #F4F1EC;
    border-radius: 4px;
    padding: 18px 22px;
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    border-left: 4px solid #B87352;
    margin-bottom: 16px;
  }
  .banner-kicker {
    font-size: 7.5pt;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #E3A98A;
    font-weight: 600;
  }
  .banner h1 {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 23pt;
    font-weight: 400;
    line-height: 1.12;
    margin: 4px 0 6px;
    color: #FCFBF8;
  }
  .banner p {
    margin: 0;
    font-size: 9.5pt;
    color: #C8C1B6;
  }
  .ref-box {
    flex-shrink: 0;
    background: rgba(184, 115, 82, 0.22);
    border: 1px solid rgba(227, 169, 138, 0.45);
    border-radius: 3px;
    padding: 8px 13px;
    text-align: right;
  }
  .ref-label {
    font-size: 7pt;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #E3A98A;
    display: block;
  }
  .ref-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 13pt;
    font-weight: 700;
    color: #FFFFFF;
    margin-top: 2px;
    display: block;
  }
  .hero-strip {
    display: flex;
    gap: 16px;
    margin-bottom: 16px;
    align-items: stretch;
  }
  .hero-photo {
    width: 44%;
    height: 165px;
    object-fit: cover;
    border-radius: 4px;
    border: 1px solid rgba(43, 41, 38, 0.14);
  }
  .hero-facts {
    flex: 1;
    background: #F4F1EC;
    border: 1px solid rgba(43, 41, 38, 0.12);
    border-radius: 4px;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .section {
    margin-top: 15px;
    break-inside: avoid;
  }
  .section-title {
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #8C4E31;
    border-bottom: 1px solid rgba(43, 41, 38, 0.14);
    padding-bottom: 4px;
    margin: 0 0 10px;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px 18px;
  }
  .grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
  }
  .field {
    background: #FCFBF8;
    border: 1px solid rgba(43, 41, 38, 0.11);
    border-radius: 3px;
    padding: 9px 12px;
  }
  .field-label {
    font-size: 7.5pt;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #867E74;
    margin-bottom: 3px;
  }
  .field-val {
    font-size: 10pt;
    color: #262421;
    font-weight: 500;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
    margin-top: 4px;
  }
  .chip {
    display: inline-block;
    font-size: 8.5pt;
    padding: 2px 8px;
    border-radius: 2px;
    background: #F4F1EC;
    border: 1px solid rgba(43, 41, 38, 0.16);
    color: #262421;
  }
  .chip-clay {
    background: rgba(184, 115, 82, 0.12);
    border-color: rgba(184, 115, 82, 0.35);
    color: #8C4E31;
  }
  .note-box {
    background: #F4F1EC;
    border: 1px solid rgba(43, 41, 38, 0.12);
    border-left: 3px solid #B87352;
    border-radius: 3px;
    padding: 11px 14px;
    white-space: pre-line;
    font-size: 9.8pt;
    color: #262421;
  }
  .steps {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 10px;
    margin-top: 6px;
  }
  .step-card {
    background: #FCFBF8;
    border: 1px solid rgba(43, 41, 38, 0.11);
    border-radius: 3px;
    padding: 10px 12px;
  }
  .step-num {
    font-size: 7.5pt;
    font-weight: 700;
    color: #B87352;
    letter-spacing: 0.08em;
  }
  .step-title {
    font-size: 9.5pt;
    font-weight: 600;
    color: #262421;
    margin: 3px 0 3px;
  }
  .step-desc {
    font-size: 8.5pt;
    color: #5E5850;
    margin: 0;
    line-height: 1.45;
  }
  .day-card {
    border: 1px solid rgba(43, 41, 38, 0.12);
    border-radius: 3px;
    padding: 10px 13px;
    margin-bottom: 8px;
    background: #FCFBF8;
    break-inside: avoid;
  }
  .day-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    border-bottom: 1px solid rgba(43, 41, 38, 0.08);
    padding-bottom: 4px;
    margin-bottom: 6px;
  }
  .day-num {
    font-size: 8pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #B87352;
  }
  .day-title {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 13pt;
    font-weight: 600;
    color: #262421;
  }
  .day-body p {
    margin: 0 0 5px;
    font-size: 9.3pt;
    color: #46403A;
  }
  .day-body p:last-child {
    margin-bottom: 0;
  }
  .day-meta {
    margin-top: 6px;
    font-size: 8.3pt;
    color: #6B7A5E;
    font-weight: 500;
  }
  ul.clean {
    margin: 0;
    padding-left: 16px;
  }
  ul.clean li {
    margin-bottom: 4px;
    font-size: 9.2pt;
    color: #46403A;
  }
  table.rates {
    width: 100%;
    border-collapse: collapse;
    font-size: 8.8pt;
    margin-top: 6px;
  }
  table.rates th, table.rates td {
    border: 1px solid rgba(43, 41, 38, 0.15);
    padding: 6px 8px;
    text-align: left;
  }
  table.rates th {
    background: #EAE4DA;
    color: #262421;
    font-weight: 600;
  }
  .doc-footer {
    margin-top: 20px;
    padding-top: 10px;
    border-top: 1px solid rgba(43, 41, 38, 0.18);
    display: flex;
    justify-content: space-between;
    gap: 16px;
    font-size: 8pt;
    color: #5E5850;
    break-inside: avoid;
  }
  .doc-footer strong {
    color: #262421;
    font-weight: 600;
  }
`

function openPrintIframe(title: string, bodyHtml: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.style.opacity = '0'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow?.document
  const win = iframe.contentWindow
  if (!doc || !win) {
    iframe.remove()
    window.print()
    return
  }

  doc.open()
  doc.write(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <style>${PRINT_STYLES}</style>
</head>
<body>${bodyHtml}</body>
</html>`)
  doc.close()

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.remove()
    }, 500)
  }

  const triggerPrint = () => {
    try {
      win.focus()
      win.onafterprint = cleanup
      win.print()
    } catch {
      cleanup()
      window.print()
    }
    // Fallback cleanup in case afterprint does not fire
    window.setTimeout(cleanup, 60_000)
  }

  const images = Array.from(doc.images)
  if (images.length === 0) {
    window.setTimeout(triggerPrint, 80)
    return
  }

  let settled = 0
  let done = false
  const onAsset = () => {
    settled += 1
    if (!done && settled >= images.length) {
      done = true
      window.setTimeout(triggerPrint, 80)
    }
  }
  images.forEach((img) => {
    if (img.complete) onAsset()
    else {
      img.addEventListener('load', onAsset, { once: true })
      img.addEventListener('error', onAsset, { once: true })
    }
  })
  // Safety cap so slow images never block printing
  window.setTimeout(() => {
    if (!done) {
      done = true
      triggerPrint()
    }
  }, 1800)
}

function buildLetterhead(docLabel: string, dateText: string): string {
  const logoUrl = absUrl('/assets/lion-favicon.png')
  return `
    <header class="letterhead">
      <div class="brand">
        <img src="${esc(logoUrl)}" alt="Nashivai Safaris" />
        <div>
          <div class="brand-name">Nashivai Safaris</div>
          <div class="brand-sub">Private African Safaris · Arusha, Tanzania</div>
        </div>
      </div>
      <div class="meta-right">
        <strong>${esc(docLabel)}</strong>
        <span>${esc(dateText)}</span>
      </div>
    </header>
  `
}

function buildFooter(contact?: Partial<ContactInfo>): string {
  const address = contact?.address || 'AICC, East Africa Road, Arusha, Tanzania'
  const phone = contact?.phone || '+255 766 531 943'
  const email = contact?.email || 'info@nashivaisafaris.com'
  const usOffice = contact?.usOffice || 'Puyallup, Washington'
  const usPhone = contact?.usPhone || '+1 (253) 651-2946'
  return `
    <footer class="doc-footer">
      <div>
        <strong>Arusha Headquarters</strong><br />
        ${esc(address)}<br />
        ${esc(phone)} · ${esc(email)}
      </div>
      <div style="text-align:right">
        <strong>North America Desk</strong><br />
        ${esc(usOffice)} · ${esc(usPhone)}<br />
        nashivaisafaris.com
      </div>
    </footer>
  `
}

export function printEnquiryBriefPdf(options: {
  enquiry: Enquiry
  contact?: Partial<ContactInfo>
  tripTitle?: string
  includeAdminNotes?: boolean
}): void {
  const { enquiry, contact, tripTitle, includeAdminNotes = false } = options
  const isPlanner = enquiry.kind === 'planner'
  const dateText = formatDateShort(enquiry.submittedAt)
  const countries = (enquiry.preferences?.countries || []).map((c) => getCountryName(c))
  const places = enquiry.preferences?.places || []
  const adults = enquiry.preferences?.adults ?? 2
  const children = enquiry.preferences?.children ?? 0
  const partyText = `${enquiry.preferences?.group || 'Private'} · ${adults} ${adults === 1 ? 'adult' : 'adults'}${children > 0 ? `, ${children} ${children === 1 ? 'child' : 'children'}` : ''}`

  const docTitle = `Nashivai Safaris - ${isPlanner ? 'Safari Brief' : 'Enquiry'} ${enquiry.refCode}`

  const preferencesHtml = isPlanner
    ? `
      <section class="section">
        <h2 class="section-title">Safari Brief Preferences</h2>
        <div class="grid-2">
          <div class="field">
            <div class="field-label">Countries</div>
            ${
              countries.length > 0
                ? `<div class="chips">${countries.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>`
                : `<div class="field-val">Open to specialist recommendations</div>`
            }
          </div>
          <div class="field">
            <div class="field-label">Parks &amp; Reserves</div>
            ${
              places.length > 0
                ? `<div class="chips">${places.map((p) => `<span class="chip chip-clay">${esc(p)}</span>`).join('')}</div>`
                : `<div class="field-val">Specialist curated routing</div>`
            }
          </div>
          <div class="field">
            <div class="field-label">Travel Window &amp; Duration</div>
            <div class="field-val">${esc(enquiry.preferences?.month || 'Flexible')} · ${esc(enquiry.preferences?.duration || 'Flexible')}</div>
          </div>
          <div class="field">
            <div class="field-label">Travellers</div>
            <div class="field-val">${esc(partyText)}</div>
          </div>
          <div class="field">
            <div class="field-label">Safari Style</div>
            <div class="field-val">${esc(enquiry.preferences?.style || 'Tailored')}</div>
          </div>
          <div class="field">
            <div class="field-label">Indicative Budget</div>
            <div class="field-val">${esc(enquiry.preferences?.budget || 'Flexible, advise me')}</div>
          </div>
          ${
            enquiry.packageCode
              ? `<div class="field" style="grid-column: span 2;">
                  <div class="field-label">Attached Starting Route</div>
                  <div class="field-val">${esc(enquiry.packageCode)}${tripTitle ? `: ${esc(tripTitle)}` : ''}</div>
                </div>`
              : ''
          }
        </div>
      </section>
    `
    : ''

  const messageHtml = enquiry.message
    ? `
      <section class="section">
        <h2 class="section-title">${isPlanner ? 'Personal Notes & Requests' : 'Your Message'}</h2>
        <div class="note-box">${esc(enquiry.message)}</div>
      </section>
    `
    : ''

  const adminSection =
    includeAdminNotes
      ? `
        <section class="section">
          <h2 class="section-title">Internal Operations Status</h2>
          <div class="grid-2" style="margin-bottom:8px;">
            <div class="field">
              <div class="field-label">Triage Status</div>
              <div class="field-val" style="text-transform:capitalize;">${esc(enquiry.status.replace('_', ' '))}</div>
            </div>
            <div class="field">
              <div class="field-label">Last Updated</div>
              <div class="field-val">${esc(formatDateShort(enquiry.updatedAt || enquiry.submittedAt))}</div>
            </div>
          </div>
          ${
            enquiry.adminNotes
              ? `<div class="note-box">${esc(enquiry.adminNotes)}</div>`
              : ''
          }
        </section>
      `
      : `
        <section class="section">
          <h2 class="section-title">What Happens Next</h2>
          <div class="steps">
            <div class="step-card">
              <div class="step-num">01 · REVIEW</div>
              <div class="step-title">Arusha Desk Review</div>
              <p class="step-desc">A dedicated Nashivai specialist reviews your dates, seasonal wildlife windows, and camp availability.</p>
            </div>
            <div class="step-card">
              <div class="step-num">02 · PROPOSAL</div>
              <div class="step-title">Tailored Reply in 24h</div>
              <p class="step-desc">We reply directly to ${esc(enquiry.reply)} with realistic routing, lodge options, and transparent USD pricing.</p>
            </div>
            <div class="step-card">
              <div class="step-num">03 · REFINE</div>
              <div class="step-title">Shape at Your Pace</div>
              <p class="step-desc">Adjust parks, flights, and nights freely with zero pressure until the itinerary feels right.</p>
            </div>
          </div>
        </section>
      `

  const html = `
    <div class="doc">
      ${buildLetterhead(isPlanner ? 'Private Safari Brief' : 'Guest Enquiry Receipt', dateText)}
      <div class="banner">
        <div>
          <div class="banner-kicker">Asante · Confirmed Receipt</div>
          <h1>${isPlanner ? 'Your Safari Brief Is With Nashivai' : 'Your Message Is With Nashivai'}</h1>
          <p>Logged with our Arusha specialists. Direct reply to ${esc(enquiry.reply)} within 24 hours.</p>
        </div>
        <div class="ref-box">
          <span class="ref-label">Reference</span>
          <span class="ref-code">${esc(enquiry.refCode)}</span>
        </div>
      </div>

      <section class="section">
        <h2 class="section-title">Traveller Details</h2>
        <div class="grid-2">
          <div class="field">
            <div class="field-label">Guest Name</div>
            <div class="field-val">${esc(enquiry.name)}</div>
          </div>
          <div class="field">
            <div class="field-label">Preferred Reply Channel</div>
            <div class="field-val">${esc(enquiry.reply)}</div>
          </div>
        </div>
      </section>

      ${preferencesHtml}
      ${messageHtml}
      ${adminSection}
      ${buildFooter(contact)}
    </div>
  `

  openPrintIframe(docTitle, html)
}

export function printSafariItineraryPdf(options: {
  trip: Trip
  contact?: Partial<ContactInfo>
}): void {
  const { trip, contact } = options
  const countryName = getCountryName(trip.country)
  const coverUrl = absUrl(assetPath(trip.pic))
  const today = formatDateShort(new Date().toISOString())
  const docTitle = `Nashivai Safaris - ${trip.id} ${trip.title}`

  const highlightsHtml =
    trip.highlights && trip.highlights.length > 0
      ? `
        <section class="section">
          <h2 class="section-title">Journey Highlights</h2>
          <ul class="clean">
            ${trip.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}
          </ul>
        </section>
      `
      : ''

  const daysHtml =
    trip.route && trip.route.length > 0
      ? `
        <section class="section" style="break-inside: auto;">
          <h2 class="section-title">Day-by-Day Itinerary (${trip.route.length} ${trip.route.length === 1 ? 'Day' : 'Days'})</h2>
          ${trip.route
            .map(([dayTitle, paragraphs], idx) => {
              const meta = trip.dayMeta?.[idx]
              const cleanTitle = dayTitle.replace(/^Day\s+\d+\s*[:.-]\s*/i, '')
              const metaBits = [meta?.stay ? `Stay: ${meta.stay}` : '', meta?.meals ? `Meals: ${meta.meals}` : ''].filter(Boolean)
              return `
                <div class="day-card">
                  <div class="day-head">
                    <span class="day-title">${esc(cleanTitle || dayTitle)}</span>
                    <span class="day-num">Day ${String(idx + 1).padStart(2, '0')}</span>
                  </div>
                  <div class="day-body">
                    ${(paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('')}
                    ${metaBits.length > 0 ? `<div class="day-meta">${esc(metaBits.join(' · '))}</div>` : ''}
                  </div>
                </div>
              `
            })
            .join('')}
        </section>
      `
      : ''

  const inclusionsHtml =
    (trip.includes && trip.includes.length > 0) || (trip.excludes && trip.excludes.length > 0)
      ? `
        <section class="section">
          <h2 class="section-title">Inclusions &amp; Exclusions</h2>
          <div class="grid-2">
            <div class="field">
              <div class="field-label" style="color:#4B5841;">Included</div>
              <ul class="clean" style="margin-top:4px;">
                ${(trip.includes || []).map((item) => `<li>${esc(item)}</li>`).join('')}
              </ul>
            </div>
            <div class="field">
              <div class="field-label" style="color:#8C4E31;">Excluded</div>
              <ul class="clean" style="margin-top:4px;">
                ${(trip.excludes || []).map((item) => `<li>${esc(item)}</li>`).join('')}
              </ul>
            </div>
          </div>
        </section>
      `
      : ''

  const ratesHtml =
    trip.rates && Array.isArray(trip.rates.headers) && Array.isArray(trip.rates.rows) && trip.rates.rows.length > 0
      ? `
        <section class="section">
          <h2 class="section-title">Indicative Seasonal &amp; Group Rates (USD per person)</h2>
          ${trip.rateIntro ? `<p style="margin:0 0 6px;font-size:9pt;color:#5E5850;">${esc(trip.rateIntro)}</p>` : ''}
          <table class="rates">
            <thead>
              <tr>
                ${trip.rates.headers.map((col) => `<th>${esc(col)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${trip.rates.rows
                .map(
                  (row) =>
                    `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </section>
      `
      : ''

  const notesHtml =
    trip.notes && trip.notes.length > 0
      ? `
        <section class="section">
          <h2 class="section-title">Practical Field Notes</h2>
          <ul class="clean">
            ${trip.notes.map((n) => `<li>${esc(n)}</li>`).join('')}
          </ul>
        </section>
      `
      : ''

  const html = `
    <div class="doc">
      ${buildLetterhead('Private Safari Dossier', today)}
      <div class="banner">
        <div>
          <div class="banner-kicker">${esc(countryName)} · ${esc(formatDaysLabel(trip.days))} · ${esc(trip.style)}</div>
          <h1>${esc(trip.title)}</h1>
          <p>${esc(trip.bestTime ? `Best window: ${trip.bestTime}` : 'Private departure tailored around your preferred travel dates.')}</p>
        </div>
        <div class="ref-box">
          <span class="ref-label">Route ${esc(trip.id)}</span>
          <span class="ref-code">${esc(trip.fromPrice ? `From ${formatUsd(trip.fromPrice)}` : 'Tailored')}</span>
        </div>
      </div>

      <div class="hero-strip">
        <img class="hero-photo" src="${esc(coverUrl)}" alt="${esc(trip.title)}" />
        <div class="hero-facts">
          <div>
            <div class="field-label">Overview</div>
            <p style="margin:4px 0 0;font-size:9.5pt;color:#46403A;">${esc(trip.intro)}</p>
          </div>
          ${
            trip.stops && trip.stops.length > 0
              ? `<div style="margin-top:10px;">
                  <div class="field-label">Key Stops</div>
                  <div class="chips">${trip.stops.map((s) => `<span class="chip chip-clay">${esc(s)}</span>`).join('')}</div>
                </div>`
              : ''
          }
        </div>
      </div>

      ${highlightsHtml}
      ${daysHtml}
      ${inclusionsHtml}
      ${ratesHtml}
      ${notesHtml}
      ${buildFooter(contact)}
    </div>
  `

  openPrintIframe(docTitle, html)
}

export function printPackingListPdf(options: {
  topics: { title: string; text: string; items?: string[] }[]
  packedItems: string[]
  contact?: Partial<ContactInfo>
}): void {
  const { topics, packedItems, contact } = options
  const packedSet = new Set(packedItems)
  const today = formatDateShort(new Date().toISOString())
  const totalCount = topics.reduce((sum, t) => sum + (t.items?.length || 0), 0)

  const sectionsHtml = topics
    .filter((t) => Array.isArray(t.items) && t.items.length > 0)
    .map(
      (topic) => `
        <section class="section">
          <h2 class="section-title">${esc(topic.title)}</h2>
          <p style="margin:0 0 8px;font-size:9pt;color:#5E5850;">${esc(topic.text)}</p>
          <div class="grid-2">
            ${(topic.items || [])
              .map((item) => {
                const done = packedSet.has(item)
                return `<div class="field" style="display:flex;align-items:flex-start;gap:8px;padding:7px 10px;">
                  <span style="display:inline-block;width:13px;height:13px;flex-shrink:0;margin-top:2px;border-radius:2px;border:1.5px solid ${done ? '#B87352' : '#867E74'};background:${done ? '#B87352' : '#FFFFFF'};color:#FFFFFF;font-size:9px;line-height:11px;text-align:center;">${done ? '✓' : ''}</span>
                  <span style="font-size:9.3pt;color:${done ? '#867E74' : '#262421'};text-decoration:${done ? 'line-through' : 'none'};">${esc(item)}</span>
                </div>`
              })
              .join('')}
          </div>
        </section>
      `,
    )
    .join('')

  const html = `
    <div class="doc">
      ${buildLetterhead('Safari Packing Checklist', today)}
      <div class="banner">
        <div>
          <div class="banner-kicker">East &amp; Southern Africa Field Preparation</div>
          <h1>Safari Packing Checklist</h1>
          <p>Soft duffel luggage, neutral earth layers, and essential bush-flight gear prepared by Nashivai Safaris.</p>
        </div>
        <div class="ref-box">
          <span class="ref-label">Checked</span>
          <span class="ref-code">${packedItems.length} / ${totalCount}</span>
        </div>
      </div>
      ${sectionsHtml}
      ${buildFooter(contact)}
    </div>
  `

  openPrintIframe('Nashivai Safaris - Safari Packing Checklist', html)
}
