const { trips, articles, photos, faq } = archive
// Contact details are edited in Studio → Website content. Values are escaped where used.
const site = archive.settings?.contact || {
  phone: '+255 766 531 943', officePhone: '+255 747 746 327', whatsapp: '255766531943',
  email: 'info@nashivaisafaris.com', address: 'AICC, East Africa Road, Arusha, Tanzania',
  usOffice: 'Puyallup, Washington', usPhone: '+1 (253) 651-2946',
  instagram: 'https://www.instagram.com/nashivaisafaris', linkedin: 'https://www.linkedin.com/company/nashivaisafaris/',
  tripadvisor: 'https://www.tripadvisor.com/Attraction_Review-g297913-d33863728-Reviews-Nashivai_Safaris-Arusha_Arusha_Region.html',
}
const telHref = (phone) => 'tel:' + String(phone).replace(/[^+\d]/g, '')
Object.assign(photos, {
  'kilimanjaro-camp': 'Expedition tents on Mount Kilimanjaro',
  'island-hotel': 'Pool and garden at a hotel in Jambiani, Zanzibar',
  'elephant-drive': 'An elephant beside a safari vehicle',
})
const languages = [
  ['gb', 'English', 'EN'],
  ['fr', 'Français', 'FR'],
  ['de', 'Deutsch', 'DE'],
  ['es', 'Español', 'ES'],
  ['it', 'Italiano', 'IT'],
  ['cn', '简体中文', 'ZH'],
  ['ru', 'Русский', 'RU'],
  ['sa', 'العربية', 'AR'],
  ['kr', '한국어', 'KO'],
  ['jp', '日本語', 'JA'],
]
const resources = [
  ['TANAPA', 'Tanzania National Parks', 'www.tanzaniaparks.go.tz/', 'tanapa'],
  ['NCAA', 'Ngorongoro Conservation Area Authority', 'www.ncaa.go.tz/', 'ncaa'],
  ['TAWA', 'Tanzania Wildlife Management Authority', 'tawa.go.tz/', 'tawa'],
  ['TTB', 'Tanzania Tourist Board', 'www.tanzaniatourism.go.tz/', 'ttb'],
  ['TATO', 'Tanzania Association of Tour Operators', 'tatotz.org/', 'tato'],
  ['ZCT', 'Zanzibar Commission for Tourism', 'zct.co.tz/', 'zct'],
  ['MNRT', 'Ministry of Natural Resources and Tourism', 'portal2.maliasili.go.tz/', 'mnrt'],
  ['Immigration', 'Tanzania Immigration Services', 'www.immigration.go.tz/', 'immigration'],
]
const placeEntries = archive.destinations.filter(item => item.id !== item.country)
const places = Object.fromEntries(placeEntries.map(({ id, name, pic, region, summary, notes, linkedTrips }) =>
  [id, [name, pic, region, summary, notes, linkedTrips.join(' ')]],
))
const hubMap = (items) => Object.fromEntries((items || []).map(({ id, name, pic, region, summary, notes, linkedTrips }) =>
  [id, [name, pic, region, summary, notes, (linkedTrips || []).join(' ')]],
))
const experiences = hubMap(archive.experiences)
const stays = hubMap(archive.stays)
