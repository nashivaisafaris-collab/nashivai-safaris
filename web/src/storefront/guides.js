const policies = archive.settings?.policies
  ? Object.fromEntries(Object.entries(archive.settings.policies).map(([k, p]) =>
      [k, [p.title, p.heading1, p.body1, p.heading2, p.body2]]))
  : {
      terms: [
        'Terms & conditions',
        'Trip proposals',
        'Your proposed route, lodging, travel dates and inclusions belong together in a written itinerary. Check the names and dates before accepting.',
        'Changes to the route',
        'Ask how changes to camps, flights or park access may affect your journey and its cost.',
      ],
      privacy: [
        'Privacy notice',
        'Enquiry details',
        'Our planning and contact forms ask for your name, preferred contact details, and trip preferences so our team can prepare your tailored safari itinerary.',
        'Your choices',
        'We never sell or share your details with third-party marketers. Contact our team at any time to review, update, or remove your enquiry records.',
      ],
      booking: [
        'Booking & cancellation',
        'Before paying',
        'Ask for a dated plan showing the deposit, balance due date, cancellation windows and refund conditions.',
        'If plans change',
        'Contact our team with your travel dates and we will share the full written cancellation and rescheduling schedule for your chosen camps and permits.',
      ],
    }
const info = { ...places, ...experiences, ...stays }
const short = {
  T02: 'Tarangire & Ngorongoro',
  T22: 'The Great Migration',
  T26: 'Safari to Zanzibar',
  T01: 'Lake Manyara & Ngorongoro',
  T29: 'Machame Route',
  T30: 'Lemosho Route',
  T24: 'Wildlife photography',
}
const title = (t) => short[t.id] || t.title.replace(/^\d+[- ]Days? /i, '')
const stayLabel = (t) => t.type === 'Budget' ? 'Camping Safari' : t.style || t.type
const label = (t) => t.days + ' day' + (t.days > 1 ? 's' : '')
// Validated server-side as an https URL without quotes or angle brackets.
const tripLink = site.tripadvisor || 'https://www.tripadvisor.com/'
function routePlaces(t) {
  return placeEntries.filter(entry => entry.linkedTrips.includes(t.id)).map(entry => entry.id)
}
function stayTiers(t) {
  if (t.days === 1) return ''
  const mountain = t.type === 'Trekking' && t.country !== 'rwanda'
  const island = t.type === 'Zanzibar and Pemba'
  const options = mountain
    ? [
        ['kilimanjaro-camp', 'Mountain tents', 'On camping routes, confirm the tent, sleeping mat and equipment provided.'],
        [136, 'Shared huts', 'Marangu and Mount Meru use huts. Changing the type of stay can mean changing routes.'],
        [274, 'Before the climb', 'Ask about a lodge night before or after the trek.'],
      ]
    : island
      ? [
          [t.pic, 'Town hotel', 'Stay close to the historic streets and harbour of Stone Town.'],
          ['island-hotel', 'Beach resort', 'Compare room types, meals and beach access on the coast.'],
          [284, 'Private retreat', 'Ask about a villa or a smaller island lodge.'],
        ]
      : [
          [267, 'Budget camping', 'Ask about shared facilities and what to bring for a night under canvas.'],
          [278, 'Mid-range', 'Compare an en-suite tented camp with a lodge near the park.'],
          [274, 'Luxury lodge', 'Ask about private terraces, room views and included activities.'],
        ]
  return '<h3>Compare comfort levels</h3><p>These photos illustrate the options. Ask which stays are available on your route.</p>' +
    '<div class="tierGrid">' + map(options, ([image, name, text]) =>
      '<div class="tierCard">' + photo(image) + '<b>' + name + '</b><p>' + text + '</p></div>') + '</div>'
}
function lodging(t) {
  const hasStayTable = t.stayTable && t.stayTable.rows && t.stayTable.rows.length
  const hasLodging = Array.isArray(t.lodging) && t.lodging.length
  if (!hasStayTable && !hasLodging) return ''

  let body = ''
  const nights = Array.from({ length: t.days - 1 }, (_, i) => overnight(t, i))
  const amended = Object.values(t.journey || {}).some(item => item.stay || item.style)
  if (amended || nights.some(stay => stay.pending)) {
    body = map(nights, (stay, i) =>
      '<div class="rowlink"><b>Night ' + (i + 1) + '</b><span>' + esc(stay.name) +
        (stay.style ? '<br><small>' + esc(stay.style) + '</small>' : '') + '</span></div>')
  } else if (hasStayTable) {
    body =
      '<div class="tableWrap"><table class="dataTable"><thead><tr>' +
      map(t.stayTable.headers, (h) => '<th>' + esc(h) + '</th>') +
      '</tr></thead><tbody>' +
      map(
        t.stayTable.rows,
        (r) => '<tr>' + map(r, (cell) => '<td>' + esc(String(cell).replace(/^\+\d+ Photos /, '')) + '</td>') + '</tr>',
      ) +
      '</tbody></table></div>'
  } else {
    body = map(t.lodging, (item) => {
      const [d, s, l] = Array.isArray(item) ? item : ['Stay', item, '']
      return (
        '<div class="rowlink"><b>' +
        esc(d) +
        '</b><span>' +
        esc(s.replace(/^\+\d+ Photos /, '')) +
        (l ? '<br><small>' + esc(l) + '</small>' : '') +
        '</span></div>'
      )
    })
  }

  return (
    '<section id="sec-stays" class="pkgSection">' +
    '<h2>' +
    esc((t.stayTable && t.stayTable.title) || (t.type === 'Trekking' && t.country !== 'rwanda' ? 'Campsites & elevation' : 'Proposed accommodations')) +
    '</h2>' +
    '<p>Properties and camps below are drawn from the Nashivai route collection. Ask the team to confirm the property and room for each night before booking.</p>' +
    body +
    stayTiers(t) +
    '<div style="margin-top:16px">' +
    rowLink('stays', 'Explore all safari accommodation styles') +
    '</div></section>'
  )
}
function inclusions(t) {
  const inc = Array.isArray(t.includes) ? t.includes : []
  const exc = Array.isArray(t.excludes) ? t.excludes : []
  const notes = Array.isArray(t.notes) ? t.notes : []
  const tipping = Array.isArray(t.tipping) ? t.tipping : []

  const comparison =
    inc.length || exc.length
      ? '<div class="incGrid">' +
        (inc.length
          ? '<div class="incCard yes"><h3>' +
            I('CircleCheck') +
            'Included in this route</h3><ul>' +
            map(inc, (v) => '<li>' + I('Check') + '<span>' + esc(v) + '</span></li>') +
            '</ul></div>'
          : '') +
        (exc.length
          ? '<div class="incCard no"><h3>' +
            I('X') +
            'Not included</h3><ul>' +
            map(exc, (v) => '<li>' + I('X') + '<span>' + esc(v) + '</span></li>') +
            '</ul></div>'
          : '') +
        '</div>'
      : '<p>Ask for a written breakdown of transfers, meals, equipment, guides and applicable fees for your chosen dates.</p>'

  const extras =
    notes.length || tipping.length
      ? '<div class="notesGrid">' +
        (notes.length
          ? '<div class="noteBox"><h4>' +
            I('Info') +
            'Important trip notes</h4><ul>' +
            map(notes, (v) => '<li>' + esc(v) + '</li>') +
            '</ul></div>'
          : '') +
        (tipping.length
          ? '<div class="noteBox"><h4>' +
            I('HandHeart') +
            'Recommended tipping guidelines</h4><ul>' +
            map(tipping, (v) => '<li>' + esc(v) + '</li>') +
            '</ul></div>'
          : '') +
        '</div>'
      : ''

  return (
    '<section id="sec-included" class="pkgSection">' +
    '<h2>What’s included &amp; excluded</h2>' +
    '<p>Always review your final dated plan from our team for exact park fees, transfers, meals and optional activities.</p>' +
    comparison +
    extras +
    '</section>'
  )
}
