// Suggestions are editorial matches, never an availability filter.
function wildlifeNote(country, month, list) {
  const season = COUNTRY_META[country]?.seasons[month]
  if (!season) return ''
  const { heading, description, routes } = season
  const matching = routes.filter(id => trips[id] && (!list || list.some(t => t.id === id)))
  if (list && !matching.length) return ''
  return `<div class="wildlifeNote" aria-live="polite">
    <small>${esc(countryNames[country])} in ${FP_MONTH_NAMES[month]} · ${esc(SEASON_LABELS[season.tone])}</small>
    <h3>${esc(heading)}</h3>
    <p>${esc(season.tip)} ${esc(description)}</p>
    ${map(matching.slice(0, 2), id => action(id, label(trips[id]) + ' · ' + esc(title(trips[id])), 'link'))}
  </div>`
}

function seasonalResults(country, list) {
  const selected = fpActiveSeason(country)
  if (!selected || !country) return ''
  const note = wildlifeNote(country, selected.idx, list)
  return note ? '<div class="seasonMatch">' + note + '</div>' : ''
}

function monthExplorer(country = 'tanzania') {
  const month = fpActiveSeason(country)?.idx ?? new Date().getMonth()
  return `<div class="monthExplorer" data-country="${country}">
    <div class="monthChoices" role="group" aria-label="Preview wildlife by month">
      ${map(FP_MONTH_SHORT, (name, i) =>
        `<button type="button" data-do="previewMonth:${i}" aria-pressed="${i === month}" aria-label="${FP_MONTH_NAMES[i]}">
          <span class="monthShort">${name}</span><span class="monthFull">${FP_MONTH_NAMES[i]}</span>
        </button>`)}
    </div>
    ${wildlifeNote(country, month)}
    <small>Wildlife sightings vary. Exploring months won’t change your trip dates.</small>
  </div>`
}

function previewMonth(item, month) {
  const explorer = item.closest('.monthExplorer')
  if (!explorer || !FP_MONTH_NAMES[month]) return
  for (const el of explorer.querySelectorAll('button')) el.setAttribute('aria-pressed', el === item)
  explorer.querySelector('.wildlifeNote').outerHTML = wildlifeNote(explorer.dataset.country, month)
}

function wildlifeGuide(country = 'tanzania') {
  const cover = country === 'tanzania' ? 'elephant-drive' :
    countryPlaces[country].map(k => places[k][1]).find(pic => pic !== countries[country][2]) || countries[country][2]
  return block(
    '<div id="country-time"><h2>When to visit ' + countryNames[country] + '</h2>' +
      photo(cover) + '</div>' + monthExplorer(country),
    'seasons wildlifeGuide',
  )
}
