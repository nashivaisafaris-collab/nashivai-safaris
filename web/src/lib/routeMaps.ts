import type { Destination, Trip } from './types'

export interface ReliefBound {
  west: number
  east: number
  centerLat: number
  label: string
}

// Bounds of the local relief maps: west, east, centre latitude. Web Mercator, 3:2 on 900x600 canvas.
export const RELIEF_BOUNDS: Record<string, ReliefBound> = {
  north: { west: 33.4, east: 37.6, centerLat: -2.7, label: 'Northern Tanzania Circuit' },
  parks: { west: 35.05, east: 37.15, centerLat: -3.52, label: 'Arusha, Tarangire & Ngorongoro' },
  coast: { west: 31.7, east: 42, centerLat: -4, label: 'Tanzania Bush & Zanzibar Coast' },
  arusha: { west: 36.46, east: 37, centerLat: -3.33, label: 'Arusha & Momella Region' },
  moshi: { west: 36.98, east: 37.63, centerLat: -3.39, label: 'Moshi & Kilimanjaro Foothills' },
  kenya: { west: 32.45, east: 39.1, centerLat: -2.05, label: 'Kenya & Cross-Border Mara' },
  rwanda: { west: 29.12, east: 30.45, centerLat: -1.73, label: 'Rwanda Highlands' },
  east: { west: 27.8, east: 38.6, centerLat: -1.55, label: 'East Africa Multi-Country' },
  uganda: { west: 28.6, east: 33.3, centerLat: -0.35, label: 'Uganda Primate Circuit' },
  delta: { west: 20.9, east: 26.9, centerLat: -19.25, label: 'Botswana Okavango & Chobe' },
  cape: { west: 16.6, east: 28.2, centerLat: -33.7, label: 'Cape & Garden Route' },
  kruger: { west: 12.8, east: 37, centerLat: -29.6, label: 'South Africa Cape to Kruger' },
  kili: { west: 37.08, east: 37.63, centerLat: -3.095, label: 'Mount Kilimanjaro Routes' },
  meru: { west: 36.48, east: 36.99, centerLat: -3.3, label: 'Mount Meru Slopes' },
  isles: { west: 38, east: 41, centerLat: -5.55, label: 'Zanzibar & Pemba Archipelago' },
  zanzibar: { west: 38.66, east: 39.92, centerLat: -6.02, label: 'Zanzibar Island' },
  summit: { west: 36.28, east: 37.86, centerLat: -3.28, label: 'Arusha, Moshi & Kilimanjaro' },
  tanzania: { west: 28, east: 42, centerLat: -6.15, label: 'Tanzania Southern & Western Circuits' },
  'rwanda-all': { west: 28.65, east: 31.15, centerLat: -1.95, label: 'Rwanda Full Circuit' },
  'uganda-all': { west: 27.5, east: 36.2, centerLat: 1.55, label: 'Uganda Full Circuit' },
  'kenya-all': { west: 32.0, east: 43.4, centerLat: -1.2, label: 'Kenya Full Circuit & Coast' },
  'south-africa-east': { west: 20.5, east: 36.0, centerLat: -29.2, label: 'South Africa Bush, Drakensberg & Coast' },
  botswana: { west: 19.6, east: 29.8, centerLat: -20.5, label: 'Botswana Kalahari & Okavango' },
  namibia: { west: 8.5, east: 23.5, centerLat: -21.1, label: 'Namibia Desert, Coast & Etosha' },
  zambia: { west: 22.0, east: 34.4, centerLat: -14.8, label: 'Zambia Luangwa, Kafue & Zambezi' },
  zimbabwe: { west: 24.4, east: 33.4, centerLat: -18.2, label: 'Zimbabwe Falls, Hwange & Mana Pools' },
  'southern-africa': { west: 11.0, east: 36.5, centerLat: -22.5, label: 'Southern Africa Multi-Country' },
  'africa-relief': { west: -20.0, east: 54.0, centerLat: -2.0, label: 'Africa Continental Relief' },
}

export type RoutePointTuple = readonly [lat: number, lng: number, label?: string]

