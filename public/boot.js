async function start() {
  const response = await fetch('/api/catalogue')
  if (!response.ok) throw Error('Catalogue unavailable')
  const data = await response.json()
  if (typeof window.__bootNashivai === 'function') {
    window.__bootNashivai(data)
    return
  }
  throw Error('Storefront bundle missing')
}

start().catch(() => {
  const root = document.getElementById('screen')
  if (root) {
    root.innerHTML =
      '<main class="wrap block"><h1>We couldn\u2019t load the safari catalogue.</h1><p>Please refresh the page or try again in a moment.</p></main>'
  }
})
