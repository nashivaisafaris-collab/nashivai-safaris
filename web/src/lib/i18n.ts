'use client'

export interface LanguageOption {
  code: string
  flag: string
  label: string
  short: string
  rtl?: boolean
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', flag: 'gb', label: 'English', short: 'EN' },
  { code: 'fr', flag: 'fr', label: 'Français', short: 'FR' },
  { code: 'de', flag: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'es', flag: 'es', label: 'Español', short: 'ES' },
  { code: 'it', flag: 'it', label: 'Italiano', short: 'IT' },
  { code: 'zh', flag: 'cn', label: '简体中文', short: 'ZH' },
  { code: 'ru', flag: 'ru', label: 'Русский', short: 'RU' },
  { code: 'ar', flag: 'sa', label: 'العربية', short: 'AR', rtl: true },
  { code: 'ko', flag: 'kr', label: '한국어', short: 'KO' },
  { code: 'ja', flag: 'jp', label: '日本語', short: 'JA' },
]

export const LANGUAGE_STORAGE_KEY = 'nashivai:preferred-language:v1'
const DICT_VERSION = '2026-04-v3'

// Map UI labels to keys that exist in /assets/languages/*.json
const KEY_ALIASES: Record<string, string> = {
  'Safaris': 'Safaris',
  'All Safaris': 'Africa safaris',
  'Map': 'Safari map',
  'Safari Map': 'Safari map',
  'Plan your trip': 'Plan my trip',
  'Plan Your Trip': 'Plan my trip',
  'Field Journal': 'Journal',
  'Saved Safaris': 'Saved trips',
  'Compare': 'Compare trips',
  'Safari Comparison': 'Compare trips',
  'Continue exploring': 'Back to map',
  'Add to my trip': 'Add to my trip',
  'Explore': 'Explore',
  'Clear': 'Clear all',
  'Close': 'Close',
  'Search': 'Search',
  'Menu': 'Menu',
  'Language': 'Language',
  'Six countries': 'All countries',
  'Speak with Nashivai': 'Contact us',
  'Submit safari': 'Send request',
  'Guide': 'Travel guide',
  'Find safaris': 'Safaris',
  "Who's going": 'Who is travelling',
  'Destinations & Seasons': 'Destinations',
  'Experiences & Camps': 'Experiences',
  'Contact Us': 'Contact',
  'Open map': 'Open safari map',
  'Open safari map': 'Open safari map',
  'All Africa': 'All',
  'View': 'View itinerary',
}

const TRANSLATED_ATTRIBUTES = ['title', 'alt', 'placeholder', 'aria-label'] as const

const MONTH_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

type UnitKey =
  | 'day' | 'days'
  | 'night' | 'nights'
  | 'safari' | 'safaris'
  | 'trip' | 'trips'
  | 'reserve' | 'reserves'
  | 'place' | 'places'
  | 'country' | 'countries'
  | 'adult' | 'adults'
  | 'child' | 'children'
  | 'traveller' | 'travellers'
  | 'guest' | 'guests'
  | 'month' | 'months'
  | 'route' | 'routes'
  | 'stay' | 'stays'
  | 'experience' | 'experiences'
  | 'stop' | 'stops'
  | 'review' | 'reviews'
  | 'item' | 'items'
  | 'itinerary' | 'itineraries'
  | 'selected'

interface LangGrammar {
  compactNum: boolean
  to: string
  step: (n: string) => string
  day: (n: string) => string
  fromPrice: (price: string, pp: boolean) => string
  underPrice: (price: string, pp: boolean) => string
  priceRange: (a: string, b: string, pp: boolean) => string
  pricePlus: (price: string, pp: boolean) => string
  peak: (window: string) => string
  explore: (target: string) => string
  exploreAll: (n: string, unit: string) => string
  planFor: (m: string) => string
  safarisTimedFor: (m: string, country?: string) => string
  wildlifeAcross: (n: string, m: string) => string
  mappedReserves: (n: string, m: string) => string
  mappedAndCurated: (p: string, s: string) => string
  distinctLandscapes: (n: string) => string
  planCountrySafari: (country: string) => string
  planAround: (target: string) => string
  reservesAndIslands: (country: string) => string
  openPlan: (n: string) => string
  tripStops: (n: string) => string
  stopsAddedOpenPlan: (n: string) => string
  compareRatio: (a: string, b: string) => string
  compareCount: (n: string) => string
  savedReadyCompare: (n: string) => string
  attachShortlist: (n: string) => string
  addedFromMap: (n: string) => string
  moreCount: (n: string) => string
  routesSwipe: (n: string) => string
  pairedSafaris: (n: string) => string
  minRead: (n: string) => string
  submittedOn: (date: string) => string
  rememberedDays: (n: string, inBrowser: boolean) => string
  briefReceivedRef: (ref: string) => string
  messageReceivedRef: (ref: string) => string
  basedOnParty: (adults: string, children?: string) => string
  estTotalTravellers: (n: string) => string
  ofThreeSelected: (n: string) => string
  langSetTo: (label: string) => string
  compactDay: (range: string) => string
  peopleTier: (range: string) => string
  lodgesIn: (place: string) => string
  parksIn: (country: string) => string
  moreReservesIn: (country: string) => string
  allNCountries: (n: string) => string
  allNReserves: (n: string) => string
  peakGreat: (peak: string, great: string) => string
  countryGuide: (country: string) => string
  keyReservesIn: (country: string) => string
  allCountrySafaris: (country: string) => string
  answersAcrossTopics: (a: string, t: string) => string
  units: Record<UnitKey, string>
}