// Approximate areas for orientation. Individual properties are not geocoded.
export const ROUTE_POINTS: Record<string, RoutePointTuple> = {
  arusha: [-3.39, 36.68],
  tarangire: [-3.83, 36],
  crater: [-3.2, 35.48, 'Ngorongoro'],
  manyara: [-3.43, 35.81, 'Lake Manyara'],
  serengeti: [-2.45, 34.82],
  north: [-1.56, 34.32, 'Northern Serengeti'],
  park: [-3.26, 36.83, 'Arusha National Park'],
  momella: [-3.21, 36.89, 'Momella Lakes'],
  eyasi: [-3.52, 35.3, 'Lake Eyasi'],
  duluti: [-3.38, 36.79, 'Lake Duluti'],
  moshi: [-3.35, 37.34],
  materuni: [-3.26, 37.41],
  chemka: [-3.44, 37.19, 'Kikuletwa'],
  jro: [-3.43, 37.08, 'Kilimanjaro Airport'],
  maasai: [-3.48, 36.69, 'South of Arusha'],
  stone: [-6.16, 39.19, 'Stone Town'],
  nungwi: [-5.73, 39.3],
  kendwa: [-5.76, 39.29],
  matemwe: [-5.87, 39.35],
  mnemba: [-5.82, 39.39, 'Mnemba Atoll'],
  fumba: [-6.32, 39.28],
  jozani: [-6.24, 39.41, 'Jozani Forest'],
  zanzibar: [-6.13, 39.41, 'Zanzibar coast'],
  znz: [-6.22, 39.22, 'Zanzibar Airport'],
  pemba: [-5.1, 39.76],
  ngezi: [-4.94, 39.7, 'Ngezi Forest'],
  misali: [-5.24, 39.6],
  prison: [-6.12, 39.17, 'Prison Island'],
  maun: [-19.99, 23.42],
  delta: [-19.32, 22.76, 'Okavango Delta'],
  khwai: [-19.16, 23.76],
  chobe: [-17.85, 24.86, 'Chobe River'],
  kasane: [-17.8, 25.15],
  makgadikgadi: [-20.45, 24.67],
  nairobi: [-1.29, 36.82],
  amboseli: [-2.65, 37.25],
  naivasha: [-0.77, 36.36, 'Lake Naivasha'],
  mara: [-1.41, 35.02, 'Maasai Mara'],
  kigali: [-1.95, 30.06],
  volcanoes: [-1.45, 29.54, 'Volcanoes National Park'],
  cape: [-33.92, 18.42, 'Cape Town'],
  peninsula: [-34.25, 18.42, 'Cape Peninsula'],
  franschhoek: [-33.91, 19.12],
  stellenbosch: [-33.94, 18.86],
  sabi: [-24.9, 31.5, 'Sabi Sand'],
  johannesburg: [-26.2, 28.05],
  hermanus: [-34.42, 19.24],
  knysna: [-34.04, 23.05],
  tsitsikamma: [-34.01, 23.9],
  eastern: [-33.5, 26, 'Eastern Cape'],
  gqeberha: [-33.98, 25.62],
  entebbe: [0.06, 32.46],
  kibale: [0.47, 30.38],
  queen: [-0.2, 29.94, 'Queen Elizabeth National Park'],
  ishasha: [-0.6, 29.69],
  bwindi: [-1.05, 29.65],
  mutanda: [-1.23, 29.67, 'Lake Mutanda'],
  machame: [-3.096, 37.266],
  shira: [-3.067, 37.276],
  barranco: [-3.095, 37.33],
  karanga: [-3.113, 37.355],
  barafu: [-3.1, 37.379],
  mweka: [-3.157, 37.367],
  gate: [-3.22, 37.341, 'Mweka Gate'],
  forest: [-2.997, 37.175, 'Mti Mkubwa'],
  shira1: [-3.013, 37.229, 'Shira 1'],
  shira2: [-3.054, 37.276, 'Shira 2'],
  millennium: [-3.133, 37.372],
  mandara: [-3.182, 37.513],
  horombo: [-3.14, 37.439],
  kibo: [-3.082, 37.389],
  marangu: [-3.244, 37.518, 'Marangu Gate'],
  moir: [-3.042, 37.3],
  third: [-3.045, 37.411, 'Third Cave'],
  school: [-3.068, 37.386, 'School Hut'],
  rongai: [-2.984, 37.448],
  kikelewa: [-3.053, 37.448],
  mawenzi: [-3.08, 37.457, 'Mawenzi Tarn'],
  umbwe: [-3.128, 37.311, 'Umbwe Caves'],
  miriakamba: [-3.23, 36.81],
  saddle: [-3.22, 36.77, 'Saddle Hut'],
  dar: [-6.79, 39.21, 'Dar es Salaam'],
  mikumi: [-7.4, 37.2, 'Mikumi National Park'],
  ruaha: [-7.65, 34.95, 'Ruaha National Park'],
  nyerere: [-7.85, 37.9, 'Nyerere (Selous)'],
  katavi: [-6.85, 31.22, 'Katavi National Park'],
  mahale: [-6.17, 29.78, 'Mahale Mountains'],
  kigoma: [-4.88, 29.63, 'Kigoma'],
  gombe: [-4.67, 29.63, 'Gombe Stream'],
  mwanza: [-2.52, 32.9, 'Mwanza'],
  rubondo: [-2.3, 31.85, 'Rubondo Island'],
  mkomazi: [-4.18, 38.07, 'Mkomazi National Park'],
  mbeya: [-8.91, 33.46, 'Mbeya'],
  kitulo: [-9.07, 33.9, 'Kitulo Plateau'],
  rungwe: [-9.13, 33.67, 'Mount Rungwe'],
  mafia: [-7.86, 39.78, 'Mafia Archipelago'],
  kilwa: [-8.95, 39.51, 'Kilwa Ruins'],
  bagamoyo: [-6.44, 38.9, 'Bagamoyo'],
  udzungwa: [-7.81, 36.84, 'Udzungwa Mountains'],
  pangani: [-5.43, 38.98, 'Pangani Coast'],
  saadani: [-6.03, 38.77, 'Saadani National Park'],
  hanang: [-4.44, 35.4, 'Mount Hanang'],
  tanganyika: [-5.45, 29.76, 'Lake Tanganyika'],
  victoria: [-2.15, 33.08, 'Lake Victoria'],
  natron: [-2.42, 36, 'Lake Natron'],
  usambara: [-4.78, 38.3, 'Usambara Mountains'],
  lengai: [-2.76, 35.91, 'Ol Doinyo Lengai'],
  nyasa: [-9.5, 34.02, 'Lake Nyasa'],
  windhoek: [-22.56, 17.08, 'Windhoek'],
  lusaka: [-15.39, 28.32, 'Lusaka'],
  harare: [-17.83, 31.05, 'Harare'],
  akagera: [-1.88, 30.71, 'Akagera National Park'],
  nyungwe: [-2.48, 29.22, 'Nyungwe Forest'],
  kivu: [-2.15, 29.17, 'Lake Kivu'],
  murchison: [2.25, 31.75, 'Murchison Falls'],
  kidepo: [3.85, 33.85, 'Kidepo Valley'],
  semliki: [0.84, 30.05, 'Semliki Forest'],
  jinja: [0.43, 33.2, 'Jinja & Nile'],
  rwenzori: [0.38, 29.92, 'Rwenzori Mountains'],
  mgahinga: [-1.38, 29.65, 'Mgahinga Gorilla Park'],
  lewa: [0.2, 37.45, 'Lewa Conservancy'],
  olpejeta: [0, 36.96, 'Ol Pejeta'],
  samburu: [0.62, 37.53, 'Samburu Reserve'],
  turkana: [3.55, 36.05, 'Lake Turkana'],
  nakuru: [-0.36, 36.09, 'Lake Nakuru'],
  hellsgate: [-0.91, 36.32, 'Hell’s Gate'],
  chyulu: [-2.68, 37.88, 'Chyulu Hills'],
  tsavowest: [-3.05, 38.05, 'Tsavo West'],
  tsavoeast: [-2.85, 38.75, 'Tsavo East'],
  diani: [-4.32, 39.58, 'Diani Beach'],
  aberdare: [-0.42, 36.7, 'Aberdare Park'],
  mtkenya: [-0.15, 37.31, 'Mount Kenya'],
  lamu: [-2.27, 40.9, 'Lamu Island'],
  madikwe: [-24.75, 26.25, 'Madikwe Reserve'],
  waterberg: [-24.25, 28.25, 'Waterberg'],
  drakensberg: [-29.25, 29.28, 'Drakensberg'],
  kzn: [-28.05, 32.45, 'KwaZulu-Natal'],
  kwandwe: [-33.15, 26.58, 'Kwandwe Reserve'],
  ckgr: [-22, 23.8, 'Central Kalahari'],
  nxai: [-19.92, 24.78, 'Nxai Pan'],
  sossusvlei: [-24.73, 15.29, 'Sossusvlei & Deadvlei'],
  walvisbay: [-22.96, 14.51, 'Walvis Bay'],
  damaraland: [-20.59, 14.37, 'Damaraland'],
  etosha: [-18.85, 16.33, 'Etosha National Park'],
  skeleton: [-20.15, 13.15, 'Skeleton Coast'],
  kaokoland: [-17.4, 13.85, 'Kaokoland & Kunene'],
  luangwa: [-13.08, 31.78, 'South Luangwa'],
  lowerzambezi: [-15.52, 29.55, 'Lower Zambezi'],
  kafue: [-14.35, 25.85, 'Kafue & Busanga'],
  livingstone: [-17.85, 25.85, 'Livingstone'],
  vicfalls: [-17.95, 25.82, 'Victoria Falls'],
  hwange: [-19.12, 26.58, 'Hwange National Park'],
  manapools: [-15.85, 29.35, 'Mana Pools'],
  kariba: [-16.88, 28.6, 'Lake Kariba'],
  greatzimbabwe: [-20.27, 30.93, 'Great Zimbabwe'],
}

