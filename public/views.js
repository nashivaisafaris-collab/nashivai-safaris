let destFilter = { country: '', q: '', searchOpen: false }
function destPlaceCountry(pid) {
  return placeEntries.find(p => p.id === pid)?.country || 'tanzania'
}
function destFilterBarMarkup() {
  const allIds = Object.keys(places)
  const searchOpen = destFilter.searchOpen || Boolean(destFilter.q)
  return (
    '<div class="lfWrap destFilterWrap" id="destFilterWrap">' +
    '<div class="lfBar" role="toolbar" aria-label="Filter destinations">' +
    '<div class="lfSearchBox' +
    (searchOpen ? ' isOpen' : '') +
    (destFilter.q ? ' hasQ' : '') +
    '">' +
    '<button type="button" class="lfIconOnly" data-lf="destSearch" aria-label="Search destinations" aria-expanded="' +
    searchOpen +
    '">' +
    I('Search') +
    '</button>' +
    '<input id="destSearchInput" type="search" value="' +
    esc(destFilter.q) +
    '" placeholder="Search parks, islands..." aria-label="Search destinations">' +
    '<button type="button" class="lfClearX" data-lf="destClearQ" aria-label="Clear search">' +
    I('X') +
    '</button>' +
    '</div>' +
    '<button type="button" class="lfBtn lfCountryBtn' +
    (!destFilter.country ? ' hasVal' : '') +
    '" data-lf="destCountry:">' +
    I('Globe') +
    '<span class="lfLabel">All (' +
    allIds.length +
    ')</span></button>' +
    entries(countries, (cid, [name, cc]) => {
      const on = destFilter.country === cid
      return (
        '<button type="button" class="lfBtn lfCountryBtn' +
        (on ? ' hasVal' : '') +
        '" data-lf="destCountry:' +
        cid +
        '" aria-pressed="' +
        on +
        '" title="' +
        esc(name) +
        '">' +
        flag(cc) +
        '<span class="lfLabel">' +
        esc(name) + ' (' + countryPlaces[cid].length + ')' +
        '</span></button>'
      )
    }) +
    '</div></div>'
  )
}
function destFilteredGrid() {
  const q = (destFilter.q || '').trim().toLowerCase()
  const ids = Object.keys(places).filter((pid) => {
    const cid = destPlaceCountry(pid)
    const [name, , region, desc] = places[pid]
    return (
      (!destFilter.country || cid === destFilter.country) &&
      (!q || (name + ' ' + region + ' ' + desc + ' ' + (countryNames[cid] || '')).toLowerCase().includes(q))
    )
  })
  if (!ids.length) {
    return (
      '<aside><h3>No destinations match</h3><p>Try another country or clear your search.</p>' +
      '<button type="button" class="btn" data-lf="destReset">Show all destinations</button></aside>'
    )
  }
  return features(places, ids)
}
function destinationIndex() {
  return (
    '<h1 class="sr">Explore Africa destinations</h1>' +
    (typeof mapTeaser === 'function' ? mapTeaser() : '') +
    block(destFilterBarMarkup() + '<div id="destResults">' + destFilteredGrid() + '</div>') +
    block(heading('Explore by country') + countryGrid()) +
    invite()
  )
}
function general(k) {
  if (k === 'booking' && policies.booking) return bookingGuide()
  if (policies[k]) {
    let [t, h, p, h2, p2] = policies[k]
    return block(
      tag('Policy summary') +
        '<h1>' +
        esc(t) +
        '</h1><br><h3>' +
        esc(h) +
        '</h3><p>' +
        esc(p) +
        '</p><h3>' +
        esc(h2) +
        '</h3><p>' +
        esc(p2) +
        '</p>' +
        action('contact', 'Contact the team'),
      'reading',
    )
  }
  switch (k) {
    case 'home':
      return landing()
    case 'safaris':
      return catalogue()
    case 'guide': return guideIndex()
    case 'journal': return travelJournal()
    case 'faq': return travelQuestions()
    case 'about':
      return (
        banner(
          87,
          'Our story',
          'One vehicle in Arusha.',
          'Nashivai began in 2019 with a single vehicle and small private safaris in northern Tanzania, growing into tailor-made journeys across six African countries.',
        ) +
        story(
          37,
          'Our people',
          'The people behind your trip',
          'Your specialist gets to know the places you care about and works with guides, cooks and camp teams to shape the journey.',
          'team',
          'Meet the team',
        ) +
        story(
          40,
          'Our purpose',
          'Visiting with care',
          'Our company story starts with a commitment to local communities and conservation. Discover the workshops and host-led visits in our collection.',
          'responsible',
          'How we travel',
          true,
        ) +
        invite()
      )
    case 'team':
      return (
        story(
          206,
          'Based in Arusha',
          'Meet the Nashivai team',
          'Our specialists help you decide how long to spend in each park and where to stay across East and Southern Africa. Share your interests and the pace you enjoy.',
          'contact',
          'Talk to our team',
        )
          .replace('<h2>', '<h1>')
          .replace('</h2>', '</h1>') +
        story(
          228,
          'On the road',
          'Your driver-guide',
          'A private guide can linger by a river, look for birds or pause for photographs. Talk through the next day together before you leave camp.',
          'safaris',
          'Explore trips',
          true,
        ) +
        block('<h2>On the road with Nashivai</h2><div class="fieldShots">' +
          map([[232, 'The team and the safari vehicle'], [14, 'Guests on safari'], [202, 'A view from the open roof']],
            ([id, caption]) => '<figure>' + photo(id) + '<figcaption>' + caption + '</figcaption></figure>') +
          '</div>') +
        invite()
      )
    case 'responsible':
      return (
        banner(
          83,
          'Our approach',
          'Travelling with care',
          'Start with the people who live here. Ask your host before photographing a visit or workshop.',
        ) +
        block(heading('Learn from local hosts') + features(experiences, ['culture', 'crafts', 'photography'])) +
        invite()
      )
    case 'reviews': {
      const liveReviews = Array.isArray(archive.reviews) ? archive.reviews : []
      const cardsHtml = liveReviews.length
        ? block(
            heading('Verified guest stories') +
              '<div class="reviewsGrid">' +
              map(liveReviews, (r) => {
                const stars = '★'.repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))
                return `<article class="reviewCard">
                  <div class="reviewMeta">
                    <span class="reviewStars" aria-label="${Number(r.rating) || 5} out of 5 stars">${stars}</span>
                    ${r.source ? '<span class="reviewSource">' + esc(r.source) + '</span>' : ''}
                  </div>
                  <blockquote>“${esc(r.quote)}”</blockquote>
                  <div class="reviewAuthor">
                    <b>${esc(r.guestName)}</b>
                    <span>${[r.country, r.tripTitle, r.travelDate].filter(Boolean).map(esc).join(' · ')}</span>
                  </div>
                </article>`
              }) +
              '</div>',
          )
        : ''
      return (
        story(
          244,
          'Guest reviews',
          'Hear from travellers',
          'Read real stories from guests who have explored East and Southern Africa with our guides, or visit our Tripadvisor listing to browse independent traveller reviews.',
          'contact',
          'Share your review',
        )
          .replace('<h2>', '<h1>')
          .replace('</h2>', '</h1>') +
        cardsHtml +
        block(
          '<div class="reviewFoot">' +
            ext(tripLink, 'Read Nashivai Safaris reviews on Tripadvisor') +
            action('plan', 'Plan your safari', 'btn gold') +
            '</div>',
        )
      )
    }
    case 'groups':
      return (
        banner(
          246,
          'Shared departures',
          'Join a group',
          'Travel with a small shared group departing from Arusha. Contact our team for upcoming dates and available seats.',
          action('contact', 'Ask about dates', 'btn gold'),
        ) + block(heading('Popular shared routes') + cards('22 29 02'))
      )
    case 'saved':
      return savedPage()
    case 'compare':
      return comparison()
    case 'all':
      return (
        headingPage(
          'Nashivai directory',
          'All pages',
          'Browse every destination, safari itinerary, experience, and travel guide across East and Southern Africa.',
        ) +
        block(
          grid(
            entries(groups, (name, list) =>
              panel(
                name,
                entries(list, (id, l) => rowLink(id, esc(l))),
              ),
            ),
          ),
        )
      )
    default:
      return plannerView(k)
  }
}
function savedPage() {
  const list = [...saved].map((id) => trips[id]).filter(Boolean)
  if (!list.length) {
    return (
      block(
        '<div class="savedEmpty">' +
          '<div class="savedEmptyMark" aria-hidden="true">' + I('Heart') + '</div>' +
          '<h1>No saved trips yet</h1>' +
          '<p>Tap the heart on any safari to shortlist routes you want to compare or plan with our team.</p>' +
          '<div class="savedEmptyBtns">' +
          action('safaris', 'Browse safaris', 'btn gold') +
          go('map', 'Open safari map ' + I('ArrowRight'), 'btn outline') +
          '</div>' +
        '</div>',
        'savedShell',
      ) +
      block(
        heading('Popular starting points', 'safaris', 'All safaris') +
          cards('22 02 26', 'swipeRow swipeTrips'),
        'savedPicks',
      )
    )
  }
  const countrySet = [...new Set(list.map((t) => t.country || 'tanzania'))]
  const countryLabel = countrySet.map((cid) => countryNames[cid] || cid).join(', ')
  const days = list.map((t) => t.days).filter(Number.isFinite)
  const minD = days.length ? Math.min(...days) : 0
  const maxD = days.length ? Math.max(...days) : 0
  const daysText = !minD ? '' : minD === maxD ? minD + (minD === 1 ? ' day' : ' days') : minD + '\u2013' + maxD + ' days'
  const stats = [
    list.length + (list.length === 1 ? ' itinerary' : ' itineraries'),
    countryLabel,
    daysText,
  ].filter(Boolean)

  return (
    block(
      '<div class="savedHeader">' +
        '<div class="savedTitle">' +
          '<h1>Saved trips</h1>' +
          '<div class="savedStats">' +
            map(stats, (s) => '<span>' + esc(s) + '</span>') +
          '</div>' +
        '</div>' +
        '<div class="savedActions">' +
          (list.length >= 2
            ? button('compareSaved', I('Grid2X2') + 'Compare top two', 'btn outline savedActBtn')
            : '') +
          button('planSaved', 'Plan with shortlist ' + I('ArrowRight'), 'btn gold savedActBtn') +
          button('clearSaved', 'Clear all', 'savedClearBtn') +
        '</div>' +
      '</div>' +
      grid(map(list, (t) => card(t.id)), 'savedCardsGrid') +
      '<div class="savedFoot">' +
        '<span>Saved in this browser session while you explore.</span>' +
        go('safaris', 'Browse more safaris ' + I('ArrowRight'), 'link') +
      '</div>',
      'savedShell',
    ) +
    invite()
  )
}
function view(k) {
  if (k === 'map') return safariMapPage()
  if (k === 'africa' || countries[k]) return countryPage(k)
  if (trips[k]) return packagePage(trips[k])
  if (places[k]) return placeGuide(k)
  if (experiences[k] || stays[k]) return experienceDetail(k)
  if (guides[k]) return guidePage(k)
  if (/^A\d\d$/.test(k)) return articlePage(Number(k.slice(1)) - 1)
  if (k === 'destinations') return destinationIndex()
  if (k === 'experiences' || k === 'stays') return experienceIndex(k)
  return general(k)
}