const GRAMMAR: Record<string, LangGrammar> = {
  fr: {
    compactNum: false,
    to: 'à',
    step: (n) => `Étape ${n}`,
    day: (n) => `Jour ${n}`,
    fromPrice: (p, pp) => `Dès ${p}${pp ? ' / pers.' : ''}`,
    underPrice: (p, pp) => `Moins de ${p}${pp ? ' / pers.' : ''}`,
    priceRange: (a, b, pp) => `${a} à ${b}${pp ? ' / pers.' : ''}`,
    pricePlus: (p, pp) => `${p}+${pp ? ' / pers.' : ''}`,
    peak: (w) => `Haute saison : ${w}`,
    explore: (x) => `Explorer ${x}`,
    exploreAll: (n, u) => `Voir les ${n} ${u}`,
    planFor: (m) => `Planifier en ${m}`,
    safarisTimedFor: (m, c) => (c ? `Safaris en ${m} (${c})` : `Safaris idéaux en ${m}`),
    wildlifeAcross: (n, m) => `Faune et temps forts dans ${n} pays en ${m}.`,
    mappedReserves: (n, m) => `${n} réserves cartographiées dans ${m} pays de safari.`,
    mappedAndCurated: (p, s) => `${p} réserves cartographiées et ${s} camps et lodges sélectionnés.`,
    distinctLandscapes: (n) => `${n} pays, des paysages uniques`,
    planCountrySafari: (c) => `Planifier un safari : ${c}`,
    planAround: (x) => `Planifier autour de : ${x}`,
    reservesAndIslands: (c) => `Réserves et îles (${c})`,
    openPlan: (n) => `Ouvrir le projet (${n})`,
    tripStops: (n) => `Étapes (${n})`,
    stopsAddedOpenPlan: (n) => `${n} étapes ajoutées · Ouvrir le projet`,
    compareRatio: (a, b) => `Comparer (${a}/${b})`,
    compareCount: (n) => `Comparer (${n})`,
    savedReadyCompare: (n) => `Enregistrés à comparer (${n})`,
    attachShortlist: (n) => `Joindre depuis vos favoris (${n})`,
    addedFromMap: (n) => `${n} ajoutés depuis la carte`,
    moreCount: (n) => `+${n} de plus`,
    routesSwipe: (n) => `${n} circuits · glisser`,
    pairedSafaris: (n) => `${n} safaris associés`,
    minRead: (n) => `${n} min de lecture`,
    submittedOn: (d) => `Envoyé le ${d}`,
    rememberedDays: (n, b) => (b ? `Mémorisé dans ce navigateur pendant ${n} jours` : `Mémorisé pendant ${n} jours`),
    briefReceivedRef: (r) => `Demande de safari reçue (${r})`,
    messageReceivedRef: (r) => `Message reçu (${r})`,
    basedOnParty: (a, c) => `Pour ${a} ${a === '1' ? 'adulte' : 'adultes'}${c ? ` + ${c} ${c === '1' ? 'enfant' : 'enfants'}` : ''}`,
    estTotalTravellers: (n) => `Total estimé pour ${n} ${n === '1' ? 'voyageur' : 'voyageurs'}`,
    ofThreeSelected: (n) => `${n} sur 3 safaris sélectionnés`,
    langSetTo: (l) => `Langue définie sur ${l}`,
    compactDay: (r) => `${r} j`,
    peopleTier: (r) => `Tarif ${r} pers.`,
    lodgesIn: (p) => `Lodges et hôtels : ${p}`,
    parksIn: (c) => `Parcs et réserves : ${c}`,
    moreReservesIn: (c) => `Autres réserves (${c})`,
    allNCountries: (n) => `Les ${n} pays`,
    allNReserves: (n) => `Les ${n} réserves`,
    peakGreat: (p, gr) => `${p} haute saison · ${gr} excellente`,
    countryGuide: (c) => `Guide ${c}`,
    keyReservesIn: (c) => `Réserves phares : ${c}`,
    allCountrySafaris: (c) => `Tous les safaris : ${c}`,
    answersAcrossTopics: (a, t) => `${a} réponses sur ${t} thèmes`,
    units: {
      day: 'jour', days: 'jours', night: 'nuit', nights: 'nuits',
      safari: 'safari', safaris: 'safaris', trip: 'voyage', trips: 'voyages',
      reserve: 'réserve', reserves: 'réserves', place: 'lieu', places: 'lieux',
      country: 'pays', countries: 'pays', adult: 'adulte', adults: 'adultes',
      child: 'enfant', children: 'enfants', traveller: 'voyageur', travellers: 'voyageurs',
      guest: 'invité', guests: 'invités', month: 'mois', months: 'mois',
      route: 'circuit', routes: 'circuits', stay: 'hébergement', stays: 'hébergements',
      experience: 'expérience', experiences: 'expériences', stop: 'étape', stops: 'étapes',
      review: 'avis', reviews: 'avis', item: 'élément', items: 'éléments',
      itinerary: 'itinéraire', itineraries: 'itinéraires', selected: 'sélectionnés',
    },
  },
  de: {
    compactNum: false,
    to: 'bis',
    step: (n) => `Schritt ${n}`,
    day: (n) => `Tag ${n}`,
    fromPrice: (p, pp) => `Ab ${p}${pp ? ' p. P.' : ''}`,
    underPrice: (p, pp) => `Unter ${p}${pp ? ' p. P.' : ''}`,
    priceRange: (a, b, pp) => `${a} bis ${b}${pp ? ' p. P.' : ''}`,
    pricePlus: (p, pp) => `${p}+${pp ? ' p. P.' : ''}`,
    peak: (w) => `Beste Zeit: ${w}`,
    explore: (x) => `${x} entdecken`,
    exploreAll: (n, u) => `Alle ${n} ${u} ansehen`,
    planFor: (m) => `Für ${m} planen`,
    safarisTimedFor: (m, c) => (c ? `Safaris für ${m} in ${c}` : `Passende Safaris für ${m}`),
    wildlifeAcross: (n, m) => `Tierwelt-Highlights in ${n} Ländern im ${m}.`,
    mappedReserves: (n, m) => `${n} kartierte Reservate in ${m} Safariländern.`,
    mappedAndCurated: (p, s) => `${p} kartierte Reservate und ${s} handverlesene Camps & Lodges.`,
    distinctLandscapes: (n) => `${n} Länder, unverwechselbare Landschaften`,
    planCountrySafari: (c) => `${c}-Safari planen`,
    planAround: (x) => `Planen rund um: ${x}`,
    reservesAndIslands: (c) => `Reservate & Inseln (${c})`,
    openPlan: (n) => `Plan öffnen (${n})`,
    tripStops: (n) => `Reiseziele (${n})`,
    stopsAddedOpenPlan: (n) => `${n} Ziele hinzugefügt · Plan öffnen`,
    compareRatio: (a, b) => `Vergleichen (${a}/${b})`,
    compareCount: (n) => `Vergleichen (${n})`,
    savedReadyCompare: (n) => `Zum Vergleich bereit (${n})`,
    attachShortlist: (n) => `Aus Merkliste anhängen (${n})`,
    addedFromMap: (n) => `${n} von der Karte hinzugefügt`,
    moreCount: (n) => `+${n} weitere`,
    routesSwipe: (n) => `${n} Routen · wischen`,
    pairedSafaris: (n) => `${n} passende Safaris`,
    minRead: (n) => `${n} Min. Lesezeit`,
    submittedOn: (d) => `Gesendet am ${d}`,
    rememberedDays: (n, b) => (b ? `In diesem Browser für ${n} Tage gespeichert` : `Für ${n} Tage gespeichert`),
    briefReceivedRef: (r) => `Safarianfrage erhalten (${r})`,
    messageReceivedRef: (r) => `Nachricht erhalten (${r})`,
    basedOnParty: (a, c) => `Für ${a} ${a === '1' ? 'Erwachsenen' : 'Erwachsene'}${c ? ` + ${c} ${c === '1' ? 'Kind' : 'Kinder'}` : ''}`,
    estTotalTravellers: (n) => `Geschätzter Gesamtpreis für ${n} Reisende`,
    ofThreeSelected: (n) => `${n} von 3 Safaris ausgewählt`,
    langSetTo: (l) => `Sprache auf ${l} eingestellt`,
    compactDay: (r) => `${r} T.`,
    peopleTier: (r) => `Stufe ${r} Pers.`,
    lodgesIn: (p) => `Lodges & Hotels in ${p}`,
    parksIn: (c) => `Parks & Reservate in ${c}`,
    moreReservesIn: (c) => `Weitere Reservate in ${c}`,
    allNCountries: (n) => `Alle ${n} Länder`,
    allNReserves: (n) => `Alle ${n} Reservate`,
    peakGreat: (p, gr) => `${p} Hochsaison · ${gr} sehr gut`,
    countryGuide: (c) => `${c}-Guide`,
    keyReservesIn: (c) => `Top-Reservate in ${c}`,
    allCountrySafaris: (c) => `Alle ${c}-Safaris`,
    answersAcrossTopics: (a, t) => `${a} Antworten zu ${t} Themen`,
    units: {
      day: 'Tag', days: 'Tage', night: 'Nacht', nights: 'Nächte',
      safari: 'Safari', safaris: 'Safaris', trip: 'Reise', trips: 'Reisen',
      reserve: 'Reservat', reserves: 'Reservate', place: 'Ort', places: 'Orte',
      country: 'Land', countries: 'Länder', adult: 'Erwachsener', adults: 'Erwachsene',
      child: 'Kind', children: 'Kinder', traveller: 'Reisender', travellers: 'Reisende',
      guest: 'Gast', guests: 'Gäste', month: 'Monat', months: 'Monate',
      route: 'Route', routes: 'Routen', stay: 'Unterkunft', stays: 'Unterkünfte',
      experience: 'Erlebnis', experiences: 'Erlebnisse', stop: 'Stopp', stops: 'Stopps',
      review: 'Bewertung', reviews: 'Bewertungen', item: 'Eintrag', items: 'Einträge',
      itinerary: 'Route', itineraries: 'Routen', selected: 'ausgewählt',
    },
  },
  es: {
    compactNum: false,
    to: 'a',
    step: (n) => `Paso ${n}`,
    day: (n) => `Día ${n}`,
    fromPrice: (p, pp) => `Desde ${p}${pp ? ' p.p.' : ''}`,
    underPrice: (p, pp) => `Menos de ${p}${pp ? ' p.p.' : ''}`,
    priceRange: (a, b, pp) => `${a} a ${b}${pp ? ' p.p.' : ''}`,
    pricePlus: (p, pp) => `${p}+${pp ? ' p.p.' : ''}`,
    peak: (w) => `Temporada alta: ${w}`,
    explore: (x) => `Explorar ${x}`,
    exploreAll: (n, u) => `Explorar los ${n} ${u}`,
    planFor: (m) => `Planificar para ${m}`,
    safarisTimedFor: (m, c) => (c ? `Safaris para ${m} en ${c}` : `Safaris ideales para ${m}`),
    wildlifeAcross: (n, m) => `Fauna destacada en ${n} países en ${m}.`,
    mappedReserves: (n, m) => `${n} reservas cartografiadas en ${m} países de safari.`,
    mappedAndCurated: (p, s) => `${p} reservas cartografiadas y ${s} campamentos y lodges seleccionados.`,
    distinctLandscapes: (n) => `${n} países, paisajes únicos`,
    planCountrySafari: (c) => `Planificar safari en ${c}`,
    planAround: (x) => `Planificar en torno a ${x}`,
    reservesAndIslands: (c) => `Reservas e islas (${c})`,
    openPlan: (n) => `Abrir plan (${n})`,
    tripStops: (n) => `Paradas (${n})`,
    stopsAddedOpenPlan: (n) => `${n} paradas añadidas · Abrir plan`,
    compareRatio: (a, b) => `Comparar (${a}/${b})`,
    compareCount: (n) => `Comparar (${n})`,
    savedReadyCompare: (n) => `Guardados para comparar (${n})`,
    attachShortlist: (n) => `Adjuntar de tus favoritos (${n})`,
    addedFromMap: (n) => `${n} añadidos desde el mapa`,
    moreCount: (n) => `+${n} más`,
    routesSwipe: (n) => `${n} rutas · deslizar`,
    pairedSafaris: (n) => `${n} safaris combinables`,
    minRead: (n) => `${n} min de lectura`,
    submittedOn: (d) => `Enviado el ${d}`,
    rememberedDays: (n, b) => (b ? `Guardado en este navegador por ${n} días` : `Guardado por ${n} días`),
    briefReceivedRef: (r) => `Solicitud de safari recibida (${r})`,
    messageReceivedRef: (r) => `Mensaje recibido (${r})`,
    basedOnParty: (a, c) => `Para ${a} ${a === '1' ? 'adulto' : 'adultos'}${c ? ` + ${c} ${c === '1' ? 'niño' : 'niños'}` : ''}`,
    estTotalTravellers: (n) => `Total estimado para ${n} ${n === '1' ? 'viajero' : 'viajeros'}`,
    ofThreeSelected: (n) => `${n} de 3 safaris seleccionados`,
    langSetTo: (l) => `Idioma cambiado a ${l}`,
    compactDay: (r) => `${r} d`,
    peopleTier: (r) => `Tarifa ${r} pers.`,
    lodgesIn: (p) => `Lodges y hoteles en ${p}`,
    parksIn: (c) => `Parques y reservas en ${c}`,
    moreReservesIn: (c) => `Más reservas en ${c}`,
    allNCountries: (n) => `Los ${n} países`,
    allNReserves: (n) => `Las ${n} reservas`,
    peakGreat: (p, gr) => `${p} alta · ${gr} excelente`,
    countryGuide: (c) => `Guía de ${c}`,
    keyReservesIn: (c) => `Reservas clave en ${c}`,
    allCountrySafaris: (c) => `Todos los safaris en ${c}`,
    answersAcrossTopics: (a, t) => `${a} respuestas en ${t} temas`,
    units: {
      day: 'día', days: 'días', night: 'noche', nights: 'noches',
      safari: 'safari', safaris: 'safaris', trip: 'viaje', trips: 'viajes',
      reserve: 'reserva', reserves: 'reservas', place: 'lugar', places: 'lugares',
      country: 'país', countries: 'países', adult: 'adulto', adults: 'adultos',
      child: 'niño', children: 'niños', traveller: 'viajero', travellers: 'viajeros',
      guest: 'huésped', guests: 'huéspedes', month: 'mes', months: 'meses',
      route: 'ruta', routes: 'rutas', stay: 'alojamiento', stays: 'alojamientos',
      experience: 'experiencia', experiences: 'experiencias', stop: 'parada', stops: 'paradas',
      review: 'reseña', reviews: 'reseñas', item: 'elemento', items: 'elementos',
      itinerary: 'itinerario', itineraries: 'itinerarios', selected: 'seleccionados',
    },
  },
  it: {
    compactNum: false,
    to: 'a',
    step: (n) => `Fase ${n}`,
    day: (n) => `Giorno ${n}`,
    fromPrice: (p, pp) => `Da ${p}${pp ? ' p.p.' : ''}`,
    underPrice: (p, pp) => `Sotto ${p}${pp ? ' p.p.' : ''}`,
    priceRange: (a, b, pp) => `Da ${a} a ${b}${pp ? ' p.p.' : ''}`,
    pricePlus: (p, pp) => `${p}+${pp ? ' p.p.' : ''}`,
    peak: (w) => `Alta stagione: ${w}`,
    explore: (x) => `Esplora ${x}`,
    exploreAll: (n, u) => `Esplora tutti i ${n} ${u}`,
    planFor: (m) => `Pianifica per ${m}`,
    safarisTimedFor: (m, c) => (c ? `Safari per ${m} in ${c}` : `Safari ideali per ${m}`),
    wildlifeAcross: (n, m) => `Fauna in evidenza in ${n} paesi a ${m}.`,
    mappedReserves: (n, m) => `${n} riserve mappate in ${m} paesi safari.`,
    mappedAndCurated: (p, s) => `${p} riserve mappate e ${s} campi e lodge selezionati.`,
    distinctLandscapes: (n) => `${n} paesi, paesaggi unici`,
    planCountrySafari: (c) => `Pianifica un safari in ${c}`,
    planAround: (x) => `Pianifica attorno a ${x}`,
    reservesAndIslands: (c) => `Riserve e isole (${c})`,
    openPlan: (n) => `Apri piano (${n})`,
    tripStops: (n) => `Tappe (${n})`,
    stopsAddedOpenPlan: (n) => `${n} tappe aggiunte · Apri piano`,
    compareRatio: (a, b) => `Confronta (${a}/${b})`,
    compareCount: (n) => `Confronta (${n})`,
    savedReadyCompare: (n) => `Salvati da confrontare (${n})`,
    attachShortlist: (n) => `Allega dai preferiti (${n})`,
    addedFromMap: (n) => `${n} aggiunti dalla mappa`,
    moreCount: (n) => `+${n} altri`,
    routesSwipe: (n) => `${n} itinerari · scorri`,
    pairedSafaris: (n) => `${n} safari abbinati`,
    minRead: (n) => `${n} min di lettura`,
    submittedOn: (d) => `Inviato il ${d}`,
    rememberedDays: (n, b) => (b ? `Salvato in questo browser per ${n} giorni` : `Salvato per ${n} giorni`),
    briefReceivedRef: (r) => `Richiesta safari ricevuta (${r})`,
    messageReceivedRef: (r) => `Messaggio ricevuto (${r})`,
    basedOnParty: (a, c) => `Per ${a} ${a === '1' ? 'adulto' : 'adulti'}${c ? ` + ${c} ${c === '1' ? 'bambino' : 'bambini'}` : ''}`,
    estTotalTravellers: (n) => `Totale stimato per ${n} ${n === '1' ? 'viaggiatore' : 'viaggiatori'}`,
    ofThreeSelected: (n) => `${n} di 3 safari selezionati`,
    langSetTo: (l) => `Lingua impostata su ${l}`,
    compactDay: (r) => `${r} g`,
    peopleTier: (r) => `Fascia ${r} pers.`,
    lodgesIn: (p) => `Lodge e hotel a ${p}`,
    parksIn: (c) => `Parchi e riserve in ${c}`,
    moreReservesIn: (c) => `Altre riserve in ${c}`,
    allNCountries: (n) => `Tutti i ${n} paesi`,
    allNReserves: (n) => `Tutte le ${n} riserve`,
    peakGreat: (p, gr) => `${p} alta · ${gr} ottima`,
    countryGuide: (c) => `Guida ${c}`,
    keyReservesIn: (c) => `Riserve principali in ${c}`,
    allCountrySafaris: (c) => `Tutti i safari in ${c}`,
    answersAcrossTopics: (a, t) => `${a} risposte su ${t} temi`,
    units: {
      day: 'giorno', days: 'giorni', night: 'notte', nights: 'notti',
      safari: 'safari', safaris: 'safari', trip: 'viaggio', trips: 'viaggi',
      reserve: 'riserva', reserves: 'riserve', place: 'luogo', places: 'luoghi',
      country: 'paese', countries: 'paesi', adult: 'adulto', adults: 'adulti',
      child: 'bambino', children: 'bambini', traveller: 'viaggiatore', travellers: 'viaggiatori',
      guest: 'ospite', guests: 'ospiti', month: 'mese', months: 'mesi',
      route: 'itinerario', routes: 'itinerari', stay: 'soggiorno', stays: 'soggiorni',
      experience: 'esperienza', experiences: 'esperienze', stop: 'tappa', stops: 'tappe',
      review: 'recensione', reviews: 'recensioni', item: 'voce', items: 'voci',
      itinerary: 'itinerario', itineraries: 'itinerari', selected: 'selezionati',
    },
  },
  zh: {
    compactNum: true,
    to: '至',
    step: (n) => `第 ${n} 步`,
    day: (n) => `第${n}天`,
    fromPrice: (p, pp) => `起价 ${p}${pp ? '/人' : ''}`,
    underPrice: (p, pp) => `${p}以下${pp ? '/人' : ''}`,
    priceRange: (a, b, pp) => `${a} 至 ${b}${pp ? '/人' : ''}`,
    pricePlus: (p, pp) => `${p}以上${pp ? '/人' : ''}`,
    peak: (w) => `最佳季节：${w}`,
    explore: (x) => `探索${x}`,
    exploreAll: (n, u) => `查看全部 ${n} 个${u}`,
    planFor: (m) => `规划${m}行程`,
    safarisTimedFor: (m, c) => (c ? `${m}${c}精选游猎` : `${m}精选游猎路线`),
    wildlifeAcross: (n, m) => `${m} ${n}个国家野生动物亮点。`,
    mappedReserves: (n, m) => `覆盖 ${m} 个游猎国家的 ${n} 个保护区地图。`,
    mappedAndCurated: (p, s) => `${p} 个已标注保护区与 ${s} 家精选营地及酒店。`,
    distinctLandscapes: (n) => `${n}个国家，迥异风貌`,
    planCountrySafari: (c) => `定制${c}游猎`,
    planAround: (x) => `围绕${x}规划行程`,
    reservesAndIslands: (c) => `${c}保护区与海岛`,
    openPlan: (n) => `打开行程计划 (${n})`,
    tripStops: (n) => `已选站点 (${n})`,
    stopsAddedOpenPlan: (n) => `已添加 ${n} 个站点 · 打开计划`,
    compareRatio: (a, b) => `对比 (${a}/${b})`,
    compareCount: (n) => `对比 (${n})`,
    savedReadyCompare: (n) => `已收藏可对比 (${n})`,
    attachShortlist: (n) => `从收藏夹附加 (${n})`,
    addedFromMap: (n) => `已从地图添加 ${n} 项`,
    moreCount: (n) => `更多 +${n}`,
    routesSwipe: (n) => `${n}条路线 · 滑动`,
    pairedSafaris: (n) => `${n}条搭配路线`,
    minRead: (n) => `阅读需 ${n} 分钟`,
    submittedOn: (d) => `提交于 ${d}`,
    rememberedDays: (n, b) => (b ? `此浏览器将保存 ${n} 天` : `保存 ${n} 天`),
    briefReceivedRef: (r) => `已收到游猎需求 (${r})`,
    messageReceivedRef: (r) => `已收到您的留言 (${r})`,
    basedOnParty: (a, c) => `基于 ${a} 位成人${c ? ` + ${c} 位儿童` : ''}`,
    estTotalTravellers: (n) => `${n} 位旅客预估总价`,
    ofThreeSelected: (n) => `已选 ${n}/3 条路线`,
    langSetTo: (l) => `语言已切换为 ${l}`,
    compactDay: (r) => `${r}天`,
    peopleTier: (r) => `${r}人档位`,
    lodgesIn: (p) => `${p}营地与酒店`,
    parksIn: (c) => `${c}国家公园与保护区`,
    moreReservesIn: (c) => `${c}更多保护区`,
    allNCountries: (n) => `全部 ${n} 个国家`,
    allNReserves: (n) => `全部 ${n} 个保护区`,
    peakGreat: (p, gr) => `${p} 旺季 · ${gr} 极佳`,
    countryGuide: (c) => `${c}指南`,
    keyReservesIn: (c) => `${c}核心保护区`,
    allCountrySafaris: (c) => `全部${c}游猎路线`,
    answersAcrossTopics: (a, t) => `${t} 个主题共 ${a} 条解答`,
    units: {
      day: '天', days: '天', night: '晚', nights: '晚',
      safari: '条游猎路线', safaris: '条游猎路线', trip: '个行程', trips: '个行程',
      reserve: '个保护区', reserves: '个保护区', place: '个地点', places: '个地点',
      country: '个国家', countries: '个国家', adult: '位成人', adults: '位成人',
      child: '位儿童', children: '位儿童', traveller: '位旅客', travellers: '位旅客',
      guest: '位客人', guests: '位客人', month: '个月', months: '个月',
      route: '条路线', routes: '条路线', stay: '家营地酒店', stays: '家营地酒店',
      experience: '项体验', experiences: '项体验', stop: '个站点', stops: '个站点',
      review: '条评价', reviews: '条评价', item: '项', items: '项',
      itinerary: '条行程', itineraries: '条行程', selected: '已选',
    },
  },
  ru: {
    compactNum: false,
    to: 'по',
    step: (n) => `Шаг ${n}`,
    day: (n) => `День ${n}`,
    fromPrice: (p, pp) => `От ${p}${pp ? ' / чел.' : ''}`,
    underPrice: (p, pp) => `До ${p}${pp ? ' / чел.' : ''}`,
    priceRange: (a, b, pp) => `${a} – ${b}${pp ? ' / чел.' : ''}`,
    pricePlus: (p, pp) => `От ${p}${pp ? ' / чел.' : ''}`,
    peak: (w) => `Пик сезона: ${w}`,
    explore: (x) => `Открыть ${x}`,
    exploreAll: (n, u) => `Все ${n} ${u}`,
    planFor: (m) => `План на ${m}`,
    safarisTimedFor: (m, c) => (c ? `Сафари на ${m} (${c})` : `Лучшие сафари: ${m}`),
    wildlifeAcross: (n, m) => `Главные события природы в ${n} странах: ${m}.`,
    mappedReserves: (n, m) => `${n} заповедников на карте в ${m} странах сафари.`,
    mappedAndCurated: (p, s) => `${p} заповедников на карте и ${s} отобранных кэмпов и лоджей.`,
    distinctLandscapes: (n) => `${n} стран, неповторимые пейзажи`,
    planCountrySafari: (c) => `Запланировать сафари: ${c}`,
    planAround: (x) => `Спланировать вокруг: ${x}`,
    reservesAndIslands: (c) => `Заповедники и острова (${c})`,
    openPlan: (n) => `Открыть план (${n})`,
    tripStops: (n) => `Точки маршрута (${n})`,
    stopsAddedOpenPlan: (n) => `Добавлено точек: ${n} · Открыть план`,
    compareRatio: (a, b) => `Сравнить (${a}/${b})`,
    compareCount: (n) => `Сравнить (${n})`,
    savedReadyCompare: (n) => `Сохранено для сравнения (${n})`,
    attachShortlist: (n) => `Прикрепить из избранного (${n})`,
    addedFromMap: (n) => `Добавлено с карты: ${n}`,
    moreCount: (n) => `ещё +${n}`,
    routesSwipe: (n) => `${n} маршрутов · листайте`,
    pairedSafaris: (n) => `Подходящих сафари: ${n}`,
    minRead: (n) => `${n} мин чтения`,
    submittedOn: (d) => `Отправлено ${d}`,
    rememberedDays: (n, b) => (b ? `Сохранено в этом браузере на ${n} дней` : `Сохранено на ${n} дней`),
    briefReceivedRef: (r) => `Заявка на сафари получена (${r})`,
    messageReceivedRef: (r) => `Сообщение получено (${r})`,
    basedOnParty: (a, c) => `Для ${a} взр.${c ? ` + ${c} дет.` : ''}`,
    estTotalTravellers: (n) => `Ориентировочно за ${n} пут.`,
    ofThreeSelected: (n) => `Выбрано ${n} из 3 сафари`,
    langSetTo: (l) => `Язык изменён: ${l}`,
    compactDay: (r) => `${r} дн.`,
    peopleTier: (r) => `Тариф: ${r} чел.`,
    lodgesIn: (p) => `Лоджи и отели: ${p}`,
    parksIn: (c) => `Парки и заповедники: ${c}`,
    moreReservesIn: (c) => `Другие заповедники (${c})`,
    allNCountries: (n) => `Все ${n} стран`,
    allNReserves: (n) => `Все ${n} заповедников`,
    peakGreat: (p, gr) => `${p} пик · ${gr} отлично`,
    countryGuide: (c) => `Гид: ${c}`,
    keyReservesIn: (c) => `Главные заповедники: ${c}`,
    allCountrySafaris: (c) => `Все сафари: ${c}`,
    answersAcrossTopics: (a, t) => `${a} ответов по ${t} темам`,
    units: {
      day: 'день', days: 'дн.', night: 'ночь', nights: 'ночей',
      safari: 'сафари', safaris: 'сафари', trip: 'тур', trips: 'туров',
      reserve: 'заповедник', reserves: 'заповедников', place: 'место', places: 'мест',
      country: 'страна', countries: 'стран', adult: 'взрослый', adults: 'взрослых',
      child: 'ребёнок', children: 'детей', traveller: 'путешественник', travellers: 'путешественников',
      guest: 'гость', guests: 'гостей', month: 'месяц', months: 'месяцев',
      route: 'маршрут', routes: 'маршрутов', stay: 'отель', stays: 'отелей',
      experience: 'впечатление', experiences: 'впечатлений', stop: 'точка', stops: 'точек',
      review: 'отзыв', reviews: 'отзывов', item: 'пункт', items: 'пунктов',
      itinerary: 'маршрут', itineraries: 'маршрутов', selected: 'выбрано',
    },
  },
  ar: {
    compactNum: false,
    to: 'إلى',
    step: (n) => `الخطوة ${n}`,
    day: (n) => `اليوم ${n}`,
    fromPrice: (p, pp) => `ابتداءً من ${p}${pp ? ' للشخص' : ''}`,
    underPrice: (p, pp) => `أقل من ${p}${pp ? ' للشخص' : ''}`,
    priceRange: (a, b, pp) => `${a} إلى ${b}${pp ? ' للشخص' : ''}`,
    pricePlus: (p, pp) => `${p}+${pp ? ' للشخص' : ''}`,
    peak: (w) => `موسم الذروة: ${w}`,
    explore: (x) => `استكشف ${x}`,
    exploreAll: (n, u) => `استكشف جميع ${n} ${u}`,
    planFor: (m) => `خطّط لشهر ${m}`,
    safarisTimedFor: (m, c) => (c ? `رحلات سفاري في ${m} (${c})` : `رحلات سفاري مثالية في ${m}`),
    wildlifeAcross: (n, m) => `أبرز مشاهد الحياة البرية في ${n} دول خلال ${m}.`,
    mappedReserves: (n, m) => `${n} محمية على الخريطة في ${m} دول سفاري.`,
    mappedAndCurated: (p, s) => `${p} محمية على الخريطة و${s} مخيمات ونُزل مختارة.`,
    distinctLandscapes: (n) => `${n} دول، مناظر طبيعية فريدة`,
    planCountrySafari: (c) => `خطّط لرحلة سفاري في ${c}`,
    planAround: (x) => `خطّط حول ${x}`,
    reservesAndIslands: (c) => `محميات وجزر ${c}`,
    openPlan: (n) => `افتح الخطة (${n})`,
    tripStops: (n) => `محطات الرحلة (${n})`,
    stopsAddedOpenPlan: (n) => `تمت إضافة ${n} محطات · افتح الخطة`,
    compareRatio: (a, b) => `مقارنة (${a}/${b})`,
    compareCount: (n) => `مقارنة (${n})`,
    savedReadyCompare: (n) => `محفوظة للمقارنة (${n})`,
    attachShortlist: (n) => `إرفاق من قائمتك (${n})`,
    addedFromMap: (n) => `تمت إضافة ${n} من الخريطة`,
    moreCount: (n) => `+${n} المزيد`,
    routesSwipe: (n) => `${n} مسارات · اسحب`,
    pairedSafaris: (n) => `${n} رحلات مرتبطة`,
    minRead: (n) => `${n} دقائق للقراءة`,
    submittedOn: (d) => `أُرسل في ${d}`,
    rememberedDays: (n, b) => (b ? `محفوظ في هذا المتصفح لمدة ${n} يوماً` : `محفوظ لمدة ${n} يوماً`),
    briefReceivedRef: (r) => `تم استلام طلب السفاري (${r})`,
    messageReceivedRef: (r) => `تم استلام رسالتك (${r})`,
    basedOnParty: (a, c) => `لـ ${a} بالغين${c ? ` + ${c} أطفال` : ''}`,
    estTotalTravellers: (n) => `التقدير الإجمالي لـ ${n} مسافرين`,
    ofThreeSelected: (n) => `تم اختيار ${n} من 3 رحلات`,
    langSetTo: (l) => `تم تعيين اللغة إلى ${l}`,
    compactDay: (r) => `${r} أيام`,
    peopleTier: (r) => `فئة ${r} أشخاص`,
    lodgesIn: (p) => `نُزل وفنادق في ${p}`,
    parksIn: (c) => `المحميات والحدائق في ${c}`,
    moreReservesIn: (c) => `المزيد من المحميات في ${c}`,
    allNCountries: (n) => `جميع الدول الـ ${n}`,
    allNReserves: (n) => `جميع المحميات الـ ${n}`,
    peakGreat: (p, gr) => `${p} ذروة · ${gr} ممتاز`,
    countryGuide: (c) => `دليل ${c}`,
    keyReservesIn: (c) => `أبرز المحميات في ${c}`,
    allCountrySafaris: (c) => `جميع رحلات ${c}`,
    answersAcrossTopics: (a, t) => `${a} إجابة في ${t} مواضيع`,
    units: {
      day: 'يوم', days: 'أيام', night: 'ليلة', nights: 'ليالٍ',
      safari: 'رحلة سفاري', safaris: 'رحلات سفاري', trip: 'رحلة', trips: 'رحلات',
      reserve: 'محمية', reserves: 'محميات', place: 'وجهة', places: 'وجهات',
      country: 'دولة', countries: 'دول', adult: 'بالغ', adults: 'بالغين',
      child: 'طفل', children: 'أطفال', traveller: 'مسافر', travellers: 'مسافرين',
      guest: 'ضيف', guests: 'ضيوف', month: 'شهر', months: 'أشهر',
      route: 'مسار', routes: 'مسارات', stay: 'إقامة', stays: 'إقامات',
      experience: 'تجربة', experiences: 'تجارب', stop: 'محطة', stops: 'محطات',
      review: 'تقييم', reviews: 'تقييمات', item: 'عنصر', items: 'عناصر',
      itinerary: 'برنامج', itineraries: 'برامج', selected: 'مختار',
    },
  },
  ko: {
    compactNum: true,
    to: '~',
    step: (n) => `단계 ${n}`,
    day: (n) => `${n}일차`,
    fromPrice: (p, pp) => `${p}부터${pp ? ' (1인)' : ''}`,
    underPrice: (p, pp) => `${p} 이하${pp ? ' (1인)' : ''}`,
    priceRange: (a, b, pp) => `${a} ~ ${b}${pp ? ' (1인)' : ''}`,
    pricePlus: (p, pp) => `${p} 이상${pp ? ' (1인)' : ''}`,
    peak: (w) => `성수기: ${w}`,
    explore: (x) => `${x} 둘러보기`,
    exploreAll: (n, u) => `전체 ${n}${u} 보기`,
    planFor: (m) => `${m} 여행 계획`,
    safarisTimedFor: (m, c) => (c ? `${m} ${c} 추천 사파리` : `${m} 추천 사파리`),
    wildlifeAcross: (n, m) => `${m} ${n}개국 야생동물 하이라이트.`,
    mappedReserves: (n, m) => `${m}개 사파리 국가의 ${n}개 보호구역 지도.`,
    mappedAndCurated: (p, s) => `지도에 수록된 ${p}개 보호구역과 엄선된 ${s}개 캠프 및 롯지.`,
    distinctLandscapes: (n) => `${n}개국, 각기 다른 대자연`,
    planCountrySafari: (c) => `${c} 사파리 계획하기`,
    planAround: (x) => `${x} 중심으로 계획하기`,
    reservesAndIslands: (c) => `${c} 보호구역 및 섬`,
    openPlan: (n) => `일정 열기 (${n})`,
    tripStops: (n) => `선택한 곳 (${n})`,
    stopsAddedOpenPlan: (n) => `${n}곳 추가됨 · 일정 열기`,
    compareRatio: (a, b) => `비교 (${a}/${b})`,
    compareCount: (n) => `비교 (${n})`,
    savedReadyCompare: (n) => `비교 가능한 저장 항목 (${n})`,
    attachShortlist: (n) => `찜한 목록에서 첨부 (${n})`,
    addedFromMap: (n) => `지도에서 ${n}곳 추가됨`,
    moreCount: (n) => `+${n} 더보기`,
    routesSwipe: (n) => `${n}개 루트 · 스와이프`,
    pairedSafaris: (n) => `연계 사파리 ${n}개`,
    minRead: (n) => `${n}분 소요`,
    submittedOn: (d) => `${d} 제출됨`,
    rememberedDays: (n, b) => (b ? `이 브라우저에 ${n}일간 저장됨` : `${n}일간 저장됨`),
    briefReceivedRef: (r) => `사파리 문의 접수됨 (${r})`,
    messageReceivedRef: (r) => `메시지 접수됨 (${r})`,
    basedOnParty: (a, c) => `성인 ${a}명${c ? ` + 아동 ${c}명` : ''} 기준`,
    estTotalTravellers: (n) => `총 ${n}명 예상 금액`,
    ofThreeSelected: (n) => `3개 중 ${n}개 사파리 선택됨`,
    langSetTo: (l) => `언어가 ${l}(으)로 설정되었습니다`,
    compactDay: (r) => `${r}일`,
    peopleTier: (r) => `${r}인 요금`,
    lodgesIn: (p) => `${p} 롯지 및 호텔`,
    parksIn: (c) => `${c} 국립공원 및 보호구역`,
    moreReservesIn: (c) => `${c}의 더 많은 보호구역`,
    allNCountries: (n) => `전체 ${n}개국`,
    allNReserves: (n) => `전체 ${n}개 보호구역`,
    peakGreat: (p, gr) => `최적기 ${p} · 매우 좋음 ${gr}`,
    countryGuide: (c) => `${c} 가이드`,
    keyReservesIn: (c) => `${c} 주요 보호구역`,
    allCountrySafaris: (c) => `${c} 사파리 전체 보기`,
    answersAcrossTopics: (a, t) => `${t}개 주제 ${a}개 답변`,
    units: {
      day: '일', days: '일', night: '박', nights: '박',
      safari: '개 사파리', safaris: '개 사파리', trip: '개 여행', trips: '개 여행',
      reserve: '개 보호구역', reserves: '개 보호구역', place: '곳', places: '곳',
      country: '개국', countries: '개국', adult: '명 성인', adults: '명 성인',
      child: '명 아동', children: '명 아동', traveller: '명', travellers: '명',
      guest: '명', guests: '명', month: '개월', months: '개월',
      route: '개 루트', routes: '개 루트', stay: '개 숙소', stays: '개 숙소',
      experience: '개 체험', experiences: '개 체험', stop: '곳', stops: '곳',
      review: '개 후기', reviews: '개 후기', item: '개', items: '개',
      itinerary: '개 일정', itineraries: '개 일정', selected: '선택됨',
    },
  },
  ja: {
    compactNum: true,
    to: '〜',
    step: (n) => `ステップ ${n}`,
    day: (n) => `${n}日目`,
    fromPrice: (p, pp) => `${p}〜${pp ? '/名' : ''}`,
    underPrice: (p, pp) => `${p}未満${pp ? '/名' : ''}`,
    priceRange: (a, b, pp) => `${a}〜${b}${pp ? '/名' : ''}`,
    pricePlus: (p, pp) => `${p}以上${pp ? '/名' : ''}`,
    peak: (w) => `ベストシーズン：${w}`,
    explore: (x) => `${x}を見る`,
    exploreAll: (n, u) => `全${n}${u}を見る`,
    planFor: (m) => `${m}の旅を計画`,
    safarisTimedFor: (m, c) => (c ? `${m}のおすすめサファリ（${c}）` : `${m}におすすめのサファリ`),
    wildlifeAcross: (n, m) => `${m}の${n}か国の野生動物ハイライト。`,
    mappedReserves: (n, m) => `${m}か国の${n}か所の保護区を地図で表示。`,
    mappedAndCurated: (p, s) => `地図に掲載された${p}か所の保護区と厳選された${s}軒のキャンプ＆ロッジ。`,
    distinctLandscapes: (n) => `${n}か国、個性あふれる大自然`,
    planCountrySafari: (c) => `${c}サファリを計画`,
    planAround: (x) => `${x}を中心に計画`,
    reservesAndIslands: (c) => `${c}の保護区・島`,
    openPlan: (n) => `プランを開く (${n})`,
    tripStops: (n) => `選択スポット (${n})`,
    stopsAddedOpenPlan: (n) => `${n}か所追加済み · プランを開く`,
    compareRatio: (a, b) => `比較 (${a}/${b})`,
    compareCount: (n) => `比較 (${n})`,
    savedReadyCompare: (n) => `保存済みを比較 (${n})`,
    attachShortlist: (n) => `お気に入りから添付 (${n})`,
    addedFromMap: (n) => `地図から${n}件追加`,
    moreCount: (n) => `他 +${n}件`,
    routesSwipe: (n) => `${n}ルート · スワイプ`,
    pairedSafaris: (n) => `関連サファリ ${n}件`,
    minRead: (n) => `読了目安 ${n}分`,
    submittedOn: (d) => `${d} 送信済み`,
    rememberedDays: (n, b) => (b ? `このブラウザに${n}日間保存されます` : `${n}日間保存されます`),
    briefReceivedRef: (r) => `サファリ依頼を受け付けました (${r})`,
    messageReceivedRef: (r) => `メッセージを受け付けました (${r})`,
    basedOnParty: (a, c) => `大人${a}名${c ? `＋子ども${c}名` : ''}基準`,
    estTotalTravellers: (n) => `${n}名様 合計目安`,
    ofThreeSelected: (n) => `3件中${n}件選択中`,
    langSetTo: (l) => `言語を${l}に変更しました`,
    compactDay: (r) => `${r}日`,
    peopleTier: (r) => `${r}名様区分`,
    lodgesIn: (p) => `${p}のロッジ・ホテル`,
    parksIn: (c) => `${c}の国立公園・保護区`,
    moreReservesIn: (c) => `${c}のその他の保護区`,
    allNCountries: (n) => `全${n}か国`,
    allNReserves: (n) => `全${n}か所の保護区`,
    peakGreat: (p, gr) => `最盛期 ${p} · おすすめ ${gr}`,
    countryGuide: (c) => `${c}ガイド`,
    keyReservesIn: (c) => `${c}の主要保護区`,
    allCountrySafaris: (c) => `${c}のサファリ一覧`,
    answersAcrossTopics: (a, t) => `${t}テーマ・${a}件の回答`,
    units: {
      day: '日間', days: '日間', night: '泊', nights: '泊',
      safari: '件のサファリ', safaris: '件のサファリ', trip: '件の旅', trips: '件の旅',
      reserve: 'か所の保護区', reserves: 'か所の保護区', place: 'か所', places: 'か所',
      country: 'か国', countries: 'か国', adult: '名（大人）', adults: '名（大人）',
      child: '名（子ども）', children: '名（子ども）', traveller: '名', travellers: '名',
      guest: '名', guests: '名', month: 'か月', months: 'か月',
      route: 'ルート', routes: 'ルート', stay: '件のロッジ', stays: '件のロッジ',
      experience: '件の体験', experiences: '件の体験', stop: 'か所', stops: 'か所',
      review: '件の口コミ', reviews: '件の口コミ', item: '件', items: '件',
      itinerary: '件の行程', itineraries: '件の行程', selected: '件選択',
    },
  },
}

