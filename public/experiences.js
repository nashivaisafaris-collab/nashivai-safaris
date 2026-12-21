function experienceCover(key, small = false) {
  const guide = experienceGuides[key]
  const selected = info[key][1]
  if (!guide || selected !== guide.original) return selected
  return small ? 'experiences/' + key + '-small' : guide.cover
}

function experienceHero(key, label, title, description, actions, image) {
  const cover = photo(image, '', true)
  return `<div class="travelHero experienceHero experience-${key}">
    <div>${label}<h1>${esc(title)}</h1><p>${esc(description)}</p>
      <div class="experienceActions">${actions}</div>
    </div>
    ${key === 'migration' ? '<div class="experienceFilm">' + cover + '</div>' : cover}
  </div>`
}

function experienceJump(target, title) {
  return `<a href="#${target}" data-jump="${target}" class="link">${title} ${I('ChevronDown')}</a>`
}

function experienceIndex(key) {
  const lodging = key === 'stays'
  const entries = lodging ? stays : experiences
  const hero = experienceHero(key,
    tag(lodging ? 'After the game drive' : 'Ways to travel'),
    lodging ? 'Where to stay' : 'Safari experiences',
    lodging
      ? 'Compare waking up under canvas with a few nights at a lodge or by the sea. See how each stay fits into your route.'
      : 'Spend a morning tracking lions, learn a recipe in a local kitchen or walk the slopes of Kilimanjaro. Choose what you’d like to do and find a route that fits.',
    experienceJump('explore', lodging ? 'Compare stays' : 'Explore experiences') +
      action(lodging ? 'experiences' : 'stays', lodging ? 'All experiences' : 'Where to stay', 'link'),
    'experiences/' + key)
  const items = map(Object.keys(entries), id => {
    const [name, , region, summary] = entries[id]
    return go(id, `<div class="travelFrame">${photo(experienceCover(id, true))}</div>
      <small>${esc(region)}</small><h3>${esc(name)} ${I('ArrowUpRight')}</h3>
      <p>${esc(summary)}</p>`, 'experienceCard experience-' + id)
  })
  return travelLayout(hero + `<section class="travelGroup" id="explore">
    <h2>${lodging ? 'Compare stay styles' : 'What would you like to do?'}</h2>
    <div class="experienceList ${lodging ? 'stayList' : ''}">${items}</div>
    ${lodging ? stayPhotoNote : ''}
  </section>`)
}

const stayPhotoNote = '<p class="stayPhotoNote">Photos illustrate the style of stay. Ask us to confirm the property and room for your dates.</p>'

function experienceDetail(key) {
  const [name, , , intro, notes, ids] = info[key]
  const guide = experienceGuides[key]
  const parent = stays[key] ? 'stays' : 'experiences'
  const back = go(parent, I('ArrowLeft') + menus.Experiences[parent], 'link travelBack')
  const hasRoutes = ids.split(' ').some(id => trips[id])
  const hero = experienceHero(key, back, name, intro,
    action('plan', 'Plan my trip') + (hasRoutes ? experienceJump('routes', 'View routes') : ''),
    experienceCover(key))
  const tips = guide ? map(guide.tips, ([question, answer], i) =>
    toggle(esc(question), '<p>' + esc(answer) + '</p>', i === 0)) : ''
  const planning = `<section class="travelGroup experiencePlan">
    ${guide ? photo(guide.inset) : ''}
    <div class="travelTopic">
      <h2>${esc(guide?.title || 'Planning your visit')}</h2>
      <p>${esc(notes)}</p>
      ${tips}
      ${stays[key] && !notes?.includes('Images illustrate') ? stayPhotoNote : ''}
    </div>
  </section>`
  const related = guide?.related
  const links = `<div class="travelLinks">
    ${related && info[related] ? action(related, esc(info[related][0]), 'link') : ''}
    ${action('seasons', 'When to go', 'link')}
    ${key === 'trekking' ? action('gear', 'Mountain gear', 'link') : action('packing', 'Packing list', 'link')}
    ${action('contact', 'Ask a question', 'link')}
  </div>`
  const suggestions = hasRoutes ? `<section class="travelGroup experienceRoutes" id="routes">
    ${heading('Suggested routes', 'safaris', 'All trips')}${cards(ids)}
  </section>` : ''
  return travelLayout(hero + planning + links + suggestions)
}
