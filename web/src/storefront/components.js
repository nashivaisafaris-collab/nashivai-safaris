const feature = (k, o = info) => {
  let [s, n, l] = o[k]
  if (o === experiences || o === stays) n = experienceCover(k, true)
  return go(
    k,
    photo(n) + '<div><small>' + esc(l) + '</small><h3>' + esc(s) + '</h3></div><i>' + I('ArrowUpRight') + '</i>',
    'feature',
  )
}
const features = (o, ids = Object.keys(o), cls = '') => grid(map(ids, (k) => feature(k, o)), cls)
const heart = (id) =>
  button(
    'heart:' + id,
    I('Heart'),
    'heart ' + (saved.has(id) ? 'on' : ''),
    saved.has(id) ? 'Remove from saved trips' : 'Save trip',
  )
function card(id) {
  let t = trips[id]
  if (!t) return ''
  const stops = Array.isArray(t.stops) && t.stops.length ? t.stops.slice(0, 4) : []
  const highlights = Array.isArray(t.highlights) && t.highlights.length ? t.highlights.slice(0, 2) : []
  const badgeLabel = stayLabel(t)
  const countryId = t.country || 'tanzania'
  const countryLabel =
    typeof countryNames !== 'undefined' && countryNames[countryId] ? countryNames[countryId] : ''
  return (
    '<article class="trip">' +
    '<div class="shot">' +
    go(
      id,
      photo(t.pic) + '<span>' + esc(badgeLabel) + '</span>',
      'shotLink',
    ) +
    heart(id) +
    '</div>' +
    go(
      id,
      '<div class="copy"><small>' +
        I('Clock3') +
        label(t) +
        ' <em></em> ' +
        esc(t.type) +
        (countryLabel && countryId !== 'tanzania' ? ' <em></em> ' + esc(countryLabel) : '') +
        '</small><h3>' +
        esc(title(t)) +
        '</h3>' +
        (stops.length
          ? '<div class="cardStops">' + I('Route') + '<span>' + esc(stops.join(' \u00b7 ')) + '</span></div>'
          : '') +
        (highlights.length
          ? '<ul class="cardBullets">' +
            map(highlights, (h) => '<li>' + I('Check') + '<span>' + esc(h) + '</span></li>') +
            '</ul>'
          : '') +
        '<div class="cardFooter">' +
        (Number.isFinite(t.fromPrice)
          ? '<div class="cardPrice"><small>From</small><div><b>' + usd(t.fromPrice) + '</b><span>/ person</span></div></div>'
          : '<div class="cardPrice"><small>Rate</small><div><b class="onReq">On request</b></div></div>') +
        '<span class="cardCta">View itinerary ' +
        I('ArrowUpRight') +
        '</span></div></div>',
      'copyLink',
    ) +
    button('custom:' + id, 'Customise this trip ' + I('ArrowUpRight'), 'quoteLink') +
    '</article>'
  )
}
const cards = (ids, cls = '') =>
  grid(
    map(
      ids
        .split(' ')
        .filter(Boolean)
        .map((i) => (/^[A-Z]\d{2}$/.test(i) ? i : 'T' + i)),
      card,
    ),
    cls,
  )
const rowLink = (id, s) => go(id, s + I('ChevronRight'), 'rowlink')
const panel = (s, body) => '<aside><h3>' + s + '</h3>' + body + '</aside>'
const banner = (n, a, b, desc, cta = '', c = '') =>
  '<div class="banner ' +
  c +
  '">' +
  (c === 'hero' && slide === 0
    ? '<picture class="opener"><source media="(max-width:620px)" srcset="/media/journey-mobile.webp"><img class="photo" src="/media/journey.webp" alt="Elephants on the plains at sunrise" fetchpriority="high"></picture>'
    : photo(n, '', true)) +
  '<div>' +
  (a ? tag(a) : '') +
  '<h1>' +
  b +
  '</h1><p>' +
  desc +
  '</p>' +
  cta +
  '</div></div>'
const story = (n, a, b, desc, id, s, rev = false) =>
  block(
    photo(n) + '<div><h2>' + b + '</h2><p>' + desc + '</p>' + action(id, s) + '</div>',
    'story' + (rev ? ' rev' : ''),
  )
const invite = () =>
  '<div class="invite wrap"><div>' +
  '<h2>Tell us what you\u2019d love to see.</h2></div>' +
  action('plan', 'Plan my trip', 'btn gold') +
  '</div>'