export type RoutePointKind = 'hub' | 'reserve' | 'camp'

export interface RouteCatalogPoint {
  key: string
  name: string
  country: string
  region: string
  lat: number
  lng: number
  kind: RoutePointKind
}

const ROUTE_POINT_META: Record<string, { country: string; kind: RoutePointKind; region?: string }> = {
  arusha: { country: 'tanzania', kind: 'hub', region: 'Northern Tanzania Hub' },
  moshi: { country: 'tanzania', kind: 'hub', region: 'Kilimanjaro Foothills' },
  jro: { country: 'tanzania', kind: 'hub', region: 'International Airport' },
  dar: { country: 'tanzania', kind: 'hub', region: 'Coastal Hub & Airport' },
  kigoma: { country: 'tanzania', kind: 'hub', region: 'Lake Tanganyika Hub' },
  mwanza: { country: 'tanzania', kind: 'hub', region: 'Lake Victoria Hub' },
  mbeya: { country: 'tanzania', kind: 'hub', region: 'Southern Highlands Hub' },
  stone: { country: 'tanzania', kind: 'hub', region: 'Zanzibar Historic Town' },
  znz: { country: 'tanzania', kind: 'hub', region: 'Zanzibar Airport' },
  nungwi: { country: 'tanzania', kind: 'reserve', region: 'North Zanzibar' },
  kendwa: { country: 'tanzania', kind: 'reserve', region: 'Northwest Zanzibar' },
  matemwe: { country: 'tanzania', kind: 'reserve', region: 'Northeast Zanzibar' },
  mnemba: { country: 'tanzania', kind: 'reserve', region: 'Zanzibar Marine Atoll' },
  fumba: { country: 'tanzania', kind: 'reserve', region: 'Southwest Zanzibar' },
  jozani: { country: 'tanzania', kind: 'reserve', region: 'Zanzibar Forest' },
  prison: { country: 'tanzania', kind: 'reserve', region: 'Zanzibar Channel' },
  ngezi: { country: 'tanzania', kind: 'reserve', region: 'Pemba Forest' },
  misali: { country: 'tanzania', kind: 'reserve', region: 'Pemba Marine Reserve' },
  north: { country: 'tanzania', kind: 'reserve', region: 'Mara River / Kogatende' },
  momella: { country: 'tanzania', kind: 'reserve', region: 'Arusha National Park' },
  eyasi: { country: 'tanzania', kind: 'reserve', region: 'Rift Valley Lakes' },
  duluti: { country: 'tanzania', kind: 'reserve', region: 'Arusha Crater Lake' },
  chemka: { country: 'tanzania', kind: 'reserve', region: 'Kilimanjaro Hot Springs' },
  maasai: { country: 'tanzania', kind: 'reserve', region: 'Arusha Cultural Belt' },
  maun: { country: 'botswana', kind: 'hub', region: 'Okavango Gateway' },
  khwai: { country: 'botswana', kind: 'reserve', region: 'Moremi / Khwai Concession' },
  nairobi: { country: 'kenya', kind: 'hub', region: 'Kenya Gateway & Airport' },
  kigali: { country: 'rwanda', kind: 'hub', region: 'Rwanda Gateway & Airport' },
  entebbe: { country: 'uganda', kind: 'hub', region: 'Uganda Gateway & Airport' },
  ishasha: { country: 'uganda', kind: 'reserve', region: 'Southern Queen Elizabeth' },
  mutanda: { country: 'uganda', kind: 'reserve', region: 'Bwindi Foothills Lake' },
  johannesburg: { country: 'south-africa', kind: 'hub', region: 'International Gateway' },
  gqeberha: { country: 'south-africa', kind: 'hub', region: 'Eastern Cape Airport' },
  windhoek: { country: 'namibia', kind: 'hub', region: 'Namibia Gateway & Airport' },
  lusaka: { country: 'zambia', kind: 'hub', region: 'Zambia Gateway & Airport' },
  harare: { country: 'zimbabwe', kind: 'hub', region: 'Zimbabwe Gateway & Airport' },
  peninsula: { country: 'south-africa', kind: 'reserve', region: 'Cape Point & Peninsula' },
  sabi: { country: 'south-africa', kind: 'reserve', region: 'Greater Kruger Private Reserve' },
  tsitsikamma: { country: 'south-africa', kind: 'reserve', region: 'Garden Route Coast' },
  machame: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Trek Camp' },
  shira: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Trek Camp' },
  barranco: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Trek Camp' },
  karanga: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Trek Camp' },
  barafu: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Summit Camp' },
  mweka: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Descent Camp' },
  gate: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Park Gate' },
  forest: { country: 'tanzania', kind: 'camp', region: 'Lemosho Route Camp' },
  shira1: { country: 'tanzania', kind: 'camp', region: 'Lemosho Route Camp' },
  shira2: { country: 'tanzania', kind: 'camp', region: 'Lemosho Route Camp' },
  millennium: { country: 'tanzania', kind: 'camp', region: 'Kilimanjaro Descent Camp' },
  mandara: { country: 'tanzania', kind: 'camp', region: 'Marangu Route Hut' },
  horombo: { country: 'tanzania', kind: 'camp', region: 'Marangu Route Hut' },
  kibo: { country: 'tanzania', kind: 'camp', region: 'Marangu Summit Hut' },
  marangu: { country: 'tanzania', kind: 'camp', region: 'Marangu Park Gate' },
  moir: { country: 'tanzania', kind: 'camp', region: 'Northern Circuit Camp' },
  third: { country: 'tanzania', kind: 'camp', region: 'Northern Circuit Camp' },
  school: { country: 'tanzania', kind: 'camp', region: 'Northern Circuit Camp' },
  rongai: { country: 'tanzania', kind: 'camp', region: 'Rongai Route Camp' },
  kikelewa: { country: 'tanzania', kind: 'camp', region: 'Rongai Route Camp' },
  mawenzi: { country: 'tanzania', kind: 'camp', region: 'Rongai Route Camp' },
  umbwe: { country: 'tanzania', kind: 'camp', region: 'Umbwe Route Camp' },
  miriakamba: { country: 'tanzania', kind: 'camp', region: 'Mount Meru Hut' },
  saddle: { country: 'tanzania', kind: 'camp', region: 'Mount Meru Hut' },
}

