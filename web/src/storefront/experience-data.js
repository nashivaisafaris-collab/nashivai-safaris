const experiencePhotos = {
  experiences: ['giraffes-and-car-on-safari-in-africa-20523197', 'A giraffe beside a safari vehicle on a dirt track'],
  stays: ['people-sitting-on-chairs-in-savanna-17831035', 'Guests watching the sun set over the savannah'],
  photography: ['photographers-on-the-safari-trip-18249090', 'Photographers using long lenses from safari vehicles'],
  honeymoon: ['couple-on-a-beach-during-sunset-26201510', 'A couple walking along the shore at sunset'],
  villa: ['top-view-of-a-tropical-resort-on-zanzibar-tanzania-14667295', 'Palm trees and thatched roofs beside the sea in Zanzibar'],
  lodge: ['village-in-rainforest-17831032', 'Roofs nestled in a clearing among green hills'],
  mobile: ['beds-in-a-hotel-room-17831034', 'Twin beds inside a furnished safari tent'],
  camping: ['tents-on-a-grassy-field-8650162', 'Dome tents in a grassy clearing with the sun low over the hillside'],
  beads: ['hands-with-colorful-traditional-beads-bracelets-8628442', 'Hands wearing colourful beaded bracelets'],
  elephants: ['elephants-with-baby-on-savannah-15994112', 'An elephant calf walking between adults in the grass'],
  coast: ['boats-on-ocean-under-clear-sky-10294339', 'Wooden boats on the turquoise waters off Zanzibar'],
  drive: ['african-safari-with-off-road-vehicles-in-serengeti-35327176', 'Safari vehicles following a track through the Serengeti'],
  river: ['wildebeest-migration-crossing-river-in-serengeti-30629757', 'Wildebeest crossing a river in the Serengeti'],
}
for (const [key, [, caption]] of Object.entries(experiencePhotos)) {
  photos['experiences/' + key] = caption
}
photos['experiences/crafts'] = 'Clay serving pots lined up on a table outdoors'
photos['experiences/daytrips'] = 'Hikers with backpacks following a forest path'

