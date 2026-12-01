/* boards: data only. One file per city; registered in index.js.

   STRUCTURE: this board follows the ORIGINAL 40-tile Monopoly layout exactly
   (see boards/REFERENCE.md — the master spec every city board must copy):
   brown 2 + light 3 + pink 3 + orange 3 + red 3 + yellow 3 + green 3 +
   dark blue 2 = 22 properties, Chance at 7/22/36, CDA at 2/17/33, taxes at
   4/38, hubs at 5/15/25/35, bills at 12/28, corners at 0/10/20/30. Every tile
   maps 1:1 to its original, so `ref` is always a real counterpart.

   AXIS RULE: each colour group is ONE real Lagos axis, and every area in the
   group genuinely sits along that axis (no Gbagada-in-Ikeja, no
   Oshodi-in-Ikorodu). The groups ascend in the same order as the axes'
   real-world land values, and within a group the cheaper area comes first:
   Ikorodu < Mushin < Isolo < Surulere < Apapa < Ikeja < Lekki–Epe < Victoria
   Island, with Banana Island the Boardwalk crown.

   Amounts follow the STANDARD Monopoly table exactly (1 unit = ₦50,000, GO
   salary = 200 units = ₦10m). hc = house cost per group (50/50/100/100/150/
   150/200/200). Cards mirror the canonical decks one-for-one in EFFECT and
   count: 16 Chance, 16 CDA (the 2021+ Community Chest — the default deck)
   and 16 CDA classic (2008–2021, opt-in). The original card text lives ONLY
   in boards/CARDS-REFERENCE.md, the mapping reference; this file carries the
   localized cards alone. `ref` on every tile is the ORIGINAL Monopoly name
   and text — shown dimmed on the property card and side by side in the admin
   backend. `id`/label are the stable keys for audio and images. */

export const G = {
  brown:  '#8b5a3b',
  light:  '#7fb3d5',
  pink:   '#c86fa4',
  orange: '#d97b3f',
  red:    '#c0392b',
  yellow: '#d9b84a',
  green:  '#2e8b57',
  blue:   '#1f3a93',
};

export const GROUP_NAMES = {
  brown: 'Brown', light: 'Light Blue', pink: 'Pink', orange: 'Orange',
  red: 'Red', yellow: 'Yellow', green: 'Green', blue: 'Dark Blue',
};