// Legacy short keys that map directly to a canonical Destination id in PostgreSQL
const LEGACY_KEY_TO_PARK_ID: Record<string, string> = {
  crater: 'ngorongoro',
  manyara: 'manyara',
  park: 'arusha',
  tarangire: 'tarangire',
  serengeti: 'serengeti',
  materuni: 'materuni',
  zanzibar: 'zanzibar',
  pemba: 'pemba',
  delta: 'okavango-delta',
  chobe: 'chobe',
  kasane: 'kasane',
  makgadikgadi: 'makgadikgadi',
  amboseli: 'amboseli',
  naivasha: 'lake-naivasha',
  mara: 'maasai-mara',
  volcanoes: 'volcanoes',
  cape: 'cape-town',
  franschhoek: 'franschhoek',
  stellenbosch: 'stellenbosch',
  hermanus: 'hermanus',
  knysna: 'knysna',
  eastern: 'eastern-cape',
  kibale: 'kibale',
  queen: 'queen-elizabeth',
  bwindi: 'bwindi',
  mikumi: 'mikumi',
  ruaha: 'ruaha',
  nyerere: 'nyerere',
  katavi: 'katavi',
  mahale: 'mahale',
  gombe: 'gombe',
  rubondo: 'rubondo',
  mkomazi: 'mkomazi',
  kitulo: 'kitulo',
  rungwe: 'rungwe',
  mafia: 'mafia',
  kilwa: 'kilwa',
  bagamoyo: 'bagamoyo',
  udzungwa: 'udzungwa',
  pangani: 'pangani',
  saadani: 'saadani',
  hanang: 'hanang',
  tanganyika: 'tanganyika',
  victoria: 'victoria',
  natron: 'natron',
  usambara: 'usambara',
  lengai: 'lengai',
  nyasa: 'nyasa',
  akagera: 'akagera',
  nyungwe: 'nyungwe',
  kivu: 'lake-kivu',
  murchison: 'murchison-falls',
  kidepo: 'kidepo',
  semliki: 'semliki',
  jinja: 'jinja-nile',
  rwenzori: 'rwenzori',
  mgahinga: 'mgahinga',
  lewa: 'lewa',
  olpejeta: 'ol-pejeta',
  samburu: 'samburu',
  turkana: 'lake-turkana',
  nakuru: 'lake-nakuru',
  hellsgate: 'hells-gate',
  chyulu: 'chyulu-hills',
  tsavowest: 'tsavo-west',
  tsavoeast: 'tsavo-east',
  diani: 'diani-beach',
  aberdare: 'aberdare',
  mtkenya: 'mount-kenya',
  lamu: 'lamu',
  madikwe: 'madikwe',
  waterberg: 'waterberg',
  drakensberg: 'drakensberg',
  kzn: 'kwazulu-natal',
  kwandwe: 'kwandwe',
  ckgr: 'central-kalahari',
  nxai: 'nxai-pan',
  sossusvlei: 'sossusvlei',
  walvisbay: 'walvis-bay',
  damaraland: 'damaraland',
  etosha: 'etosha',
  skeleton: 'skeleton-coast',
  kaokoland: 'kaokoland',
  luangwa: 'south-luangwa',
  lowerzambezi: 'lower-zambezi',
  kafue: 'kafue',
  livingstone: 'livingstone',
  vicfalls: 'victoria-falls',
  hwange: 'hwange',
  manapools: 'mana-pools',
  kariba: 'lake-kariba',
  greatzimbabwe: 'great-zimbabwe',
}

export type SafariRouteEntry = readonly [area: string, sequence: string, start?: string]