type Dict = Record<string, string>

interface IndexedDict {
  raw: Dict
  lower: Map<string, string>
  norm: Map<string, string>
  longPrefixes: Map<string, string>
  shortPrefixes: Map<string, string>
}

interface OriginalRecord {
  [key: string]: { source: string; output: string }
}

const originals = new WeakMap<Node, OriginalRecord>()
const dictCache = new Map<string, IndexedDict>()

let activeCode = 'en'
let activeDict: IndexedDict | null = null
let observer: MutationObserver | null = null
let isApplying = false

const dynamicPending = new Set<string>()
const dynamicAttempted = new Map<string, Set<string>>()
let dynamicTimer: number | null = null

function shouldDynamicTranslate(text: string): boolean {
  if (text.length < 3 || text.length > 1100) return false
  if (!/[a-zA-Z]{2,}/.test(text)) return false
  // Skip codes, emails, URLs, phone numbers, coordinates, brand names
  if (/^(https?:\/\/|mailto:|tel:|\+|NSH-|[A-Z]{1,3}\d{2}|[A-Z0-9_-]{2,10}$)/i.test(text)) return false
  if (/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(text)) return false
  if (/^[a-z0-9.-]+\.(go\.tz|org|com|net|tz)$/i.test(text)) return false
  if (/^\d+\.\d+°[NS],/i.test(text)) return false
  if (/^(Nashivai|Nashivai Safaris|Instagram|LinkedIn|Tripadvisor|TripAdvisor|WhatsApp|TANAPA|NCAA|TAWA|TTB|ZCT|MNRT|UNESCO|USD|AICC|JRO|Karibu Tanzania|Asante|EN|FR|DE|ES|IT|ZH|RU|AR|KO|JA)$/i.test(text)) return false
  return true
}