export const LAGOS = {
  name: 'Lagos',
  sub: 'Every property is an area along a real Lagos axis, from the cheap Ikorodu outskirts to the Victoria Island crown: Ikoyi and Banana Island.',
  jailName: 'Kirikiri', // the real Lagos prison (Kirikiri, Badagry)
  /* one outer strip per colour group, naming the axis those areas sit along */
  axes: {
    brown:  'Ikorodu axis',
    light:  'Mushin axis',
    pink:   'Isolo axis',
    orange: 'Surulere axis',
    red:    'Apapa axis',
    yellow: 'Ikeja axis',
    green:  'Lekki–Epe axis',
    blue:   'Victoria Island axis',
  },
  board: [
    /* ---- bottom side: Start → Kirikiri (tiles 0–10) ---- */
    { n: 'Start', t: 'go', ref: { name: 'GO', text: 'Collect $200 as you pass.' } },
    { n: 'Igbogbo', t: 'p', g: 'brown', p: 60, hc: 50, r: [2, 10, 30, 50, 70, 90], ref: { name: 'Mediterranean Avenue', text: 'Brown group · $60 · rents 2–90.' } },
    { n: 'CDA', t: 'chest', ref: { name: 'Community Chest', text: 'Draw the top card.' } },
    { n: 'Agric', t: 'p', g: 'brown', p: 60, hc: 50, r: [4, 20, 60, 180, 320, 450], ref: { name: 'Baltic Avenue', text: 'Brown group · $60 · rents 4–450.' } },
    { n: 'Income tax', t: 'tax', p: 200, ref: { name: 'Income Tax', text: 'Pay $200 (or 10% of holdings in some editions).' } },
    { n: 'Murtala Muhammed Airport', t: 'rail', ref: { name: 'Reading Railroad', text: '$200 · rent 25/50/100/200 by hubs owned.' } },
    { n: 'Onipanu', t: 'p', g: 'light', p: 100, hc: 50, r: [6, 30, 90, 270, 400, 550], ref: { name: 'Oriental Avenue', text: 'Light Blue · $100 · rents 6–550.' } },
    { n: 'Chance', t: 'chance', ref: { name: 'Chance', text: 'Draw the top card.' } },
    { n: 'Mushin', t: 'p', g: 'light', p: 100, hc: 50, r: [6, 30, 90, 270, 400, 550], ref: { name: 'Vermont Avenue', text: 'Light Blue · $100 · rents 6–550.' } },
    { n: 'Oke-Afa', t: 'p', g: 'light', p: 120, hc: 50, r: [8, 40, 100, 300, 450, 600], ref: { name: 'Connecticut Avenue', text: 'Light Blue · $120 · rents 8–600.' } },
    { n: 'Kirikiri', t: 'jail', ref: { name: 'Jail / Just Visiting', text: 'Visit, or serve time.' } },
    /* ---- left side: Kirikiri → Lay-by (tiles 11–20) ---- */
    { n: 'Isolo', t: 'p', g: 'pink', p: 140, hc: 100, r: [10, 50, 150, 450, 625, 750], ref: { name: 'St. Charles Place', text: 'Pink · $140 · rents 10–750.' } },
    { n: 'Electric bill (IKEJA)', t: 'util', ref: { name: 'Electric Company', text: '$150 · rent 4× dice, 10× with both.' } },
    { n: 'Mafoluku', t: 'p', g: 'pink', p: 140, hc: 100, r: [10, 50, 150, 450, 625, 750], ref: { name: 'States Avenue', text: 'Pink · $140 · rents 10–750.' } },
    { n: 'Okota', t: 'p', g: 'pink', p: 160, hc: 100, r: [12, 60, 180, 500, 700, 900], ref: { name: 'Virginia Avenue', text: 'Pink · $160 · rents 12–900.' } },
    { n: 'Oshodi Interchange', t: 'rail', ref: { name: 'Pennsylvania Railroad', text: '$200 · rent 25/50/100/200 by hubs owned.' } },
    { n: 'Ajeromi', t: 'p', g: 'orange', p: 180, hc: 100, r: [14, 70, 200, 550, 750, 950], ref: { name: 'St. James Place', text: 'Orange · $180 · rents 14–950.' } },
    { n: 'CDA', t: 'chest', ref: { name: 'Community Chest', text: 'Draw the top card.' } },
    { n: 'Palm Grove', t: 'p', g: 'orange', p: 180, hc: 100, r: [14, 70, 200, 550, 750, 950], ref: { name: 'Tennessee Avenue', text: 'Orange · $180 · rents 14–950.' } },
    { n: 'Surulere', t: 'p', g: 'orange', p: 200, hc: 100, r: [16, 80, 220, 600, 800, 1000], ref: { name: 'New York Avenue', text: 'Orange · $200 · rents 16–1000.' } },
    { n: 'Lay-by', t: 'park', ref: { name: 'Free Parking', text: 'Nothing happens (house rules vary).' } },
    /* ---- top side: Lay-by → Go to Kirikiri (tiles 21–30) ---- */
    { n: 'Festac Town', t: 'p', g: 'red', p: 220, hc: 150, r: [18, 90, 250, 700, 875, 1050], ref: { name: 'Kentucky Avenue', text: 'Red · $220 · rents 18–1050.' } },
    { n: 'Chance', t: 'chance', ref: { name: 'Chance', text: 'Draw the top card.' } },
    { n: 'Apapa', t: 'p', g: 'red', p: 220, hc: 150, r: [18, 90, 250, 700, 875, 1050], ref: { name: 'Indiana Avenue', text: 'Red · $220 · rents 18–1050.' } },
    { n: 'Amuwo-Odofin', t: 'p', g: 'red', p: 240, hc: 150, r: [20, 100, 300, 750, 925, 1100], ref: { name: 'Illinois Avenue', text: 'Red · $240 · rents 20–1100.' } },
    { n: 'Lagos Port Complex', t: 'rail', ref: { name: 'BO Railroad', text: '$200 · rent 25/50/100/200 by hubs owned.' } },
    { n: 'Ilupeju', t: 'p', g: 'yellow', p: 260, hc: 150, r: [22, 110, 330, 800, 975, 1150], ref: { name: 'Atlantic Avenue', text: 'Yellow · $260 · rents 22–1150.' } },
    { n: 'Anifowose', t: 'p', g: 'yellow', p: 260, hc: 150, r: [22, 110, 330, 800, 975, 1150], ref: { name: 'Ventnor Avenue', text: 'Yellow · $260 · rents 22–1150.' } },
    { n: 'Water bill (borehole)', t: 'util', ref: { name: 'Water Works', text: '$150 · rent 4× dice, 10× with both.' } },
    { n: 'Ikeja', t: 'p', g: 'yellow', p: 280, hc: 150, r: [24, 120, 360, 850, 1025, 1200], ref: { name: 'Marvin Gardens', text: 'Yellow · $280 · rents 24–1200.' } },
    { n: 'Go to Kirikiri', t: 'tojail', ref: { name: 'Go To Jail', text: 'Go directly to Jail. Do not pass GO, do not collect $200.' } },
    /* ---- right side: Go to Kirikiri → Start (tiles 31–39) ---- */
    { n: 'Sangotedo', t: 'p', g: 'green', p: 300, hc: 200, r: [26, 130, 390, 900, 1100, 1275], ref: { name: 'Pacific Avenue', text: 'Green · $300 · rents 26–1275.' } },
    { n: 'Ajah', t: 'p', g: 'green', p: 300, hc: 200, r: [28, 150, 450, 1000, 1200, 1400], ref: { name: 'North Carolina Avenue', text: 'Green · $300 · rents 28–1400.' } },
    { n: 'CDA', t: 'chest', ref: { name: 'Community Chest', text: 'Draw the top card.' } },
    { n: 'Lekki', t: 'p', g: 'green', p: 320, hc: 200, r: [30, 180, 500, 1100, 1300, 1500], ref: { name: 'Pennsylvania Avenue', text: 'Green · $320 · rents 30–1500.' } },
    { n: 'Tin Can Island Port', t: 'rail', ref: { name: 'Short Line', text: '$200 · rent 25/50/100/200 by hubs owned.' } },
    { n: 'Chance', t: 'chance', ref: { name: 'Chance', text: 'Draw the top card.' } },
    { n: 'Ikoyi', t: 'p', g: 'blue', p: 350, hc: 200, r: [35, 175, 500, 1100, 1300, 1500], ref: { name: 'Park Place', text: 'Dark Blue · $350 · rents 35–1500.' } },
    { n: 'Luxury tax (NIMASA)', t: 'tax', p: 100, ref: { name: 'Luxury Tax', text: 'Pay $100.' } },
    { n: 'Banana Island', t: 'p', g: 'blue', p: 400, hc: 200, r: [50, 200, 600, 1400, 1700, 2000], ref: { name: 'Boardwalk', text: 'Dark Blue · $400 · rents 50–2000.' } },
  ],
  /* 16 Chance — one card per slot of boards/CARDS-REFERENCE.md §1, in slot
     order. Effects and amounts match the canonical deck exactly; only the
     wording is Lagos. `id` is the stable key for audio and content overrides;
     ids are unique across all three decks. Named-advance cards point at the
     Lagos counterpart tiles (kept in sync with the board above). */
  chance: [
    { id: 'chance-banana', t: 'A big man’s party on Banana Island: go there.', a: { k: 'advanceTo', tile: 39 } },
    { id: 'chance-go', t: 'Okada express — straight to Start.', a: { k: 'advanceTo', tile: 0 } },
    { id: 'chance-amuwo', t: 'Business call at Amuwo-Odofin: advance there.', a: { k: 'advanceTo', tile: 24 } },
    { id: 'chance-isolo', t: 'Market run: advance to Isolo.', a: { k: 'advanceTo', tile: 11 } },
    { id: 'chance-hub-double', t: 'The danfo conductor dumps you at the nearest hub; double fare if it is owned.', a: { k: 'nearest', type: 'rail', dbl: true } },
    { id: 'chance-hub-double-2', t: 'Go to the nearest hub; double fare if it is owned.', a: { k: 'nearest', type: 'rail', dbl: true } },
    { id: 'chance-utility-tenx', t: 'Go to the nearest bill post; if it is owned, pay 10× the dice.', a: { k: 'nearest', type: 'util', tenX: true } },
    { id: 'chance-dividend', t: 'The bank pays you a dividend: collect ₦2.5m.', a: { k: 'gain', n: 50 } },
    { id: 'chance-leave-jail', t: 'A senator makes a call — out of Kirikiri, free. Keep this card until you need it.', a: { k: 'freeJail' } },
    { id: 'chance-back-3', t: 'Fuel gauge: go back 3.', a: { k: 'advance', n: -3 } },
    { id: 'chance-go-jail', t: 'TSA seals the expressway: straight to Kirikiri.', a: { k: 'jail' } },
    { id: 'chance-repairs', t: 'Generator fuel: pay ₦1.25m per house, ₦5m per hotel.', a: { k: 'payHouses', house: 25, hotel: 100 } },
    { id: 'chance-okada-fine', t: 'Okada fine at the junction: pay ₦750k.', a: { k: 'pay', n: 15 } },
    { id: 'chance-reading', t: 'Take a trip to Murtala Muhammed Airport.', a: { k: 'advanceTo', tile: 5 } },
    { id: 'chance-chairman', t: 'They make you chairman of the board: pay every other driver ₦2.5m.', a: { k: 'payEach', n: 50 } },
    { id: 'chance-loan', t: 'Your building loan matures: collect ₦7.5m.', a: { k: 'gain', n: 150 } },
  ],
  /* 16 CDA — the 2021+ Community Chest deck (CARDS-REFERENCE.md §3), the
     default played. Slot order, effects and amounts match the canonical deck;
     only the wording is Lagos. */
  chest: [
    { id: 'chest-neighbour', t: 'You sit with your aged neighbour for a while; they press ₦5m into your hand.', a: { k: 'gain', n: 100 } },
    { id: 'chest-cleanup', t: 'You organise the street cleanup; the association appreciates it: collect ₦2.5m.', a: { k: 'gain', n: 50 } },
    { id: 'chest-blood', t: 'You volunteer at the blood donation drive: collect ₦500k.', a: { k: 'gain', n: 10 } },
    { id: 'chest-bakesale', t: 'You buy cookies at the school fete: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-puppy', t: 'You rescue a puppy from the expressway — the officer waves you through. Keep this card until you need it.', a: { k: 'freeJail' } },
    { id: 'chest-party', t: 'You throw a neighbourhood party: collect ₦500k from every driver.', a: { k: 'receiveEach', n: 10 } },
    { id: 'chest-noise', t: 'Your music disturbed the whole street — to Kirikiri.', a: { k: 'jail' } },
    { id: 'chest-groceries', t: 'You carry a neighbour’s groceries upstairs: collect ₦1m.', a: { k: 'gain', n: 20 } },
    { id: 'chest-playground', t: 'You help build the school playground: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-hospital-visit', t: 'You play games with the children at the hospital: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-carwash', t: 'You attend the school car-wash fundraiser: pay ₦5m.', a: { k: 'pay', n: 100 } },
    { id: 'chest-race', t: 'You finish the charity fun-run: advance to Start and collect your salary.', a: { k: 'advanceTo', tile: 0 } },
    { id: 'chest-storm', t: 'You help the street recover after the storm: collect ₦10m.', a: { k: 'gain', n: 200 } },
    { id: 'chest-shelter', t: 'You donate to the animal shelter: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-home-lesson', t: 'Home-improvement class for your properties: pay ₦2m per house, ₦5.75m per hotel.', a: { k: 'payHouses', house: 40, hotel: 115 } },
    { id: 'chest-fete', t: 'You organise the school fete: collect ₦1.25m.', a: { k: 'gain', n: 25 } },
  ],
  /* 16 CDA classic — the 2008–2021 Community Chest deck
     (CARDS-REFERENCE.md §2). Opt-in with ?chest=classic; same rules as above. */
  chestClassic: [
    { id: 'chest-go', t: 'Holiday in the park: advance to Start.', a: { k: 'advanceTo', tile: 0 } },
    { id: 'chest-bank-error', t: 'Bank error in your favour: collect ₦10m.', a: { k: 'gain', n: 200 } },
    { id: 'chest-clinic', t: 'Clinic bill: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-stock', t: 'From the sale of stock: collect ₦2.5m.', a: { k: 'gain', n: 50 } },
    { id: 'chest-leave-jail', t: 'The community leader bails you out — out of Kirikiri free.', a: { k: 'freeJail' } },
    { id: 'chest-go-jail', t: 'Go to Kirikiri.', a: { k: 'jail' } },
    { id: 'chest-xmas', t: 'Christmas fund matures: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-tax-refund', t: 'Income tax refund: collect ₦1m.', a: { k: 'gain', n: 20 } },
    { id: 'chest-birthday', t: 'It is your birthday: collect ₦500k from every driver.', a: { k: 'receiveEach', n: 10 } },
    { id: 'chest-insurance', t: 'Life insurance pays out: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-hospital', t: 'Hospital bill: pay ₦5m.', a: { k: 'pay', n: 100 } },
    { id: 'chest-school', t: 'School fees: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-consultancy', t: 'Consultancy fee: collect ₦1.25m.', a: { k: 'gain', n: 25 } },
    { id: 'chest-street-repairs', t: 'Street repairs: pay ₦2m per house, ₦5.75m per hotel.', a: { k: 'payHouses', house: 40, hotel: 115 } },
    { id: 'chest-pageant', t: 'Second prize at the beauty pageant: collect ₦500k.', a: { k: 'gain', n: 10 } },
    { id: 'chest-uncle', t: 'Uncle leaves you money: collect ₦5m.', a: { k: 'gain', n: 100 } },
  ],
};
