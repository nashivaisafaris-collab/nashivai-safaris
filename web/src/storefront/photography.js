// Public renditions only. Studio and the catalogue retain their original photo IDs.
const safariPhotos = {
  20: ['palm-trees-on-beach-4860974', 'Palm trees bending over a sandy beach'],
  21: ['a-wooden-dock-on-the-beach-5858941', 'A wooden jetty and palms along the shore'],
  22: ['people-climbing-on-mountain-peak-15994039', 'Climbers crossing the snow below a rocky summit'],
  23: ['serene-beachscape-in-zanzibar-s-mjini-magharibi-36468248', 'Waves rolling onto a Zanzibar beach'],
  25: ['couple-enjoying-scenic-sunset-view-together-36838550', 'A couple watching the sunset beside a safari vehicle'],
  31: ['majestic-view-of-mount-meru-in-tanzania-30847954', 'Mount Meru rising above the trees'],
  35: ['vast-wildebeest-migration-across-african-savannah-29003466', 'Wildebeest across the savannah'],
  42: ['adventurous-hiker-at-majestic-waterfall-scene-30980291', 'A walker beside a waterfall in the forest'],
  44: ['lion-with-lioness-in-savannah-26990546', 'Two lions resting in dry grass'],
  47: ['scenic-coastal-view-of-stone-town-zanzibar-37087436', 'Waterfront buildings in Stone Town'],
  49: ['white-rhinos-in-south-african-bushveld-safari-30239044', 'A rhinoceros among dry grasses'],
  51: ['aya-beach-resort-kizimkazi-zanzibar-tanzania-14667378', 'Thatched roofs and palm trees on the Zanzibar coast'],
  52: ['banana-trees-under-clear-sky-2063892', 'A mountain rising over banana trees'],
  58: ['panoramic-view-of-ngorongoro-crater-landscape-30630770', 'View across the Ngorongoro Crater'],
  59: ['photo-of-white-sand-near-the-sea-5859092', 'White sand and turquoise water on Zanzibar'],
  61: ['drone-photography-of-holiday-resort-on-tropical-island-11061325', 'A long jetty extending into clear island water'],
  64: ['white-rhinos-at-a-waterhole-in-south-africa-35932064', 'Rhinoceroses drinking at the water’s edge'],
  65: ['traditional-dhow-at-sunset-in-zanzibar-30311543', 'A dhow at sunset off Zanzibar'],
  66: ['a-casual-dining-restaurant-by-the-beach-10294337', 'Open-air dining overlooking the ocean'],
  67: ['historic-stone-town-architecture-in-zanzibar-37087427', 'Historic stone walls in Stone Town'],
  69: ['majestic-sunrise-over-mount-kilimanjaro-31047111', 'Sunlight on a mountain peak above the clouds'],
  75: ['a-view-of-kilimanjaro-15993990', 'Kilimanjaro viewed from a rocky trail'],
  86: ['elephants-on-dirt-road-19986853', 'A young elephant crossing a dirt track'],
  91: ['cloud-covered-kilimanjaro-view-from-highlands-36718623', 'Clouds over the slopes of Kilimanjaro'],
  92: ['stunning-ice-cap-on-mount-kilimanjaro-summit-37808650', 'Glacial ice above the slopes of Kilimanjaro'],
  99: ['a-leopard-sleeping-on-a-tree-13341774', 'A leopard sleeping across a tree branch'],
  101: ['a-wounded-cub-lying-on-tree-trunk-while-looking-afar-13993934', 'A young lion resting beneath a tree'],
  112: ['opened-hippopotamus-jaw-15994052', 'Hippos surfacing in the water'],
  114: ['scenic-glamping-site-with-tents-in-open-landscape-35843997', 'Canvas tents and a wooden deck overlooking open grassland'],
  115: ['flying-hot-air-balloon-and-off-road-vehicles-with-tourists-on-safari-in-tanzania-20179685', 'A balloon and safari vehicles in the morning light'],
  134: ['rocky-mount-kilimanjaro-15994011', 'A rocky ridgeline on Kilimanjaro'],
  135: ['clouds-around-volcano-5109704', 'A volcanic summit breaking through the clouds'],
  136: ['majestic-view-of-mount-kilimanjaro-under-clear-sky-31121292', 'Snow on Kilimanjaro under clear skies'],
  137: ['hikers-ascend-path-with-kilimanjaro-in-view-35568137', 'Hikers climbing a rocky ridge beneath blue skies'],
  138: ['adventurers-on-mount-kilimanjaro-36240283', 'Two trekkers on Kilimanjaro'],
  139: ['trekking-path-on-mount-kilimanjaro-in-tanzania-37808158', 'A trail across the open slopes of Kilimanjaro'],
  142: ['hiker-resting-on-mount-kilimanjaro-s-rocky-slope-31047110', 'A hiker resting on a rocky slope of Kilimanjaro'],
  144: ['aerial-view-of-zanzibar-s-pristine-beaches-30125143', 'Zanzibar beach and palm trees seen from above'],
  149: ['herd-of-wildebeest-on-road-4017572', 'Wildebeest crossing a track on the plains'],
  160: ['tranquil-zanzibar-sunset-with-boats-on-ocean-horizon-30312826', 'Boats off Zanzibar in the evening light'],
  222: ['a-herd-of-elephants-walking-near-river-7235405', 'A herd of elephants with calves at the river'],
  240: ['view-of-a-waterfall-in-a-tropical-forest-17443313', 'A waterfall in a tropical forest'],
  241: ['herd-of-zebras-grazing-near-a-lake-12573131', 'Zebras grazing beside a lake with flamingos'],
  302: ['elephant-family-on-savannah-26924191', 'Elephants beneath Mount Kilimanjaro in Amboseli'],
  306: ['close-up-of-a-lion-in-nairobi-national-park-36141100', 'A lioness at Nairobi National Park'],
  309: ['two-young-lions-on-fallen-tree-in-samburu-31020848', 'Two young lions on a fallen tree in Samburu'],
  325: ['giraffe-in-northern-uganda-s-scenic-landscape-35890012', 'A giraffe among trees in northern Uganda'],
  329: ['egret-standing-on-rock-at-lake-victoria-at-dusk-34162834', 'An egret on Lake Victoria at dusk'],
}