function addToIndexedDict(dict: IndexedDict, k: string, v: string) {
  dict.raw[k] = v
  const lk = k.toLowerCase()
  if (!dict.lower.has(lk)) dict.lower.set(lk, v)
  const nk = normalizeLookupKey(k)
  if (nk && !dict.norm.has(nk)) dict.norm.set(nk, v)
  if (nk.length >= 100) {
    const prefix = nk.slice(0, 64)
    if (!dict.longPrefixes.has(prefix)) dict.longPrefixes.set(prefix, v)
  }
  if (nk.length >= 24) {
    const sp = nk.slice(0, 22)
    if (!dict.shortPrefixes.has(sp)) dict.shortPrefixes.set(sp, v)
  }
}

function scheduleDynamicFlush() {
  if (typeof window === 'undefined' || dynamicTimer !== null) return
  dynamicTimer = window.setTimeout(async () => {
    dynamicTimer = null
    const lang = activeCode
    const dict = activeDict
    if (lang === 'en' || !dict || dynamicPending.size === 0) {
      dynamicPending.clear()
      return
    }
    const batch = Array.from(dynamicPending).slice(0, 35)
    batch.forEach((s) => dynamicPending.delete(s))
    let tried = dynamicAttempted.get(lang)
    if (!tried) {
      tried = new Set()
      dynamicAttempted.set(lang, tried)
    }
    batch.forEach((s) => tried!.add(s))

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, texts: batch }),
      })
      if (!res.ok) return
      const data = (await res.json()) as { translations?: Record<string, string> }
      const map = data?.translations || {}
      let added = 0
      for (const [src, dst] of Object.entries(map)) {
        if (typeof dst === 'string' && dst.trim() && dst.trim() !== src) {
          addToIndexedDict(dict, src, dst.trim())
          added++
        }
      }
      if (added > 0 && activeCode === lang) {
        reapplyLanguage()
      }
    } catch {
      // Fail silently when offline
    }
    if (dynamicPending.size > 0 && activeCode === lang) {
      scheduleDynamicFlush()
    }
  }, 180)
}

