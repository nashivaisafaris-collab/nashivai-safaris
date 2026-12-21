const profiles = archive.destinations.filter(item => item.country === item.id)
const countries = Object.fromEntries(profiles.map(({id, name, flag, pic, region, summary, notes, area}) =>
  [id, [name, flag, pic, region, summary, notes, area]],
))
const countryPlaces = Object.fromEntries(profiles.map(({id}) =>
  [id, placeEntries.filter(p => p.country === id).map(p => p.id)],
))

const countryNames = Object.fromEntries(Object.entries(countries).map(([id, [name]]) => [id, name]))
menus.Destinations = { africa: 'Explore Africa', destinations: 'All ' + placeEntries.length + ' places', ...countryNames }
mobileNav.africa = 'Explore Africa'

function tripsForCountry(id) {
  return Object.values(trips).filter((t) => (t.country || 'tanzania') === id)
}

function countryGrid() {
  return (
    '<div class="countries">' +
    entries(countries, (id, [name, cc, pic]) => {
      const count = tripsForCountry(id).length
      return go(
        id,
        photo(pic) +
          flag(cc) +
          '<div><small>' +
          countryPlaces[id].length + ' places &middot; ' + count +
          (count === 1 ? ' safari' : ' safaris') +
          '</small><h3>' +
          name +
          '</h3></div>' +
          I('ArrowUpRight'),
        'country',
      )
    }) +
    '</div>'
  )
}

function africaComparisonTable() {
  const rows = [
    ['Tanzania', 'Jun\u2013Oct & Jan\u2013Mar', 'Great Migration, Ngorongoro, Kilimanjaro, Zanzibar', 'Kilimanjaro (JRO) / Zanzibar (ZNZ)'],
    ['Kenya', 'Jul\u2013Oct & Jan\u2013Feb', 'Maasai Mara big cats, Amboseli elephants, Laikipia', 'Nairobi (NBO) / Wilson (WIL)'],
    ['Rwanda', 'Jun\u2013Sep & Dec\u2013Feb', 'Volcanoes mountain gorillas, Nyungwe rainforest', 'Kigali International (KGL)'],
    ['Uganda', 'Jun\u2013Aug & Dec\u2013Feb', 'Bwindi gorillas, Kibale chimps, Kazinga Channel', 'Entebbe (EBB) / Kigali (KGL)'],
    ['Botswana', 'May\u2013Oct & Nov\u2013Mar', 'Okavango mokoro channels, Moremi, Chobe River', 'Maun (MUB) / Kasane (BBK)'],
    ['South Africa', 'May\u2013Sep & Nov\u2013Mar', 'Greater Kruger Big Five, Cape Town, Garden Route', 'Johannesburg (JNB) / Cape Town (CPT)'],
  ]
  return block(
    '<h2>Compare East &amp; Southern Africa</h2>' +
      '<p>Choose a single destination or link two countries into one seamless journey. Compare peak wildlife seasons, signature landscapes and main arrival hubs across our six safari destinations.</p>' +
      '<div class="tableWrap"><table class="dataTable"><thead><tr>' +
      '<th>Country</th><th>Peak Season</th><th>Signature Experiences</th><th>Arrival Hub</th>' +
      '</tr></thead><tbody>' +
      map(rows, (r) => '<tr>' + map(r, (c) => '<td>' + esc(c) + '</td>') + '</tr>') +
      '</tbody></table></div>',
  )
}

function countryPage(id) {
  if (id === 'africa')
    return (
      headingPage(
        'Destinations',
        'Where in Africa?',
        'Explore our six private safari destinations across East and Southern Africa, from the Serengeti and Maasai Mara to gorilla forests, the Okavango Delta and the Cape.',
      ) +
      (typeof mapTeaser === 'function' ? mapTeaser() : '') +
      block(countryGrid()) +
      africaComparisonTable() +
      howToPlan() +
      invite()
    )

  return countryGuide(id)
}

function howToPlan() {
  return block(
    heading('How we plan your safari', 'plan', 'Start planning') +
      grid(
        map(
          [
            [
              'MapPinned',
              'Choose your priorities',
              'Pick a few places, your dates and who\u2019s coming. Unsure where to start? Share the wildlife or experiences that matter most.',
            ],
            [
              'Route',
              'Shape the route',
              'Discuss driving time, nights in each park and where you want to sleep. Compare a camp with a lodge before choosing.',
            ],
            [
              'NotebookText',
              'Review your plan',
              'Check the day-by-day plan, camp names, transfers, meals and fees in writing before confirming.',
            ],
          ],
          ([icon, s, d], i) =>
            '<div class="step"><div class="split">' +
            I(icon) +
            '<b>0' +
            (i + 1) +
            '</b></div><h3>' +
            s +
            '</h3><p>' +
            d +
            '</p></div>',
        ),
        'swipeRow swipeSteps',
      ),
  )
}
function seasonalGuide() {
  return block(
    '<div><h2>When would you like to go?</h2>' +
      photo('elephant-drive') + action('seasons', 'See the seasonal guide', 'link') +
      '</div>' + monthExplorer(),
    'seasons wildlifeGuide',
  )
}
function trustFooter() {
  return (
    '<div class="trust"><div><h4>Travel with confidence</h4>' +
    rowLink('reviews', 'Traveller feedback') +
    rowLink('booking', 'Booking & cancellation') +
    rowLink('faq', 'Before you book') +
    '</div><div><h4>Talk to our team</h4><a class="call" href="' + telHref(site.phone) + '">' +
    I('Phone') +
    ' ' + esc(site.phone) + '</a><p>Arusha, Tanzania \u00b7 East Africa Time</p><div class="social">' +
    (site.instagram ? ext(esc(site.instagram), '<img class="socialIcon" src="/assets/icons/social-instagram.svg?v=1" alt="" width="20" height="20" aria-hidden="true">' + 'Instagram') : '') +
    (site.linkedin ? ext(esc(site.linkedin), '<img class="socialIcon" src="/assets/icons/social-linkedin.svg?v=1" alt="" width="20" height="20" aria-hidden="true">' + 'LinkedIn') : '') +
    (site.tripadvisor ? ext(esc(site.tripadvisor), '<img class="socialIcon" src="/assets/icons/social-tripadvisor.svg?v=1" alt="" width="20" height="20" aria-hidden="true">' + 'Tripadvisor') : '') +
    '</div></div><form id="newsletter"><h4>Safari notes by email</h4><input name="name" aria-label="Your name" placeholder="Your name" autocomplete="given-name" required maxlength="120"><div class="row"><input type="email" name="email" placeholder="Your email" aria-label="Your email" required maxlength="254"><button class="btn">Sign up</button></div><small>Seasonal wildlife updates from our team. ' +
    go('privacy', 'Privacy notice') +
    '</small><output role="status"></output></form></div>'
  )
}
