const guidePhotos = {
  guide: ['sunset-in-african-savannah-landscape-30878973', 'Warm evening light on an acacia-lined track'],
  seasons: ['aerial-view-of-wildebeest-migration-in-maasai-mara-33734692', 'Wildebeest crossing golden grasslands from above'],
  flights: ['small-plane-in-african-savannah-landscape-29823764', 'Small aircraft on a bush airstrip in the savannah'],
  entry: ['airplane-window-view-with-passport-and-tickets-37751474', 'Passport and boarding pass by an aircraft window'],
  packing: ['safari-outfit-suggestion-5405648', 'Binoculars, a sun hat and light layers for a game drive'],
  equipment: ['close-up-of-hiking-shoes-7225259', 'Hiking boots, binoculars and outdoor equipment laid out on a table'],
  gear: ['a-backpack-of-a-hiker-on-top-of-a-mountain-16402579', 'A hiking pack and trekking pole overlooking the mountains'],
  photographer: ['wildlife-photographer-in-camouflage-outdoors-32460963', 'A wildlife photographer using a long lens'],
  preparation: ['people-in-a-travel-on-the-mount-kilimanjaro-15994023', 'Trekkers following a rocky trail on Kilimanjaro'],
  essentials: ['map-beside-telescope-and-black-dslr-camera-9329790', 'Binoculars, cameras and a folded travel map'],
  journal: ['safari-adventure-in-african-landscape-34845589', 'A safari vehicle on a winding track in open grassland'],
  faq: ['silhouette-of-giraffes-at-sunset-in-african-savanna-31399694', 'Three giraffes silhouetted against a sunset sky'],
}
for (const [key, [, caption]] of Object.entries(guidePhotos)) {
  photos['travel/' + key] = caption
  photos['travel/' + key + '-small'] = caption
}

const guideIntros = {
  guide: ['Plan your visit', 'Choose a season, work out where to fly and pack for the days ahead. Start with the part of your trip you’re planning today.'],
  journal: ['Travel journal', 'Read field notes from the Serengeti, accounts of climbing Kilimanjaro and stories from the coast of Zanzibar.'],
  faq: ['Frequently asked questions', 'Find answers about booking a safari, life in camp, mountain routes and travelling on to the islands.'],
}