// One area per published day (or activity on day tours). Optional third field is the starting point.
export const SAFARI_ROUTES: Record<string, SafariRouteEntry> = {
  B01: ['delta', 'delta delta delta khwai khwai chobe chobe kasane', 'maun'],
  B02: ['delta', 'makgadikgadi makgadikgadi makgadikgadi delta delta delta maun', 'maun'],
  B03: ['botswana', 'ckgr ckgr nxai nxai delta delta delta maun', 'maun'],
  K01: ['kenya', 'nairobi amboseli amboseli naivasha mara mara mara nairobi'],
  K02: ['kenya', 'arusha tarangire crater north north north mara mara mara mara nairobi'],
  K03: ['kenya-all', 'nairobi olpejeta olpejeta lewa lewa samburu samburu nairobi'],
  K04: ['kenya-all', 'nakuru hellsgate chyulu tsavowest tsavoeast diani diani diani nairobi', 'nairobi'],
  K05: ['kenya-all', 'aberdare aberdare mtkenya mtkenya lamu lamu lamu nairobi', 'nairobi'],
  R01: ['rwanda', 'kigali volcanoes volcanoes kigali'],
  R02: ['east', 'kigali volcanoes volcanoes arusha crater crater serengeti serengeti serengeti jro'],
  R03: ['rwanda-all', 'kigali akagera akagera nyungwe nyungwe volcanoes kigali'],
  R04: ['rwanda-all', 'kigali nyungwe nyungwe kivu kigali'],
  R05: ['rwanda', 'kigali volcanoes volcanoes volcanoes kigali'],
  S01: ['kruger', 'cape cape peninsula franschhoek stellenbosch sabi sabi sabi sabi johannesburg'],
  S02: ['cape', 'cape peninsula hermanus knysna tsitsikamma eastern eastern eastern gqeberha'],
  S03: ['south-africa-east', 'waterberg waterberg waterberg madikwe madikwe madikwe johannesburg', 'johannesburg'],
  S04: ['south-africa-east', 'drakensberg drakensberg kzn kzn kwandwe kwandwe kwandwe gqeberha', 'johannesburg'],
  U01: ['uganda', 'entebbe kibale kibale queen ishasha bwindi bwindi entebbe'],
  U02: ['east', 'entebbe bwindi bwindi mutanda arusha tarangire crater serengeti serengeti serengeti serengeti jro'],
  U03: ['uganda-all', 'jinja murchison murchison kidepo kidepo semliki kibale kibale entebbe', 'entebbe'],
  U04: ['uganda', 'semliki rwenzori queen queen mgahinga mgahinga entebbe', 'entebbe'],
  NA01: ['namibia', 'windhoek sossusvlei sossusvlei walvisbay walvisbay damaraland damaraland etosha etosha windhoek'],
  NA02: ['namibia', 'sossusvlei sossusvlei skeleton skeleton damaraland damaraland kaokoland kaokoland windhoek', 'windhoek'],
  ZM01: ['zambia', 'luangwa luangwa luangwa luangwa lowerzambezi lowerzambezi lowerzambezi lusaka', 'lusaka'],
  ZM02: ['zambia', 'kafue kafue kafue kafue livingstone livingstone livingstone', 'lusaka'],
  ZW01: ['zimbabwe', 'vicfalls vicfalls hwange hwange hwange manapools manapools manapools harare'],
  ZW02: ['zimbabwe', 'vicfalls hwange hwange kariba kariba greatzimbabwe greatzimbabwe harare'],
  T01: ['parks', 'manyara crater arusha', 'arusha'],
  T02: ['parks', 'tarangire tarangire crater arusha', 'arusha'],
  T03: ['north', 'serengeti serengeti crater crater arusha', 'arusha'],
  T04: ['coast', 'manyara tarangire tarangire crater crater kendwa kendwa kendwa kendwa kendwa znz', 'arusha'],
  T05: ['arusha', 'park park momella arusha', 'arusha'],
  T06: ['arusha', 'duluti duluti arusha arusha arusha', 'arusha'],
  T07: ['parks', 'eyasi eyasi eyasi eyasi arusha', 'arusha'],
  T08: ['moshi', 'materuni materuni chemka chemka moshi', 'moshi'],
  T09: ['parks', 'crater crater crater crater arusha', 'arusha'],
  T10: ['arusha', 'maasai', 'arusha'],
  T11: ['moshi', 'materuni', 'moshi'],
  T12: ['north', 'arusha tarangire tarangire manyara manyara serengeti serengeti serengeti crater arusha'],
  T13: ['north', 'manyara serengeti serengeti crater crater arusha', 'arusha'],
  T14: ['north', 'tarangire tarangire manyara serengeti serengeti serengeti crater arusha'],
  T15: ['coast', 'arusha tarangire crater serengeti serengeti zanzibar zanzibar stone znz'],
  T16: ['coast', 'serengeti serengeti serengeti crater zanzibar zanzibar stone zanzibar zanzibar znz', 'arusha'],
  T17: ['north', 'serengeti serengeti crater crater arusha', 'arusha'],
  T18: ['north', 'arusha tarangire serengeti serengeti crater'],
  T19: ['north', 'serengeti serengeti north crater crater arusha', 'arusha'],
  T20: ['coast', 'tarangire serengeti serengeti north north crater crater matemwe matemwe mnemba matemwe matemwe znz', 'arusha'],
  T21: ['north', 'tarangire north north north crater crater arusha', 'arusha'],
  T22: ['north', 'north north north serengeti serengeti crater arusha', 'arusha'],
  T23: ['north', 'tarangire tarangire serengeti serengeti north north crater crater arusha', 'arusha'],
  T24: ['north', 'arusha tarangire serengeti serengeti serengeti crater crater arusha'],
  T25: ['north', 'serengeti crater arusha', 'arusha'],
  T26: ['coast', 'tarangire serengeti serengeti crater crater nungwi nungwi nungwi nungwi znz', 'arusha'],
  T27: ['coast', 'serengeti serengeti crater arusha zanzibar stone mnemba znz', 'arusha'],
  T28: ['coast', 'machame shira barranco karanga barafu mweka nungwi nungwi nungwi nungwi nungwi znz'],
  T29: ['kili', 'machame shira barranco karanga barafu mweka gate'],
  T30: ['kili', 'forest shira1 shira2 barranco karanga barafu millennium gate'],
  T31: ['summit', 'arusha arusha machame shira barranco karanga barafu millennium gate'],
  T32: ['kili', 'mandara horombo horombo kibo horombo marangu', 'marangu'],
  T33: ['summit', 'moshi forest shira1 shira2 moir third school mweka gate'],
  T34: ['kili', 'rongai kikelewa mawenzi mawenzi kibo horombo mandara marangu'],
  T35: ['summit', 'moshi moshi umbwe barranco karanga barafu millennium gate'],
  T36: ['meru', 'miriakamba saddle miriakamba arusha'],
  T37: ['isles', 'stone stone stone pemba pemba ngezi pemba pemba'],
  T38: ['isles', 'stone stone prison pemba pemba pemba misali znz'],
  T39: ['zanzibar', 'nungwi nungwi znz', 'stone'],
  T40: ['zanzibar', 'zanzibar fumba zanzibar znz', 'stone'],
  T41: ['zanzibar', 'matemwe jozani mnemba matemwe znz', 'stone'],
  T42: ['tanzania', 'mikumi mikumi ruaha ruaha ruaha nyerere nyerere dar', 'dar'],
  T43: ['tanzania', 'katavi katavi katavi mahale mahale mahale mahale arusha', 'arusha'],
  T44: ['tanzania', 'gombe gombe mwanza rubondo rubondo mwanza', 'kigoma'],
  T45: ['coast', 'mkomazi mkomazi park momella arusha', 'arusha'],
  T46: ['tanzania', 'kitulo rungwe ruaha ruaha ruaha dar', 'mbeya'],
  T47: ['tanzania', 'mafia mafia mafia mafia dar', 'dar'],
  T48: ['tanzania', 'bagamoyo saadani saadani pangani pangani dar', 'dar'],
  T49: ['tanzania', 'kilwa kilwa kilwa udzungwa udzungwa mikumi dar', 'dar'],
  T50: ['coast', 'mkomazi usambara usambara pangani pangani arusha', 'arusha'],
  T51: ['coast', 'hanang hanang eyasi eyasi arusha', 'arusha'],
  T52: ['tanzania', 'natron natron serengeti serengeti victoria mwanza', 'arusha'],
  T53: ['tanzania', 'gombe gombe tanganyika mahale mahale kigoma', 'kigoma'],
  T54: ['north', 'natron lengai lengai arusha', 'arusha'],
  T55: ['tanzania', 'kitulo rungwe nyasa nyasa nyasa mbeya', 'mbeya'],
}

