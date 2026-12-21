function countryGuide(id) {
  const [name, cc, pic, focus, lead, detail, region] = countries[id]
  const locations = countryPlaces[id]
  const journeys = tripsForCountry(id)
  const featured = (id === 'tanzania' ? ['T02', 'T22', 'T26'] : journeys.map(t => t.id)).filter(k => trips[k])
  const browse = button('countrySafaris:' + id, journeys.length + ' itineraries ' + I('ArrowRight'), 'link')
  return `<div class="countryCover wrap">
    <div>
      ${go('africa', flag(cc) + esc(region), 'countryRegion')}
      <h1>${esc(name)}</h1><p>${esc(lead)}</p>
      <div class="countryActions">
        ${button('jump:country-places', 'Explore ' + locations.length + ' places ' + I('ArrowRight'), 'btn')}
        ${browse}
      </div>
    </div>
    <figure>${photo(pic, '', true)}${button('credits', 'Photo credits', 'coverCredit')}</figure>
  </div>
  <div class="countryLinks wrap">
    ${button('jump:country-places', 'Places')}
    ${button('jump:country-time', 'When to go')}
    ${featured.length ? button('jump:country-routes', 'Itineraries') : ''}
    ${button('visit:' + id, 'Plan a trip ' + I('ArrowRight'))}
  </div>` +
    block(`<div id="country-places" class="guideTitle"><h2>${esc(focus)}</h2><p>${esc(detail)}</p></div>
        <div class="placeShelf">${map(locations, k => feature(k, places))}</div>
        <small class="imageNote">Photos illustrate the landscape and wildlife. Ask which locations fit your dates.</small>`) +
    wildlifeGuide(id) +
    (featured.length ? block('<div class="heading" id="country-routes"><h2>' + esc(name) +
      ' itineraries</h2>' + browse + '</div>' + cards(featured.slice(0, 3).join(' '))) : '') +
    invite()
}

function placeGuide(id) {
  const [name, image, region, intro, notes, links] = places[id]
  const country = destPlaceCountry(id)
  const countryName = esc(countryNames[country])
  const routes = links.split(' ').filter(code => trips[code])
  const otherPlaces = countryPlaces[country].filter(k => k !== id)
  const related = otherPlaces.sort((a, b) => {
    const score = k => Number(places[k][2] === region) + Number(places[k][5].split(' ').some(code => routes.includes(code)))
    return score(b) - score(a)
  }).slice(0, 3)
  const selections = routes.length ? routes : tripsForCountry(country).map(t => t.id)
  return banner(image, go(country, countryName) + ' / ' + esc(region), esc(name), esc(intro),
      button('visit:' + id, 'Add to my trip ' + I('ArrowRight'), 'btn gold'), 'placeCover') +
    block(`<div>
        ${go(country, flag(countries[country][1]) + 'Explore ' + countryName, 'countryRegion')}
        ${typeof mapPlaceLink === 'function' && Number.isFinite(placeEntries.find(p => p.id === id)?.lat) ? mapPlaceLink(id) : ''}
        <h2>Planning your visit</h2><p>${esc(notes)}</p>
        ${routes.length ? '' : '<p>Ask the team to include this stop in a custom itinerary.</p>'}
        ${action('contact', 'Ask a specialist', 'link')}
        <small class="imageNote">Illustrative photography · ${button('credits', 'View credits')}</small>
      </div>
      <div><h3>${countryName} by month</h3>${monthExplorer(country)}</div>`, 'placePlan') +
    (selections.length ? block(
      '<div class="heading"><h2>' + (routes.length ? 'Trips visiting ' + esc(name) : countryName + ' trips to customise') +
      '</h2>' + button('countrySafaris:' + country, 'All ' + countryName + ' trips ' + I('ArrowRight'), 'link') + '</div>' +
      cards(selections.slice(0, 3).join(' '))) : '') +
    (related.length ? block(heading('More in ' + countryName, country, 'Explore country') + features(places, related)) : '') +
    invite()
}