// Titles stay first so the site directory and search can index the guides.
const guides = {
  seasons: ['When to go', 'The best month depends on what you hope to see. Compare the seasons in Tanzania and follow the herds through the year.', [
    ['Explore by month', 'Choose a month to see where you might spend your time and which routes to consider.'],
    ['January to March', 'For a chance to see newborn wildebeest, look at the short-grass plains around Ndutu and the southern Serengeti. Ask how far your camp is from the areas the herds are using. A nearby camp leaves more time for early drives.'],
    ['April to June', 'As the rains change the grazing, the herds spread through central and western Serengeti. Before choosing a camp, check its opening dates and ask which roads your guide expects to use if it rains.'],
    ['July to September', 'Look at northern Serengeti if the Mara River is your priority. Spend several nights within reach of the river so your guide can follow fresh reports. Even with time to wait, a crossing is never guaranteed.'],
    ['October to December', 'The herds begin to move south again as fresh grass appears. If your dates are fixed, ask for a route that also gives you time with resident wildlife around the central valleys.'],
  ]],
  flights: ['Getting here', 'Match your arrival airport to your first night. Check the airport codes on every ticket before arranging a transfer.', [
    ['Kilimanjaro International · JRO', 'A practical arrival for Arusha, Moshi and the northern parks. Send your flight number, local arrival date and first hotel to the team. If you land late, agree on the pickup point and check-in arrangements before departure.'],
    ['Arusha Airport · ARK', 'Arusha Airport and Kilimanjaro International are separate airports. If you land at JRO and fly out of ARK, plan for a road transfer, collecting your bags and checking in again. Ask whether an overnight stay makes more sense.'],
    ['Dar es Salaam · DAR', 'Consider Dar es Salaam for the mainland coast or a connection to southern Tanzania. Check the terminal on each ticket and confirm whether you will need to collect and recheck luggage.'],
    ['Zanzibar · ZNZ', 'For a beach stay after safari, work backwards from your hotel. Confirm the name of the departure airstrip with your camp and share the island arrival time with your driver.'],
    ['Your pickup and luggage', 'Keep the driver’s meeting instructions and a contact number available offline. For a light aircraft, check the bag shape, dimensions and weight limit directly with the airline. Ask whether camera equipment counts towards that limit.'],
  ]],
  entry: ['Entry & visas', 'Use the passport you will travel with to check entry rules. Review every country on the route, including transit stops and any return crossing.', [
    ['Check your passport', 'Start with Tanzania Immigration Services. Select the guidance that applies to your nationality and reason for travel. Check passport validity, blank pages and whether you need approval before you leave.'],
    ['Prepare your application', 'If you need an eVisa, use the official portal. Have the dates, first accommodation and arrival point from your itinerary to hand. Match your details to your passport and save the application reference.'],
    ['If you visit Zanzibar', 'Check the official Zanzibar inbound insurance portal before travelling to the islands. Review the current rules for your dates and keep any required proof with your travel documents.'],
    ['Before you leave', 'Recheck the rules if you change flights or add a border crossing. Keep a secure offline copy of your itinerary and approvals. Please keep passport scans and document numbers out of the general enquiry form.'],
  ]],
  packing: ['Safari packing list', 'Pack for cool mornings, dusty drives and warm afternoons. Tick off each item as it goes into your bag. Your progress stays in this browser tab.', [
    ['Clothing for game drives', 'Choose layers you can take off as the day warms up. Ask about laundry at camp before deciding how many changes to bring.', [
      'Light shirts and trousers in neutral colours', 'Warm layer for early starts', 'Light rain shell', 'Comfortable closed shoes', 'Sun hat and sunglasses',
    ]],
    ['In your day bag', 'Keep the things you use at a sighting within reach, even when the rest of your luggage is packed away.', [
      'Binoculars and lens cloth', 'Refillable water bottle', 'Sunscreen and lip balm', 'Small pouch for dust-sensitive items',
    ]],
    ['Photography and charging', 'Ask what charging points are available in the vehicle and at camp. Check your airline’s rules for carrying spare batteries.', [
      'Camera and preferred lens', 'Spare memory cards', 'Batteries, chargers and cables', 'Plug adaptor if needed',
    ]],
    ['At camp', 'Check what your accommodation provides before packing a towel, bedding or sleeping bag.', [
      'Headlamp or small torch', 'Toiletries and personal essentials', 'Evening clothes and a pair of sandals',
    ]],
    ['Before closing your bag', 'Weigh your bags against the smallest allowance on your route. Check whether each airline includes hand luggage in the total.', [
      'Passport and required travel documents', 'Travel cover and emergency contacts', 'Offline itinerary and pickup details',
    ]],
  ]],
  equipment: ['Equipment & rentals', 'Decide what to bring from home and what to request in Arusha. The team can check rental sizes, availability and costs for your dates.', [
    ['What to bring yourself', 'Prioritise items where fit matters, especially walking boots, socks and a day pack. Try them together on a long walk before you go. If you wear glasses, check that the binoculars work comfortably with them.'],
    ['Mountain rentals', 'Ask about sleeping bags, insulated jackets, gaiters and trekking poles. Send your route, trek dates, height and usual sizes. Request an itemised quote covering the hire period, deposit and return arrangements.'],
    ['Safari and camping kit', 'Ask how many pairs of binoculars are in the vehicle and whether they are shared. For a camping route, confirm the tent, mattress and sleeping bag separately so you know exactly what to pack.'],
    ['Collection and return', 'Allow time in Arusha to try on layers together. Check zips, buckles and pole locks with the supplier. Agree where to return each item if your trip ends at a different hotel or continues to Zanzibar.'],
    ['Continuing to the coast', 'Arrange to return bulky mountain kit before an island flight. Keep a small bag of light clothing, sun protection and a waterproof pouch ready for the coast.'],
  ]],
  gear: ['Mountain gear', 'Build your kit around the route, the nights at altitude and what your mountain team supplies. Ask for their final checklist before buying anything.', [
    ['Boots and layers', 'Wear your boots with the socks you plan to use on the mountain. Combine a base layer, warm mid-layer and an outer shell. Try the full set together so you can still move freely with your pack on.'],
    ['Rain and wind', 'Ask which waterproof jacket, trousers and pack protection suit your route. Pack spare clothing in dry bags so that changing layers at camp is straightforward after a wet day.'],
    ['Day pack and duffel', 'Ask which bag travels with you and which one goes ahead to camp. Keep water, an extra layer, rainwear, a headlamp and the things you need during the walk in your day pack.'],
    ['Sleeping arrangements', 'Confirm whether you will sleep in tents or huts. Ask the guide about the sleeping bag rating, mat and liner for the coldest night. Try rented equipment before you leave town.'],
  ]],
  preparation: ['Before your climb', 'Compare walking days, overnight stops and how quickly each route gains height. Use those details to plan your preparation with the mountain team.', [
    ['Compare the daily stages', 'Put two routes side by side. Look at the walking time and sleeping elevation for each day, where you will rest and how long the descent takes. Ask how the itinerary allows time to acclimatise.'],
    ['Meet your mountain team', 'Ask who leads each stage, how the group stays in contact and what happens if a walker needs to turn back. Ask about porter equipment, shelter, pay and load limits too.'],
    ['Discuss altitude', 'Take the proposed itinerary to a travel health clinician before committing to a climb. Discuss your health history, sleeping elevations and plans for getting help. Ask your guide to explain the descent procedure.'],
    ['Arrange a kit check', 'Leave time before your departure from town to meet the team, repack and exchange any rented items that do not fit. Confirm the pickup time and where to leave luggage you will not need.'],
  ]],
  essentials: ['Travel essentials', 'A few details are easier to settle while you still have a reliable connection. Work through these before you leave town for camp.', [
    ['Your offline itinerary', 'Save flight references, lodge names and the pickup instructions for each transfer. Share a copy of the route with someone at home and keep a second way to reach the local team.'],
    ['Power and connectivity', 'Ask whether charging is available in your room, in a common area or in the vehicle. Download maps and reading material before a long drive. Check when you can expect a mobile signal.'],
    ['Payments in camp', 'Read through the quote night by night. Check meals, drinks, park fees, laundry, transfers and optional activities. Ask which payment methods each camp accepts and which costs are settled locally.'],
    ['Travel cover', 'Share your route and planned activities with your insurer. For a trek, give the highest elevation you expect to reach. Keep the policy reference and assistance number accessible without a connection.'],
  ]],
}