// Approximate one-way transfers between key safari areas.
const DRIVE_TIMES: Record<string, string> = {
  'arusha tarangire': '2-3 hr',
  'arusha manyara': '2 hr',
  'arusha crater': '3 hr',
  'arusha ngorongoro': '3 hr',
  'manyara tarangire': '1.5-2.5 hr',
  'manyara crater': '1.5-2.5 hr',
  'manyara ngorongoro': '1.5-2.5 hr',
  'tarangire crater': '3-4 hr',
  'tarangire ngorongoro': '3-4 hr',
  'crater serengeti': '3-4.5 hr',
  'ngorongoro serengeti': '3-4.5 hr',
  'nairobi amboseli': '4-5 hr',
  'mara nairobi': '5-6 hr',
  'maasai-mara nairobi': '5-6 hr',
  'kigali volcanoes': '3 hr',
  'ishasha bwindi': '2-3 hr',
  'moshi materuni': '30 min',
  'arusha maasai': '45 min',
  'dar mikumi': '4 hr SGR train or 5-6 hr road',
  'arusha mkomazi': '3-3.5 hr',
  'mkomazi park': '3 hr',
  'mbeya kitulo': '2.5-3 hr',
  'kitulo rungwe': '1.5 hr',
  'kigoma gombe': '1.5-2 hr boat',
  'dar mafia': '35 min flight',
  'dar bagamoyo': '1.5-2 hr',
  'bagamoyo saadani': '2-2.5 hr',
  'saadani pangani': '2-2.5 hr',
  'dar kilwa': '5-6 hr road or 45 min flight',
  'mikumi udzungwa': '1.5 hr',
  'mkomazi usambara': '2-2.5 hr',
  'usambara pangani': '3-3.5 hr',
  'arusha hanang': '4.5-5 hr',
  'hanang eyasi': '3.5-4 hr',
  'arusha natron': '4-4.5 hr',
  'natron serengeti': '3.5-4 hr',
  'serengeti victoria': '2-2.5 hr',
  'victoria mwanza': '1.5-2 hr',
  'gombe tanganyika': '1.5 hr boat',
  'tanganyika mahale': '3-4 hr boat or 40 min flight',
  'natron lengai': '30 min transfer to trailhead',
  'rungwe nyasa': '2-2.5 hr',
  'nyasa mbeya': '3-3.5 hr',
}

export interface RoutePin {
  x: number
  y: number
  lat: number
  lng: number
  name: string
  key: string
}

export interface ResolvedRouteMap {
  mode: 'relief' | 'vector'
  area: string
  areaLabel: string
  imageSrc: string | null
  origin: RoutePin | null
  points: RoutePin[]
}

const merc = (v: number) => (Math.asinh(Math.tan((v * Math.PI) / 180)) * 180) / Math.PI
const invMerc = (my: number) => (Math.atan(Math.sinh((my * Math.PI) / 180)) * 180) / Math.PI
const quantizeDeg = (v: number) => Math.round(v * 20) / 20

export function projectReliefBound(
  bounds: ReliefBound,
  lat: number,
  lng: number,
): { x: number; y: number } {
  const span = bounds.east - bounds.west
  const x = ((lng - bounds.west) / span) * 900
  const y = 300 + ((merc(bounds.centerLat) - merc(lat)) / span) * 900
  return { x, y }
}

export function projectReliefPoint(
  area: string,
  lat: number,
  lng: number,
): { x: number; y: number } {
  const bounds = RELIEF_BOUNDS[area] || RELIEF_BOUNDS.north
  return projectReliefBound(bounds, lat, lng)
}

/**
 * Computes a quantized 3:2 Web Mercator bounding box around any set of African coordinates
 * for on-demand shaded relief generation via /api/relief-map.
 */
export function computeDynamicReliefBound(
  coords: { lat: number; lng: number }[],
): ReliefBound | null {
  if (coords.length === 0) return null

  let minLng = Infinity
  let maxLng = -Infinity
  let minMerc = Infinity
  let maxMerc = -Infinity

  for (const c of coords) {
    if (c.lat < -44 || c.lat > 44 || c.lng < -28 || c.lng > 68) return null
    if (c.lng < minLng) minLng = c.lng
    if (c.lng > maxLng) maxLng = c.lng
    const m = merc(c.lat)
    if (m < minMerc) minMerc = m
    if (m > maxMerc) maxMerc = m
  }

  const dLng = maxLng - minLng
  const dMerc = maxMerc - minMerc
  // Keep stops cleanly padded inside the central ~56% of the 3:2 canvas
  const rawSpan = Math.max(dLng / 0.56, (dMerc / 0.56) * 1.5, 2.4)
  if (rawSpan > 68) return null

  const span = Math.max(0.6, Math.min(68, quantizeDeg(rawSpan)))
  const midLng = (minLng + maxLng) / 2
  const midMerc = (minMerc + maxMerc) / 2

  let west = quantizeDeg(midLng - span / 2)
  let east = quantizeDeg(west + span)
  if (west < -29) {
    west = -29
    east = Math.min(69, quantizeDeg(west + span))
  }
  if (east > 69) {
    east = 69
    west = Math.max(-29, quantizeDeg(east - span))
  }

  const centerLat = Math.max(-44, Math.min(44, quantizeDeg(invMerc(midMerc))))
  if (east - west < 0.5) return null

  return {
    west,
    east,
    centerLat,
    label: 'Custom Shaded Relief (Auto-Fit)',
  }
}

export function buildDynamicReliefUrl(bounds: ReliefBound): string {
  return `/api/relief-map?w=${bounds.west.toFixed(2)}&e=${bounds.east.toFixed(2)}&c=${bounds.centerLat.toFixed(2)}`
}