function queueDynamicIfNeeded(text: string) {
  if (typeof window === 'undefined' || activeCode === 'en' || !activeDict) return
  if (window.location.pathname.startsWith('/admin')) return
  if (!shouldDynamicTranslate(text)) return
  if (lookupDict(text) !== null) return
  // Also skip compound dot/comma chips when every piece is already known in the dictionary
  if (text.includes(' · ')) {
    const parts = text.split(' · ')
    if (parts.every((p) => !shouldDynamicTranslate(p) || lookupDict(p) !== null)) return
  }
  const tried = dynamicAttempted.get(activeCode)
  if (tried?.has(text) || dynamicPending.has(text)) return
  dynamicPending.add(text)
  scheduleDynamicFlush()
}

function normalizeLookupKey(s: string): string {
  return s
    .replace(/^##+\s+/, '')
    .replace(/[\u2014\u2013]/g, ' ')
    .replace(/['’`‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/^[/-]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function buildIndexedDict(raw: Dict): IndexedDict {
  const lower = new Map<string, string>()
  const norm = new Map<string, string>()
  const longPrefixes = new Map<string, string>()
  const shortPrefixes = new Map<string, string>()
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== 'string' || !v) continue
    const lk = k.toLowerCase()
    if (!lower.has(lk)) lower.set(lk, v)
    const nk = normalizeLookupKey(k)
    if (nk && !norm.has(nk)) norm.set(nk, v)
    if (nk.length >= 100) {
      const prefix = nk.slice(0, 64)
      if (!longPrefixes.has(prefix)) longPrefixes.set(prefix, v)
    }
    if (nk.length >= 24) {
      const sp = nk.slice(0, 22)
      if (!shortPrefixes.has(sp)) shortPrefixes.set(sp, v)
    }
  }
  return { raw, lower, norm, longPrefixes, shortPrefixes }
}

function lookupDict(key: string): string | null {
  if (!activeDict) return null
  const { raw, lower, norm } = activeDict
  if (Object.prototype.hasOwnProperty.call(raw, key)) return raw[key]
  const alias = KEY_ALIASES[key]
  if (alias && Object.prototype.hasOwnProperty.call(raw, alias)) return raw[alias]
  const lk = key.toLowerCase()
  if (lower.has(lk)) return lower.get(lk)!
  const nk = normalizeLookupKey(key)
  if (nk && norm.has(nk)) return norm.get(nk)!
  return null
}

function formatMonth(monthIndex: number, short = false): string {
  try {
    return new Date(2026, monthIndex, 1).toLocaleDateString(activeCode, {
      month: short ? 'short' : 'long',
    })
  } catch {
    return short ? MONTH_SHORT[monthIndex] : MONTH_FULL[monthIndex]
  }
}

function translateMonthToken(token: string): string | null {
  const clean = token.trim()
  const fullIdx = MONTH_FULL.findIndex((m) => m.toLowerCase() === clean.toLowerCase())
  if (fullIdx >= 0) return formatMonth(fullIdx, false)
  const shortIdx = MONTH_SHORT.findIndex((m) => m.toLowerCase() === clean.toLowerCase())
  if (shortIdx >= 0) return formatMonth(shortIdx, true)
  return null
}

function translateDateString(raw: string): string | null {
  // e.g. "Dec 26, 2026" or "August 2026"
  const fullDate = raw.match(
    /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})$/i,
  )
  if (fullDate) {
    const [, mTok, dayStr, yearStr] = fullDate
    const mIdx =
      MONTH_SHORT.findIndex((m) => m.toLowerCase() === mTok.slice(0, 3).toLowerCase())
    if (mIdx >= 0) {
      try {
        return new Date(Number(yearStr), mIdx, Number(dayStr)).toLocaleDateString(activeCode, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      } catch {
        return raw
      }
    }
  }
  const monthYear = raw.match(
    /^(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})$/i,
  )
  if (monthYear) {
    const m = translateMonthToken(monthYear[1])
    if (m) return `${m} ${monthYear[2]}`
  }
  return null
}

