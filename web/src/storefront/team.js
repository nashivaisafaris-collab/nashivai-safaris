const teamPhotos = [
  [232, 'Ready for a game drive'],
  [231, 'At the Ngorongoro gate'],
  [216, 'Watching wildlife together'],
  [236, 'A stop at the viewpoint'],
]

const teamRoles = [
  {
    title: 'Safari specialists', pic: 37,
    text: 'Would you rather spend another night in the Serengeti or visit a second park? Your specialist walks you through the drive times, camps and costs of each option.',
    link: 'plan', label: 'Plan my trip',
  },
  {
    title: 'Driver-guides', pic: 11,
    text: 'Over breakfast, tell your guide what caught your eye yesterday. You might return to a river crossing, follow fresh tracks or spend the morning looking for birds.',
    link: 'safaris', label: 'Explore safaris',
  },
  {
    title: 'Local guides', pic: 228,
    text: 'How can you tell a buffalo from a wildebeest by its horns? On a walk, your local guide shows you what to look for, from the shape of a skull to tracks in the sand.',
    link: 'experiences', label: 'Browse experiences',
  },
]

function teamPage() {
  return `<div class="wrap teamPage">
    <div class="teamHero">
      <div class="teamIntro">
        ${tag('Tanzania · Since 2019')}
        <h1>Meet the <span>Nashivai team</span></h1>
        <p>First light over the crater or elephants at the river? Tell us what you’d wake up early for and we’ll plan your days around it.</p>
        <div class="experienceActions">
          ${action('contact', 'Talk to our team')}
          ${go('about', 'Our story ' + I('ArrowUpRight'), 'link')}
        </div>
      </div>
      <div class="teamGallery" role="region" aria-label="On the road with Nashivai" aria-roledescription="carousel">
        <div class="teamFrames" tabindex="0" role="group" aria-label="Team photos">
          ${map(teamPhotos, ([pic], index) => photo(pic, '', index === 0))}
        </div>
        <div class="teamControls">
          <div class="teamCaption" aria-live="polite" aria-atomic="true">
            <span class="sr">1 of ${teamPhotos.length}. </span>${teamPhotos[0][1]}
          </div>
          <div class="teamMarkers" aria-hidden="true">
            ${map(teamPhotos, (_, index) => '<span' + (index ? '' : ' class="current"') + '></span>')}
          </div>
          <div class="teamButtons">
            <button type="button" aria-label="Previous photo">${I('ArrowLeft')}</button>
            <button type="button" aria-label="Next photo">${I('ArrowRight')}</button>
          </div>
        </div>
      </div>
    </div>

    <section class="teamRoles" aria-labelledby="teamRolesTitle">
      <h2 id="teamRolesTitle">Who you’ll travel with</h2>
      <div class="teamProfiles">
        ${map(teamRoles, role => `<article>
          <div class="teamPortrait">${photo(role.pic)}</div>
          <h3>${role.title}</h3>
          <p>${role.text}</p>
          ${action(role.link, role.label, 'link')}
        </article>`)}
      </div>
    </section>

    <section class="teamOrigin" aria-labelledby="teamOriginTitle">
      <div class="teamFounder">${photo(10)}</div>
      <div>
        ${tag('Our founder')}
        <h2 id="teamOriginTitle">It started with one vehicle</h2>
        <p>Our founder started Nashivai in 2019 with a single vehicle and small private safaris in northern Tanzania. Today we plan trips across six African countries, and we still start by asking how you’d like to spend your time.</p>
        ${action('about', 'Read our story', 'link')}
      </div>
    </section>
  </div>` + invite()
}

function setupTeamGallery() {
  const gallery = document.querySelector('.teamGallery')
  const rail = gallery.querySelector('.teamFrames')
  const markers = gallery.querySelectorAll('.teamMarkers span')
  const caption = gallery.querySelector('.teamCaption')
  const [prev, next] = gallery.querySelectorAll('button')
  let currentPhoto = 0
  let targetPhoto = null

  function step(delta, keyboard) {
    // Consecutive clicks can arrive before the first scroll has finished.
    const from = targetPhoto ?? currentPhoto
    const index = (from + delta + teamPhotos.length) % teamPhotos.length
    const wrap = Math.abs(index - from) > 1
    targetPhoto = index
    rail.scrollTo({
      left: index * rail.clientWidth,
      behavior: keyboard || wrap || motionPref.matches ? 'instant' : 'smooth',
    })
  }
  prev.onclick = event => step(-1, event.detail === 0)
  next.onclick = event => step(1, event.detail === 0)
  rail.onpointerdown = rail.onwheel = () => { targetPhoto = null }
  rail.onkeydown = event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    step(event.key === 'ArrowLeft' ? -1 : 1, true)
  }
  // Native swipe, keyboard and button navigation all update the same caption.
  rail.onscroll = () => {
    const index = Math.max(0, Math.min(teamPhotos.length - 1, Math.round(rail.scrollLeft / rail.clientWidth)))
    if (index === targetPhoto) targetPhoto = null
    if (index === currentPhoto) return
    markers[currentPhoto].classList.remove('current')
    currentPhoto = index
    markers[index].classList.add('current')
    caption.innerHTML = `<span class="sr">${index + 1} of ${teamPhotos.length}. </span>${teamPhotos[index][1]}`
  }
}