// Keep the catalogue in control when a different cover is chosen in Studio.
const experienceGuides = {
  migration: {
    original: 118, cover: 248, inset: 'experiences/river',
    title: 'Following the herds', related: 'mobile',
    tips: [
      ['Where should we base ourselves?', 'Start with your travel month. Ask your guide to mark the likely grazing areas, your camp and the nearest airstrip on the same map. That makes the trade-off between transfer time and time with the herds much clearer.'],
      ['What if the herds stay put?', 'Leave a second morning free in the same area. A quiet riverbank is a good reason to look for smaller groups on the plains, then return if your guide sees movement.'],
    ],
  },
  photography: {
    original: 107, cover: 'experiences/photography', inset: 238,
    title: 'A day behind the lens', related: 'migration',
    tips: [
      ['How do we plan for the light?', 'Pick one subject for the morning, such as a pride in the grass or birds at the water’s edge. Ask how early you can reach that spot from camp and which direction the light will come from.'],
      ['How much space will I need?', 'Share the length of your largest lens and how many people will be shooting. Ask about window positions and a beanbag for support. Check where you can recharge batteries before the next drive.'],
    ],
  },
  culture: {
    original: 89, cover: 89, inset: 236,
    title: 'Time with your hosts', related: 'crafts',
    tips: [
      ['What would you like to learn?', 'For a coffee visit, ask which steps you can join, from sorting beans to roasting and grinding. If food is your interest, ask whether you can shop for ingredients or help in the kitchen.'],
      ['How can I support the visit?', 'Ask who organises the visit and how the fee is shared. Check with your host before bringing gifts or sharing a portrait online, even if you had permission to take it.'],
    ],
  },
  crafts: {
    original: 170, cover: 'experiences/crafts', inset: 'experiences/beads',
    title: 'At the workshop table', related: 'culture',
    tips: [
      ['Can I make something to take home?', 'Ask the maker which pieces a beginner can finish in one sitting. For a painting, leave enough time for it to dry and ask how to wrap it for the drive back.'],
      ['What happens in a cooking session?', 'Tell your host which dish you’re curious about and whether you’d like to cook alongside them. Check what the meal includes and share any dietary needs before the visit.'],
    ],
  },
  honeymoon: {
    original: 171, cover: 'experiences/honeymoon', inset: 20,
    title: 'A little room for two', related: 'villa',
    tips: [
      ['How should we split the nights?', 'Work backwards from your flight home. Set aside the beach days you want to keep completely free, then compare the number of early starts and changes of camp on each safari route.'],
      ['When should we plan a special meal?', 'Choose an evening when you’re already settled in. Give the team a preferred date, a second option and a discreet way to contact you if dinner is a surprise.'],
    ],
  },
  family: {
    original: 216, cover: 216, inset: 'experiences/elephants',
    title: 'A pace that suits everyone', related: 'lodge',
    tips: [
      ['How long should we spend on a drive?', 'Use the length of a car ride your family already enjoys as a starting point. Ask for a route with a picnic stop or a return to camp for lunch and a rest.'],
      ['What should we check about the rooms?', 'Share everyone’s age at the time of travel. Ask for a floor plan to see whether rooms connect inside or open onto separate paths, and confirm where each child will sleep.'],
    ],
  },
  trekking: {
    original: 147, cover: 'travel/preparation', inset: 142,
    title: 'Choosing a mountain route', related: 'daytrips',
    tips: [
      ['How do the walking days compare?', 'Lay the routes side by side and mark each overnight stop. Ask the mountain team to show the longest walking day, the change in sleeping altitude and the time available to adjust.'],
      ['What can I hire locally?', 'Send your kit list and sizes before leaving home. Ask which items the crew supplies, where to try on rental layers and when to return them after the descent.'],
    ],
  },
  beach: {
    original: 62, cover: 'experiences/coast', inset: 66,
    title: 'From camp to the coast', related: 'villa',
    tips: [
      ['Town first or straight to the beach?', 'For markets and a walk through the old streets, consider a night in Stone Town before heading out to the coast. If you want to unpack once, compare the drive from each beach to town.'],
      ['How do we plan around the tide?', 'Ask your hotel what the shoreline looks like at low tide on your dates. Use the swimming windows to decide when to leave the afternoon free and when to head out exploring.'],
    ],
  },
  daytrips: {
    original: 29, cover: 'experiences/daytrips', inset: 42,
    title: 'Making the most of a free day', related: 'culture',
    tips: [
      ['What fits between flights?', 'Start with the time you need to be back at your hotel or airport. Ask for the driving time in each direction and choose one nearby activity if the afternoon is short.'],
      ['What should I bring for a walk?', 'Ask whether the trail has muddy slopes, steps or a stream crossing. Bring shoes with grip and a dry bag for your phone if you plan to get close to the waterfall.'],
    ],
  },
  camping: {
    original: 267, cover: 'experiences/camping', inset: 202,
    title: 'Your first night in camp', related: 'mobile',
    tips: [
      ['What should I keep in reach?', 'Pack a small pouch with a headlamp, toiletries and a warm layer. Keep it near the tent entrance so you can find it before the rest of camp wakes up.'],
      ['Which facilities are shared?', 'Ask where the washrooms are in relation to your tent and what the crew provides for washing. Check how to charge devices and where to meet for breakfast before an early departure.'],
    ],
  },
  mobile: {
    original: 278, cover: 'experiences/mobile', inset: 114,
    title: 'Choosing a seasonal camp', related: 'migration',
    tips: [
      ['Will we move camp every day?', 'Ask for the camp location on each of your dates. A camp can change location between seasons while you spend several nights in the same tent. Check which days actually involve packing up.'],
      ['What is inside the tent?', 'Request a photo of the tent category in your quote. Ask about beds, the bathroom layout, shower arrangements and whether charging points are in the tent or in a shared space.'],
    ],
  },
  lodge: {
    original: 274, cover: 'experiences/lodge', inset: 'experiences/drive',
    title: 'Between game drives', related: 'family',
    tips: [
      ['Can we come back for lunch?', 'Compare the drive from the lodge to the area you want to explore. A nearby base can make a midday break practical. For a longer circuit, ask about a packed lunch.'],
      ['How do we choose a room?', 'Ask how far the room is from the dining area, whether the path has steps and which way the terrace faces. If you prefer a quiet evening, check how close the room is to shared spaces.'],
    ],
  },
  villa: {
    original: 284, cover: 'experiences/villa', inset: 65,
    title: 'Finding your stretch of coast', related: 'beach',
    tips: [
      ['Villa or hotel?', 'For a family gathering, compare the shared living space and bedroom layout of a villa with connecting hotel rooms. Check whether meals are included and how far you’ll be from other places to eat.'],
      ['What does beachfront mean here?', 'Ask for a recent view from the property at low tide. Check the path from your room to the sand and whether swimming or taking a boat out depends on the time of day.'],
    ],
  },
}

for (const [key, guide] of Object.entries(experienceGuides)) {
  photos['experiences/' + key + '-small'] = photos[guide.cover]
}