function translateMonthWindow(raw: string, g: LangGrammar): string | null {
  // e.g. "Feb, Jun to Sep" or "Jan to Feb, Jun to Aug" or "Jun to Sep"
  const segments = raw.split(',').map((s) => s.trim())
  const out: string[] = []
  for (const seg of segments) {
    const range = seg.match(/^([A-Za-z]+)\s+(?:to|-|–)\s+([A-Za-z]+)$/i)
    if (range) {
      const m1 = translateMonthToken(range[1])
      const m2 = translateMonthToken(range[2])
      if (!m1 || !m2) return null
      out.push(g.compactNum ? `${m1}${g.to}${m2}` : `${m1} ${g.to} ${m2}`)
      continue
    }
    const single = translateMonthToken(seg)
    if (!single) return null
    out.push(single)
  }
  return out.length > 0 ? out.join(', ') : null
}

function translateUnitPhrase(count: string, rawUnit: string, g: LangGrammar): string | null {
  const key = rawUnit.toLowerCase() as UnitKey
  const unit = g.units[key]
  if (!unit) return null
  if (key === 'selected') {
    if (activeCode === 'zh' || activeCode === 'ja' || activeCode === 'ko') {
      return `${unit} ${count}`
    }
    return `${count} ${unit}`
  }
  return `${count}${g.compactNum ? '' : ' '}${unit}`
}