function formatRoutePointName(key: string, label?: string): string {
  if (label) return label
  return key.charAt(0).toUpperCase() + key.slice(1)
}

/**
 * Unified searchable catalogue combining all live database reserves + curated hubs & trek camps.
 */
export function buildRoutePointCatalog(parks: Destination[]): RouteCatalogPoint[] {
  const items: RouteCatalogPoint[] = []
  const seenKeys = new Set<string>()
  const parkIdSet = new Set(parks.map((p) => p.id.toLowerCase()))

  // 1. Curated Hubs & Airports first (most common Starting Hubs)
  for (const [key, tuple] of Object.entries(ROUTE_POINTS)) {
    const meta = ROUTE_POINT_META[key]
    if (!meta || meta.kind !== 'hub') continue
    seenKeys.add(key)
    items.push({
      key,
      name: formatRoutePointName(key, tuple[2]),
      country: meta.country,
      region: meta.region || 'Transit Hub',
      lat: tuple[0],
      lng: tuple[1],
      kind: 'hub',
    })
  }

  // 2. All geocoded Destinations / Reserves from PostgreSQL
  for (const p of parks) {
    if (typeof p.lat !== 'number' || typeof p.lng !== 'number') continue
    const k = p.id.toLowerCase()
    if (seenKeys.has(k)) continue
    seenKeys.add(k)
    items.push({
      key: p.id,
      name: p.name,
      country: p.country,
      region: p.region || 'Safari Reserve',
      lat: p.lat,
      lng: p.lng,
      kind: 'reserve',
    })
  }

  // 3. Remaining curated sub-regions, beaches, & mountain trek camps not already covered by parks
  for (const [key, tuple] of Object.entries(ROUTE_POINTS)) {
    if (seenKeys.has(key)) continue
    const mappedPark = LEGACY_KEY_TO_PARK_ID[key]
    if (mappedPark && parkIdSet.has(mappedPark)) continue
    const meta = ROUTE_POINT_META[key]
    seenKeys.add(key)
    items.push({
      key,
      name: formatRoutePointName(key, tuple[2]),
      country: meta?.country || 'tanzania',
      region: meta?.region || 'Safari Area',
      lat: tuple[0],
      lng: tuple[1],
      kind: meta?.kind || 'reserve',
    })
  }

  return items
}

interface RawPointMatch {
  key: string
  name: string
  lat: number
  lng: number
}

export function resolvePointRaw(rawKey: string, parks: Destination[]): RawPointMatch | null {
  const trimmed = rawKey.trim()
  if (!trimmed) return null
  const lower = trimmed.toLowerCase()

  // 1. Exact park match by id (always honours live PostgreSQL coordinates first!)
  const exactParkById = parks.find(
    (p) =>
      typeof p.lat === 'number' &&
      typeof p.lng === 'number' &&
      p.id.toLowerCase() === lower,
  )
  // Exception: 'arusha' in ROUTE_POINTS is Arusha town hub (-3.39, 36.68) whereas Arusha NP is 'park'
  if (
    exactParkById &&
    lower !== 'arusha' &&
    typeof exactParkById.lat === 'number' &&
    typeof exactParkById.lng === 'number'
  ) {
    return {
      key: exactParkById.id,
      name: exactParkById.name,
      lat: exactParkById.lat,
      lng: exactParkById.lng,
    }
  }

  // 2. Exact ROUTE_POINTS key match (using live park coordinates if linked and non-hub)
  const direct = ROUTE_POINTS[lower]
  if (direct) {
    const [lat, lng, label] = direct
    return { key: lower, name: formatRoutePointName(lower, label), lat, lng }
  }

  // 3. Exact park match by display name
  const exactParkByName = parks.find(
    (p) =>
      typeof p.lat === 'number' &&
      typeof p.lng === 'number' &&
      p.name.toLowerCase() === lower,
  )
  if (
    exactParkByName &&
    typeof exactParkByName.lat === 'number' &&
    typeof exactParkByName.lng === 'number'
  ) {
    return {
      key: exactParkByName.id,
      name: exactParkByName.name,
      lat: exactParkByName.lat,
      lng: exactParkByName.lng,
    }
  }

  // 4. Exact ROUTE_POINTS display label match
  for (const [key, tuple] of Object.entries(ROUTE_POINTS)) {
    const display = formatRoutePointName(key, tuple[2])
    if (display.toLowerCase() === lower) {
      return { key, name: display, lat: tuple[0], lng: tuple[1] }
    }
  }

  // 5. Fuzzy park match by name (longest overlapping name wins)
  const matchingParks = parks
    .filter(
      (p) =>
        typeof p.lat === 'number' &&
        typeof p.lng === 'number' &&
        (p.name.toLowerCase().includes(lower) || lower.includes(p.name.toLowerCase())),
    )
    .sort((a, b) => b.name.length - a.name.length)
  const fuzzyPark = matchingParks[0]
  if (fuzzyPark && typeof fuzzyPark.lat === 'number' && typeof fuzzyPark.lng === 'number') {
    return { key: fuzzyPark.id, name: fuzzyPark.name, lat: fuzzyPark.lat, lng: fuzzyPark.lng }
  }

  // 6. Substring match against ROUTE_POINTS display labels (longest label wins)
  let bestDisplayMatch: RawPointMatch | null = null
  for (const [key, tuple] of Object.entries(ROUTE_POINTS)) {
    const display = formatRoutePointName(key, tuple[2])
    const displayLower = display.toLowerCase()
    if (lower.includes(displayLower) || displayLower.includes(lower)) {
      if (!bestDisplayMatch || display.length > bestDisplayMatch.name.length) {
        bestDisplayMatch = { key, name: display, lat: tuple[0], lng: tuple[1] }
      }
    }
  }
  return bestDisplayMatch
}

/**
 * Automatically selects the tightest local 3:2 relief map that cleanly fits every coordinate
 * with safe edge padding, or returns 'africa' for dynamic Full-Africa auto-zoom vector rendering.
 */