const toggle = (t, s, open = false, idAttr = '') =>
  '<details class="fold"' +
  (idAttr ? ' id="' + idAttr + '"' : '') +
  (open ? ' open' : '') +
  '><summary>' +
  t +
  I('Plus') +
  '</summary><div class="foldBody">' +
  s +
  '</div></details>'
const input = (name, s, options, selected = '') =>
  '<label>' +
  s +
  '<select name="' +
  name +
  '">' +
  map(options, (o) => {
    let [v, l] = Array.isArray(o) ? o : [o, o]
    return '<option value="' + esc(v) + '" ' + (v === selected ? 'selected' : '') + '>' + l + '</option>'
  }) +
  '</select></label>'
const months = [
  'Flexible dates',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const group = ['Solo', '2 travellers', '3 travellers', '4 travellers', '5 travellers', '6+ travellers']
const articlesGrid = (ids, cls = '') =>
  grid(
    map(ids, (i) => {
      let [id, s, body, n] = articles[i]
      return go(
        id,
        photo(journalPhoto(id, n)) +
          '<small>Journal &nbsp; / &nbsp; ' +
          (i === 14 ? 'Field note' : 'Field story') +
          '</small><h3>' +
          esc(s) +
          ' ' +
          I('ArrowUpRight') +
          '</h3>',
        'article',
      )
    }),
    cls,
  )
const specials = ['22', '02', '26']
function landing() {
  const savedSlides = Array.isArray(archive.settings?.heroSlides) && archive.settings.heroSlides.length === 4
    ? archive.settings.heroSlides
    : [
        { pic: 72, kicker: 'Private African safaris', headline: 'Africa, at\nyour own pace.', description: 'Private safaris across six African destinations, built around you.' },
        { pic: 199, kicker: 'Explore Africa', headline: 'Follow the\nelephant herds.', description: 'Guided days among Tarangire’s baobabs and elephant country.' },
        { pic: 36, kicker: 'Explore Africa', headline: 'Follow the\nmigration.', description: 'Timed around the Serengeti’s seasonal herd crossings.' },
        { pic: 172, kicker: 'Explore Africa', headline: 'Slow days by\nthe ocean.', description: 'Pair the plains with Zanzibar’s beaches and spice lanes.' },
      ]
  const currentSlide = savedSlides[slide] || savedSlides[0]
  const headlineHtml = esc(currentSlide.headline).replaceAll('\n', '<br>')
  return (
    banner(
      currentSlide.pic,
      esc(currentSlide.kicker),
      headlineHtml,
      esc(currentSlide.description),
      action('map', 'Open safari map', 'btn gold') +
        go('safaris', 'View safaris ' + I('ArrowUpRight'), 'storylink') +
        '<div class="slide">' +
        button('prev', I('ChevronLeft'), '', 'Previous scene') +
        button('next', I('ChevronRight'), '', 'Next scene') +
        '</div>',
      'hero',
    ) +
    finderBar() +
    block(heading('Explore Africa', 'africa', 'All countries') + countryGrid()) +
    block(
      heading('Journeys to start with', 'safaris', 'View all safaris') +
        cards(specials.join(' '), 'swipeRow swipeTrips'),
    ) +
    '<div class="tint">' +
    block(
      heading('From the plains to the coast', 'destinations', 'All destinations') +
        features(places, ['serengeti', 'ngorongoro', 'zanzibar'], 'swipeRow swipeFeatures'),
    ) +
    '</div>' +
    howToPlan() +
    story(
      14,
      'Our story',
      'It started with one vehicle in Arusha.',
      'In 2019, Nashivai began taking small groups out on private safaris. Today we still start with a conversation about the wildlife, places and people you want to get to know.',
      'team',
      'Meet the team',
    ) +
    block(
      heading('Make the trip yours', 'experiences', 'All experiences') +
        features(experiences, ['photography', 'culture', 'trekking'], 'swipeRow swipeFeatures'),
    ) +
    story(
      114,
      'Where to stay',
      'What happens after sunset?',
      'Dinner by the tent, an early night at a lodge or a few days at a beach villa. Explore the different ways to end a day out in Africa.',
      'stays',
      'Compare stays',
      true,
    ) +
    seasonalGuide() +
    block(
      heading('Stories from the field', 'journal', 'Read the journal') +
        articlesGrid([10, 2, 4], 'swipeRow swipeArticles'),
    ) +
    block(heading('Before you go', 'faq', 'All questions') + questions([3, 5, 10])) +
    invite()
  )
}
const categories = [...new Set(Object.values(trips).map((t) => t.type))]