export function translateText(source: string): string {
  if (!activeDict || !source) return source
  const text = source.trim().replace(/\s+/g, ' ')
  if (!text) return source

  // Direct / alias / normalized lookup
  const direct = lookupDict(text)
  if (direct) return direct

  const g = GRAMMAR[activeCode]

  // Preserve wrapping curly/straight quotes around a translatable quote
  if ((text.startsWith('“') && text.endsWith('”')) || (text.startsWith('"') && text.endsWith('"'))) {
    const inner = text.slice(1, -1).trim()
    const translatedInner = lookupDict(inner)
    if (translatedInner) return `${text[0]}${translatedInner}${text[text.length - 1]}`
  }

  // Excerpt prefix match for truncated snippets/paragraphs ending with … or ...
  if (text.length >= 24 && (text.endsWith('…') || text.endsWith('...'))) {
    const nk = normalizeLookupKey(text.replace(/(?:\.\.\.|…)$/, ''))
    const fullTranslated =
      nk.length >= 64
        ? activeDict.longPrefixes.get(nk.slice(0, 64))
        : nk.length >= 22
          ? activeDict.shortPrefixes.get(nk.slice(0, 22))
          : undefined
    if (fullTranslated) {
      const isShortSnippet = text.length < 70
      const targetLen = isShortSnippet
        ? g?.compactNum
          ? 18
          : 34
        : g?.compactNum
          ? 110
          : 210
      if (fullTranslated.length <= targetLen) return fullTranslated
      const sliced = fullTranslated.slice(0, targetLen)
      const trimmed = g?.compactNum ? sliced : sliced.replace(/\s+\S*$/, '')
      return `${trimmed}…`
    }
  }

  if (!g) return source

  // Compact duration chips ("1-5d", "6-8d", "9+d", "7d")
  const compactDayMatch = text.match(/^(\d+(?:[–-]\d+|\+)?)d$/i)
  if (compactDayMatch) return g.compactDay(compactDayMatch[1])

  // People tier ("2–3 People tier", "6+ People tier")
  const peopleTierMatch = text.match(/^(\d+(?:[–-]\d+|\+)?)\s+People\s+tier$/i)
  if (peopleTierMatch) return g.peopleTier(peopleTierMatch[1])

  // "Lodges & Hotels in <Place>" / "Parks & Reserves in <Country>" / "More reserves in <Country>"
  const lodgesInMatch = text.match(/^Lodges\s*&\s*Hotels\s+in\s+(.+)$/i)
  if (lodgesInMatch) return g.lodgesIn(translateText(lodgesInMatch[1]))

  const parksInMatch = text.match(/^Parks\s*&\s*Reserves\s+in\s+(.+)$/i)
  if (parksInMatch) return g.parksIn(translateText(parksInMatch[1]))

  const moreResMatch = text.match(/^More\s+reserves\s+in\s+(.+)$/i)
  if (moreResMatch) return g.moreReservesIn(translateText(moreResMatch[1]))

  // "All 6 countries" / "All 70 reserves"
  const allCountriesMatch = text.match(/^All\s+(\d+)\s+countries$/i)
  if (allCountriesMatch) return g.allNCountries(allCountriesMatch[1])

  const allReservesMatch = text.match(/^All\s+(\d+)\s+reserves$/i)
  if (allReservesMatch) return g.allNReserves(allReservesMatch[1])

  // "0 peak · 5 great"
  const peakGreatMatch = text.match(/^(\d+)\s+peak\s*·\s*(\d+)\s+great$/i)
  if (peakGreatMatch) return g.peakGreat(peakGreatMatch[1], peakGreatMatch[2])

  // "<Country> guide" / "Key reserves in <Country>" / "All <Country> safaris"
  const countryGuideMatch = text.match(/^([A-Z][A-Za-z\s]{2,24})\s+guide$/)
  if (countryGuideMatch && countryGuideMatch[1].toLowerCase() !== 'travel') {
    return g.countryGuide(translateText(countryGuideMatch[1]))
  }

  const keyResMatch = text.match(/^Key\s+reserves\s+in\s+(.+)$/i)
  if (keyResMatch) return g.keyReservesIn(translateText(keyResMatch[1]))

  const allCountrySafMatch = text.match(/^All\s+([A-Z][A-Za-z\s]{2,24})\s+safaris$/i)
  if (allCountrySafMatch) return g.allCountrySafaris(translateText(allCountrySafMatch[1]))

  // "26 answers across 5 topics"
  const answersTopicsMatch = text.match(/^(\d+)\s+answers\s+across\s+(\d+)\s+topics$/i)
  if (answersTopicsMatch) return g.answersAcrossTopics(answersTopicsMatch[1], answersTopicsMatch[2])

  // Step 01..12
  const stepMatch = text.match(/^Step\s+(\d+)$/i)
  if (stepMatch) return g.step(stepMatch[1])

  // Day N: <Rest> / Day N · <Rest> / Day N <Rest>
  const dayWithRest = text.match(/^Day\s+(\d+(?:\s*[-–to]+\s*\d+)?)([\s:·\-–]+)(.+)$/i)
  if (dayWithRest) {
    const [, dayNum, sep, rest] = dayWithRest
    const translatedDay = g.day(dayNum.replace(/\s+/g, ''))
    const translatedRest = translateText(rest)
    const cleanSep = sep.includes(':') ? ': ' : sep.includes('·') ? ' · ' : ' '
    return `${translatedDay}${cleanSep}${translatedRest}`
  }

  // Day N
  const dayMatch = text.match(/^Day\s+(\d+)$/i)
  if (dayMatch) return g.day(dayMatch[1])

  // "N to M days" (e.g. "4 to 5 days", "6 to 8 days")
  const dayRange = text.match(/^(\d+)\s+to\s+(\d+)\s+days?$/i)
  if (dayRange) {
    const connector = g.compactNum ? g.to : ` ${g.to} `
    return `${dayRange[1]}${connector}${dayRange[2]}${g.compactNum ? '' : ' '}${g.units.days}`
  }

  // "N paired safaris"
  const pairedMatch = text.match(/^(\d+)\s+paired\s+safaris?$/i)
  if (pairedMatch) return g.pairedSafaris(pairedMatch[1])

  // "N min read"
  const minReadMatch = text.match(/^(\d+)\s+min\s+read$/i)
  if (minReadMatch) return g.minRead(minReadMatch[1])

  // "N added from Map"
  const addedMapMatch = text.match(/^(\d+)\s+added\s+from\s+Map$/i)
  if (addedMapMatch) return g.addedFromMap(addedMapMatch[1])

  // "+N more"
  const moreMatch = text.match(/^\+(\d+)\s+more$/i)
  if (moreMatch) return g.moreCount(moreMatch[1])

  // "N routes · swipe"
  const routesSwipeMatch = text.match(/^(\d+)\s+routes?\s*·\s*swipe$/i)
  if (routesSwipeMatch) return g.routesSwipe(routesSwipeMatch[1])

  // "N of 3 safaris selected"
  const ofThreeMatch = text.match(/^(\d+)\s+of\s+3\s+safaris?\s+selected$/i)
  if (ofThreeMatch) return g.ofThreeSelected(ofThreeMatch[1])

  // "N countries, distinct landscapes"
  const landscapesMatch = text.match(/^(\d+)\s+countr(?:y|ies),\s+distinct\s+landscapes$/i)
  if (landscapesMatch) return g.distinctLandscapes(landscapesMatch[1])

  // "Wildlife highlights across N countries in Month."
  const wildlifeMatch = text.match(/^Wildlife\s+highlights\s+across\s+(\d+)\s+countr(?:y|ies)\s+in\s+([A-Za-z]+)\.?$/i)
  if (wildlifeMatch) {
    const m = translateMonthToken(wildlifeMatch[2]) || wildlifeMatch[2]
    return g.wildlifeAcross(wildlifeMatch[1], m)
  }

  // "N mapped reserves across M safari countries."
  const mappedMatch = text.match(/^(\d+)\s+mapped\s+reserves?\s+across\s+(\d+)\s+safari\s+countr(?:y|ies)\.?$/i)
  if (mappedMatch) return g.mappedReserves(mappedMatch[1], mappedMatch[2])

  // "N mapped reserves and M curated camps & lodges."
  const mappedCuratedMatch = text.match(/^(\d+)\s+mapped\s+reserves?\s+and\s+(\d+)\s+curated\s+camps\s*&\s*lodges\.?$/i)
  if (mappedCuratedMatch) return g.mappedAndCurated(mappedCuratedMatch[1], mappedCuratedMatch[2])

  // "Safaris timed for December [in Tanzania]"
  const timedForMatch = text.match(/^Safaris\s+timed\s+for\s+([A-Za-z]+)(?:\s+in\s+(.+))?$/i)
  if (timedForMatch) {
    const m = translateMonthToken(timedForMatch[1]) || timedForMatch[1]
    const c = timedForMatch[2] ? translateText(timedForMatch[2]) : undefined
    return g.safarisTimedFor(m, c)
  }

  // "Plan for Dec"
  const planForMatch = text.match(/^Plan\s+for\s+([A-Za-z]+)$/i)
  if (planForMatch) {
    const m = translateMonthToken(planForMatch[1]) || planForMatch[1]
    return g.planFor(m)
  }

  // "Plan a <Country> safari"
  const planCountryMatch = text.match(/^Plan\s+a\s+(.+)\s+safari$/i)
  if (planCountryMatch) return g.planCountrySafari(translateText(planCountryMatch[1]))

  // "Plan around <Experience>"
  const planAroundMatch = text.match(/^Plan\s+around\s+(.+)$/i)
  if (planAroundMatch) return g.planAround(translateText(planAroundMatch[1]))

  // "<Country> reserves & islands"
  const reservesIslandsMatch = text.match(/^(.+)\s+reserves\s*&\s*islands$/i)
  if (reservesIslandsMatch && reservesIslandsMatch[1].toLowerCase() !== 'optional') {
    return g.reservesAndIslands(translateText(reservesIslandsMatch[1]))
  }

  // "Explore all N safaris/stays"
  const exploreAllMatch = text.match(/^Explore\s+all\s+(\d+)\s+([a-z]+)$/i)
  if (exploreAllMatch) {
    const unitKey = exploreAllMatch[2].toLowerCase() as UnitKey
    const unit = g.units[unitKey] || translateText(exploreAllMatch[2])
    return g.exploreAll(exploreAllMatch[1], unit)
  }

  // "Explore N safaris"
  const exploreNumMatch = text.match(/^Explore\s+(\d+)\s+([a-z]+)$/i)
  if (exploreNumMatch) {
    const unitKey = exploreNumMatch[2].toLowerCase() as UnitKey
    const unit = g.units[unitKey] || translateText(exploreNumMatch[2])
    return g.exploreAll(exploreNumMatch[1], unit)
  }

  // "Explore <Place/Country>"
  const exploreTargetMatch = text.match(/^Explore\s+(.+)$/i)
  if (exploreTargetMatch) {
    return g.explore(translateText(exploreTargetMatch[1]))
  }

  // "Open Plan (N)" / "Trip stops (N)" / "N stops added · Open Plan"
  const openPlanMatch = text.match(/^Open\s+Plan\s*\((\d+)\)$/i)
  if (openPlanMatch) return g.openPlan(openPlanMatch[1])

  const tripStopsMatch = text.match(/^Trip\s+stops\s*\((\d+)\)$/i)
  if (tripStopsMatch) return g.tripStops(tripStopsMatch[1])

  const stopsAddedMatch = text.match(/^(\d+)\s+stops?\s+added\s*·\s*Open\s+Plan$/i)
  if (stopsAddedMatch) return g.stopsAddedOpenPlan(stopsAddedMatch[1])

  // "Compare (2/3)" / "Compare (2)" / "Saved ready to compare (2)" / "Attach from your shortlist (2)"
  const compareRatioMatch = text.match(/^Compare\s*\((\d+)\/(\d+)\)$/i)
  if (compareRatioMatch) return g.compareRatio(compareRatioMatch[1], compareRatioMatch[2])

  const compareCountMatch = text.match(/^Compare\s*\((\d+)\)$/i)
  if (compareCountMatch) return g.compareCount(compareCountMatch[1])

  const savedCompareMatch = text.match(/^Saved\s+ready\s+to\s+compare\s*\((\d+)\)$/i)
  if (savedCompareMatch) return g.savedReadyCompare(savedCompareMatch[1])

  const shortlistMatch = text.match(/^Attach\s+from\s+your\s+shortlist\s*\((\d+)\)$/i)
  if (shortlistMatch) return g.attachShortlist(shortlistMatch[1])

  // Confirmation & Toast patterns
  const submittedMatch = text.match(/^Submitted\s+(.+)$/i)
  if (submittedMatch) {
    const d = translateDateString(submittedMatch[1]) || submittedMatch[1]
    return g.submittedOn(d)
  }

  const rememberedMatch = text.match(/^Remembered(?:\s+in\s+this\s+browser)?\s+for\s+(\d+)\s+days$/i)
  if (rememberedMatch) {
    return g.rememberedDays(rememberedMatch[1], text.toLowerCase().includes('browser'))
  }

  const briefRefMatch = text.match(/^Safari\s+brief\s+received\s*\(([^)]+)\)$/i)
  if (briefRefMatch) return g.briefReceivedRef(briefRefMatch[1])

  const msgRefMatch = text.match(/^Message\s+received\s*\(([^)]+)\)$/i)
  if (msgRefMatch) return g.messageReceivedRef(msgRefMatch[1])

  const basedOnMatch = text.match(/^Based\s+on\s+(\d+)\s+adults?(?:\s*\+\s*(\d+)\s+child(?:ren)?)?$/i)
  if (basedOnMatch) return g.basedOnParty(basedOnMatch[1], basedOnMatch[2])

  const estTotalMatch = text.match(/^Est\.\s+total\s+for\s+(\d+)\s+travellers?$/i)
  if (estTotalMatch) return g.estTotalTravellers(estTotalMatch[1])

  const langSetMatch = text.match(/^Language\s+set\s+to\s+(.+)$/i)
  if (langSetMatch) return g.langSetTo(langSetMatch[1])

  // Price expressions
  const underPriceMatch = text.match(/^Under\s+(\$[\d,]+)(\s+pp)?$/i)
  if (underPriceMatch) return g.underPrice(underPriceMatch[1], Boolean(underPriceMatch[2]))

  const priceRangeMatch = text.match(/^(\$[\d,]+)\s+to\s+(\$[\d,]+)(\s+pp)?$/i)
  if (priceRangeMatch) {
    return g.priceRange(priceRangeMatch[1], priceRangeMatch[2], Boolean(priceRangeMatch[3]))
  }

  const pricePlusMatch = text.match(/^(\$[\d,]+)\+(\s+pp)?$/i)
  if (pricePlusMatch) return g.pricePlus(pricePlusMatch[1], Boolean(pricePlusMatch[2]))

  const fromPriceMatch = text.match(/^From\s+(\$[\d,]+)(\s+pp)?$/i)
  if (fromPriceMatch) return g.fromPrice(fromPriceMatch[1], Boolean(fromPriceMatch[2]))

  // "Peak: Feb, Jun to Sep"
  const peakMatch = text.match(/^Peak:\s*(.+)$/i)
  if (peakMatch) {
    const win = translateMonthWindow(peakMatch[1], g) || translateText(peakMatch[1])
    return g.peak(win)
  }

  // Standalone number + unit (e.g. "7 days", "20 reserves", "1 selected", "2 adults")
  const numMatch = text.match(
    /^(\d+(?:[–-]\d+|\+)?)\s+(safaris?|trips?|days?|places?|reserves?|adults?|children|child|travellers?|guests?|months?|countries|country|selected|nights?|itineraries|itinerary|routes?|stays?|experiences?|stops?|reviews?|items?)$/i,
  )
  if (numMatch) {
    const res = translateUnitPhrase(numMatch[1], numMatch[2], g)
    if (res) return res
  }

  // "(N selected)"
  const parenSelected = text.match(/^\((\d+)\s+selected\)$/i)
  if (parenSelected) {
    const inner = translateUnitPhrase(parenSelected[1], 'selected', g)
    if (inner) return `(${inner})`
  }

  // "N safaris visit here"
  const visitMatch = text.match(/^(\d+)\s+(?:safaris?|itineraries)\s+visit\s+here$/i)
  if (visitMatch) {
    const res = translateUnitPhrase(visitMatch[1], 'safaris', g)
    if (res) return res
  }

  // "Label (N)"
  const countParen = text.match(/^(.+?)\s+\((\d+)\)$/)
  if (countParen) {
    const base = translateText(countParen[1])
    if (base !== countParen[1]) return `${base} (${countParen[2]})`
  }

  // Date strings ("Dec 26, 2026", "August 2026")
  const translatedDate = translateDateString(text)
  if (translatedDate) return translatedDate

  // Standalone month or month window ("July", "Dec", "Feb, Jun to Sep", "Jun to Sep")
  const singleMonth = translateMonthToken(text)
  if (singleMonth) return singleMonth

  const monthWin = translateMonthWindow(text, g)
  if (monthWin) return monthWin

  // Middle-dot separated chips ("Tanzania · 4 days", "2 adults, 1 child · Family")
  if (text.includes(' · ')) {
    const parts = text.split(' · ')
    const mapped = parts.map((p) => translateText(p))
    if (mapped.some((p, i) => p !== parts[i])) return mapped.join(' · ')
  }

  // Comma-separated short items ("2 adults, 1 child", "Tanzania, South Africa", "Jul, Aug")
  if (text.includes(', ') && text.length <= 90 && !/[.!?]$/.test(text)) {
    const parts = text.split(', ')
    if (parts.length <= 6) {
      const mapped = parts.map((p) => translateText(p))
      if (mapped.some((p, i) => p !== parts[i])) return mapped.join(', ')
    }
  }

  return source
}