const photoVariants = {
  29: ['29', 'experiences/daytrips', 960, 1280],
  34: ['experiences/river', 'large/34', 980, 2048],
  41: ['41', 'experiences/crafts', 960, 1280],
  276: ['312', 'large/312', 1200, 2048],
}
function registerSizes(ids, small, large, useOriginal = false) {
  for (const id of ids) {
    const thumbnail = useOriginal ? id : 'large/' + id + '-card'
    photoVariants[id] = [thumbnail, 'large/' + id, small, large]
  }
}

registerSizes([
  20, 21, 22, 23, 25, 31, 32, 44, 47, 49, 51, 52, 58, 59, 64, 66, 67, 69, 75, 86, 87, 88,
  91, 92, 99, 101, 112, 134, 135, 136, 139, 149, 160, 195, 222, 230, 232, 241, 242, 247, 309, 329,
], 850, 1850)
registerSizes([123, 236], 1120, 1850)
registerSizes([35, 42, 61, 65, 114, 115, 137, 138, 142, 144, 240, 302, 306, 325], 850, 2048)
registerSizes([39], 850, 1280)
registerSizes([28, 151], 850, 1200)
registerSizes([
  301, 307, 308, 310, 311, 312, 314, 315, 316, 317, 318, 320, 321, 322, 324, 326, 327, 328,
  330, 332, 334, 335, 336, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347, 348, 349, 350,
], 1200, 2048, true)
registerSizes([304, 305], 960, 2048, true)
registerSizes([313], 850, 1600)

function photoFiles(id) {
  return photoVariants[id] || [id]
}

function photoCaption(id) {
  if (id === 87) return photos[244]
  if (id === 88) return 'Zebra on open grassland below distant hills'
  if (id === 195) return photos[223]
  return safariPhotos[id]?.[1] || photos[photoFiles(id)[0]] || photos[id]
}