export function pickBestReliefArea(coords: { lat: number; lng: number }[]): string {
  if (coords.length === 0) return 'africa'

  let bestArea: string | null = null
  let bestSpan = Infinity

  const PAD_X = 56
  const PAD_Y = 56

  for (const [area, bound] of Object.entries(RELIEF_BOUNDS)) {
    // Reserve continental africa-relief for continent-spanning routes so new regions get tight dynamic relief
    if (area === 'africa-relief') continue
    let fitsAll = true
    for (const c of coords) {
      const { x, y } = projectReliefBound(bound, c.lat, c.lng)
      if (x < PAD_X || x > 900 - PAD_X || y < PAD_Y || y > 600 - PAD_Y) {
        fitsAll = false
        break
      }
    }
    if (!fitsAll) continue

    const span = bound.east - bound.west
    // Avoid overly zoomed-in tiny frames when only 1 point is selected unless it's a trek/island
    const effectiveSpan = coords.length === 1 && span < 1.2 ? span + 20 : span
    if (effectiveSpan < bestSpan) {
      bestSpan = effectiveSpan
      bestArea = area
    }
  }

  if (bestArea) return bestArea
  if (computeDynamicReliefBound(coords)) return 'dynamic'
  return 'africa-relief'
}

function buildResolvedFromRaw(
  requestedArea: string | undefined,
  rawPoints: RawPointMatch[],
  rawOrigin: RawPointMatch | null,
): ResolvedRouteMap | null {
  if (rawPoints.length === 0) return null

  const allCoords = rawOrigin ? [rawOrigin, ...rawPoints] : rawPoints
  let chosenArea = requestedArea?.trim().toLowerCase() || 'auto'

  if (chosenArea === 'auto') {
    chosenArea = pickBestReliefArea(allCoords)
  } else if (chosenArea !== 'africa' && chosenArea !== 'dynamic' && !RELIEF_BOUNDS[chosenArea]) {
    chosenArea = pickBestReliefArea(allCoords)
  } else if (chosenArea !== 'africa' && chosenArea !== 'dynamic' && RELIEF_BOUNDS[chosenArea]) {
    // Safety net: if a manually chosen relief box drops any stop completely off-canvas, fall back automatically
    const offCanvas = allCoords.some((c) => {
      const { x, y } = projectReliefPoint(chosenArea, c.lat, c.lng)
      return x < -20 || x > 920 || y < -20 || y > 620
    })
    if (offCanvas) {
      chosenArea = pickBestReliefArea(allCoords)
    }
  }

  if (chosenArea === 'dynamic') {
    const dynBound = computeDynamicReliefBound(allCoords)
    if (dynBound) {
      const projectDynPin = (raw: RawPointMatch): RoutePin => {
        const { x, y } = projectReliefBound(dynBound, raw.lat, raw.lng)
        return { ...raw, x, y }
      }
      return {
        mode: 'relief',
        area: 'dynamic',
        areaLabel: dynBound.label,
        imageSrc: buildDynamicReliefUrl(dynBound),
        origin: rawOrigin ? projectDynPin(rawOrigin) : null,
        points: rawPoints.map(projectDynPin),
      }
    }
    chosenArea = 'africa-relief'
  }

  if (chosenArea === 'africa') {
    return {
      mode: 'vector',
      area: 'africa',
      areaLabel: 'Vector Outline Map',
      imageSrc: null,
      origin: rawOrigin ? { ...rawOrigin, x: 0, y: 0 } : null,
      points: rawPoints.map((p) => ({ ...p, x: 0, y: 0 })),
    }
  }

  const projectPin = (raw: RawPointMatch): RoutePin => {
    const { x, y } = projectReliefPoint(chosenArea, raw.lat, raw.lng)
    return { ...raw, x, y }
  }

  return {
    mode: 'relief',
    area: chosenArea,
    areaLabel: RELIEF_BOUNDS[chosenArea]?.label || chosenArea,
    imageSrc: `/assets/maps/${chosenArea}.webp`,
    origin: rawOrigin ? projectPin(rawOrigin) : null,
    points: rawPoints.map(projectPin),
  }
}

export function resolveRouteFromConfig(
  config: { area?: string; points: string[]; start?: string },
  parks: Destination[],
): ResolvedRouteMap | null {
  const rawPoints = config.points
    .map((key) => resolvePointRaw(key, parks))
    .filter((p): p is RawPointMatch => Boolean(p))
  if (rawPoints.length === 0) return null
  const rawOrigin = config.start ? resolvePointRaw(config.start, parks) : null
  return buildResolvedFromRaw(config.area, rawPoints, rawOrigin)
}

export function resolveTripRouteMap(trip: Trip, parks: Destination[]): ResolvedRouteMap | null {
  // Priority 1: Admin custom routeMap saved in PostgreSQL
  if (trip.routeMap && Array.isArray(trip.routeMap.points) && trip.routeMap.points.length > 0) {
    const resolved = resolveRouteFromConfig(trip.routeMap, parks)
    if (resolved) return resolved
  }

  // Priority 2: Built-in verified route map for seeded safaris
  const builtIn = SAFARI_ROUTES[trip.id.toUpperCase()]
  if (builtIn) {
    const [area, sequence, start] = builtIn
    const keys = sequence.trim().split(/\s+/).filter(Boolean)
    const resolved = resolveRouteFromConfig({ area, points: keys, start }, parks)
    if (resolved) return resolved
  }

  // Priority 3: Automatic fit from trip.stops for newly created safaris
  const stops = Array.isArray(trip.stops) ? trip.stops : []
  return resolveRouteFromConfig({ area: 'auto', points: stops }, parks)
}

export function getRouteTransferNote(
  trip: Trip,
  index: number,
  fromKey?: string,
  toKey?: string,
): string {
  const trek = trip.dayMeta?.[index]?.trek?.trim()
  if (trek) return `Trek · ${trek}`
  if (!fromKey || !toKey || fromKey === toKey) return ''
  const id = trip.id.toUpperCase()
  if (id === 'T03' && index === 4) return 'Via Lake Manyara'
  if (id === 'T03' && index === 0) return 'Drive · about 6-7 hr'
  if (id === 'T08' && index === 0) return 'Pickup in Moshi or Arusha'
  if (id === 'T17' && index === 0) return 'Flight · about 1 hr'

  const dayEntry = trip.route?.[index]
  if (dayEntry) {
    const [heading, body] = dayEntry
    const combined = `${heading} ${(body || []).join(' ')}`
    if (/\b(fly|flight|airstrip)\b/i.test(combined)) return ''
  }

  const drive = DRIVE_TIMES[`${fromKey} ${toKey}`] || DRIVE_TIMES[`${toKey} ${fromKey}`]
  return drive ? `Drive · about ${drive}` : ''
}