function translateNodeValue(node: Node, attr = '') {
  const isAttr = Boolean(attr)
  const el = isAttr ? (node as Element) : null
  const value = isAttr ? el?.getAttribute(attr) : (node as CharacterData).data
  if (!value) return

  const record = originals.get(node) || {}
  const prev = record[attr]
  const source = prev?.output === value ? prev.source : value
  const trimmed = source.trim()
  if (!trimmed) return

  const output = activeDict ? source.replace(trimmed, () => translateText(trimmed)) : source
  if (activeDict && output === source && !isAttr) {
    queueDynamicIfNeeded(trimmed)
  }
  if (value === output) return

  record[attr] = { source, output }
  originals.set(node, record)
  if (isAttr && el) el.setAttribute(attr, output)
  else (node as CharacterData).data = output
}

function walkTree(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement
    if (!parent || parent.closest('textarea, input, script, style, code, pre, [translate="no"]')) return
    translateNodeValue(node)
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return
  const el = node as Element
  if (el.closest('[translate="no"], script, style, code, pre')) return
  for (const attr of TRANSLATED_ATTRIBUTES) {
    if (el.hasAttribute(attr)) translateNodeValue(el, attr)
  }
  if (el.matches('svg, textarea, input, img, video, canvas')) return
  for (const child of Array.from(el.childNodes)) {
    walkTree(child)
  }
}

export function reapplyLanguage() {
  if (typeof document === 'undefined' || isApplying) return
  isApplying = true
  try {
    observer?.disconnect()

    const langOpt = LANGUAGES.find((l) => l.code === activeCode) || LANGUAGES[0]
    document.documentElement.lang = langOpt.code
    document.documentElement.dir = langOpt.rtl ? 'rtl' : 'ltr'

    if (document.body) {
      walkTree(document.body)
    }

    if (activeDict && document.body) {
      if (!observer) {
        observer = new MutationObserver((changes) => {
          if (!activeDict || isApplying) return
          isApplying = true
          try {
            for (const change of changes) {
              if (change.type === 'attributes' && change.attributeName) {
                translateNodeValue(change.target, change.attributeName)
              } else if (change.type === 'characterData') {
                walkTree(change.target)
              } else {
                change.addedNodes.forEach((n) => {
                  if (n.isConnected) walkTree(n)
                })
              }
            }
            observer?.takeRecords()
          } finally {
            isApplying = false
          }
        })
      }
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributeFilter: [...TRANSLATED_ATTRIBUTES],
      })
    }
  } finally {
    isApplying = false
  }
}

export async function loadAndApplyLanguage(code: string): Promise<boolean> {
  const normalized = LANGUAGES.some((l) => l.code === code) ? code : 'en'
  if (normalized === 'en') {
    activeCode = 'en'
    activeDict = null
    reapplyLanguage()
    return true
  }

  let indexed = dictCache.get(normalized)
  if (!indexed) {
    const res = await fetch(`/assets/languages/${normalized}.json?v=${DICT_VERSION}`)
    if (!res.ok) return false
    const raw = (await res.json()) as Dict
    indexed = buildIndexedDict(raw)
    dictCache.set(normalized, indexed)
  }

  dynamicPending.clear()
  activeCode = normalized
  activeDict = indexed
  reapplyLanguage()
  return true
}
