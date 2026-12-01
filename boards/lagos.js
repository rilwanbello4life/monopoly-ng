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
    { n: 'Igbogbo', t: 'p', g: 'brown', p: 60, hc: 50, r: [2, 10, 30, 90, 160, 250], ref: { name: 'Mediterranean Avenue', text: 'Brown group · $60 · rents 2–250.' } },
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
    { n: 'Ajah', t: 'p', g: 'green', p: 300, hc: 200, r: [26, 130, 390, 900, 1100, 1275], ref: { name: 'North Carolina Avenue', text: 'Green · $300 · rents 26–1275.' } },
    { n: 'CDA', t: 'chest', ref: { name: 'Community Chest', text: 'Draw the top card.' } },
    { n: 'Lekki', t: 'p', g: 'green', p: 320, hc: 200, r: [28, 150, 450, 1000, 1200, 1400], ref: { name: 'Pennsylvania Avenue', text: 'Green · $320 · rents 28–1400.' } },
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
    { id: 'chance-banana', t: 'The Lekki landlord’s son is doing owambe on Banana Island and somebody added your name to the list. Go.', a: { k: 'advanceTo', tile: 39 } },
    { id: 'chance-go', t: '“Owner’s corner!” shouts the conductor, and for once he means it. Straight to Start.', a: { k: 'advanceTo', tile: 0 } },
    { id: 'chance-amuwo', t: 'You said “I’m on my way” two hours ago. It finally became true: advance to Amuwo-Odofin.', a: { k: 'advanceTo', tile: 24 } },
    { id: 'chance-isolo', t: 'Mama Put at Isolo is doing fresh ofada and the queue is already outside. Advance to Isolo.', a: { k: 'advanceTo', tile: 11 } },
    { id: 'chance-hub-double', t: 'The agbero hangs off the door, bangs the roof twice and drops you at the nearest hub. Double fare if someone owns it.', a: { k: 'nearest', type: 'rail', dbl: true } },
    { id: 'chance-hub-double-2', t: '“No space” — yet you are the fifth person on a four-seat row. Nearest hub, double fare if it is owned.', a: { k: 'nearest', type: 'rail', dbl: true } },
    { id: 'chance-utility-tenx', t: 'They say light will come “very soon.” Go to the nearest bill post; if it is owned, pay 10× the dice.', a: { k: 'nearest', type: 'util', tenX: true } },
    { id: 'chance-dividend', t: 'Your village people finally voted in your favour: the bank pays you a dividend of ₦2.5m.', a: { k: 'gain', n: 50 } },
    { id: 'chance-leave-jail', t: 'Your aunty knows somebody who knows somebody. Out of Kirikiri, free — keep this card until you need it.', a: { k: 'freeJail' } },
    { id: 'chance-back-3', t: 'The fuel light has been on since Monday and you have been pretending not to see it. Go back 3.', a: { k: 'advance', n: -3 } },
    { id: 'chance-go-jail', t: 'You tried to explain the law to the officer at the checkpoint. Straight to Kirikiri.', a: { k: 'jail' } },
    { id: 'chance-repairs', t: 'Gen don finish fuel, and so has everybody else’s: pay ₦1.25m per house, ₦5m per hotel.', a: { k: 'payHouses', house: 25, hotel: 100 } },
    { id: 'chance-okada-fine', t: 'You took one-way on the okada and the camera was awake: pay ₦750k.', a: { k: 'pay', n: 15 } },
    { id: 'chance-reading', t: 'Your cousin is “landing” today and the whole family must be there. Go to Murtala Muhammed Airport.', a: { k: 'advanceTo', tile: 5 } },
    { id: 'chance-chairman', t: 'They make you chairman of the committee — the title is free, the duties are not. Settle every other driver ₦2.5m.', a: { k: 'payEach', n: 50 } },
    { id: 'chance-loan', t: 'The contract money cleared, three financial years late: collect ₦7.5m.', a: { k: 'gain', n: 150 } },
  ],
  /* 16 CDA — the 2021+ Community Chest deck (CARDS-REFERENCE.md §3), the
     default played. Slot order, effects and amounts match the canonical deck;
     only the wording is Lagos. */
  chest: [
    { id: 'chest-neighbour', t: 'You sat and gisted with the aged neighbour all afternoon. She presses ₦5m into your hand and says don’t tell your mother.', a: { k: 'gain', n: 100 } },
    { id: 'chest-cleanup', t: 'You showed up for the Saturday environmental with your own broom and no excuses. The CDA votes you ₦2.5m.', a: { k: 'gain', n: 50 } },
    { id: 'chest-blood', t: 'You gave blood at the park drive and still carried your own bag home: collect ₦500k.', a: { k: 'gain', n: 10 } },
    { id: 'chest-bakesale', t: 'You bought small chops at the school fete purely “to support”: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-puppy', t: 'You carried a stray puppy off the expressway and the officer watching decided to let you go. Keep this card until you need it.', a: { k: 'freeJail' } },
    { id: 'chest-party', t: 'You threw a street jollof party and nobody went home hungry: collect ₦500k from every driver.', a: { k: 'receiveEach', n: 10 } },
    { id: 'chest-noise', t: 'Your speaker shook the whole street till 4am and the landlord made the call. Off to Kirikiri.', a: { k: 'jail' } },
    { id: 'chest-groceries', t: 'You carried aunty’s market bags up four floors and the lift has been “under maintenance” since last year: collect ₦1m.', a: { k: 'gain', n: 20 } },
    { id: 'chest-playground', t: 'You built the school playground yourself while the committee was still forming a committee: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-hospital-visit', t: 'You spent the day playing ludo with the children on the ward and let them win: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-carwash', t: 'You attended the car-wash fundraiser and they washed everything except your car: pay ₦5m.', a: { k: 'pay', n: 100 } },
    { id: 'chest-race', t: 'You finished the charity 10k in slippers and still beat the gym people. Advance to Start and collect your salary.', a: { k: 'advanceTo', tile: 0 } },
    { id: 'chest-storm', t: 'After the storm you helped re-roof half the street before the “palliative” arrived: collect ₦10m.', a: { k: 'gain', n: 200 } },
    { id: 'chest-shelter', t: 'The stray dog chose you, and the shelter sent an invoice: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-home-lesson', t: 'A home-improvement workshop you did not ask for, run by a neighbour who watched one video: pay ₦2m per house, ₦5.75m per hotel.', a: { k: 'payHouses', house: 40, hotel: 115 } },
    { id: 'chest-fete', t: 'You MC’d the school fete and the parents clapped like you were a celebrity: collect ₦1.25m.', a: { k: 'gain', n: 25 } },
  ],
  /* 16 CDA classic — the 2008–2021 Community Chest deck
     (CARDS-REFERENCE.md §2). Opt-in with ?chest=classic; same rules as above. */
  chestClassic: [
    { id: 'chest-go', t: 'Detty December is over and January has sixty days. Advance to Start.', a: { k: 'advanceTo', tile: 0 } },
    { id: 'chest-bank-error', t: 'Bank error in your favour, and the alert landed before anybody could say “wrong credit”: collect ₦10m.', a: { k: 'gain', n: 200 } },
    { id: 'chest-clinic', t: 'Card, consultation, and “come back on Tuesday”: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-stock', t: 'You finally sold the shares your father bought in 1998 and forgot about: collect ₦2.5m.', a: { k: 'gain', n: 50 } },
    { id: 'chest-leave-jail', t: 'The CDA chairman stood as your surety and vouched with his full chest. Out of Kirikiri, free.', a: { k: 'freeJail' } },
    { id: 'chest-go-jail', t: 'The gateman swore under oath that it was you. Go to Kirikiri.', a: { k: 'jail' } },
    { id: 'chest-xmas', t: 'Your Christmas ajo matured and the coordinator did not travel: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-tax-refund', t: 'A tax refund. In this economy. Collect ₦1m before they notice.', a: { k: 'gain', n: 20 } },
    { id: 'chest-birthday', t: 'It is your birthday and the group chat actually remembered: collect ₦500k from every driver.', a: { k: 'receiveEach', n: 10 } },
    { id: 'chest-insurance', t: 'The insurance paid out without one single “bring one more document”: collect ₦5m.', a: { k: 'gain', n: 100 } },
    { id: 'chest-hospital', t: 'Hospital bill, and they want the deposit before the doctor: pay ₦5m.', a: { k: 'pay', n: 100 } },
    { id: 'chest-school', t: 'School fees, plus PTA levy, plus “development levy”: pay ₦2.5m.', a: { k: 'pay', n: 50 } },
    { id: 'chest-consultancy', t: 'You “just advised” somebody over the phone and they actually paid: collect ₦1.25m.', a: { k: 'gain', n: 25 } },
    { id: 'chest-street-repairs', t: 'The street is grading the road and your houses are contributing whether they like it or not: pay ₦2m per house, ₦5.75m per hotel.', a: { k: 'payHouses', house: 40, hotel: 115 } },
    { id: 'chest-pageant', t: 'Second place at the owambe best-dressed, and the aso-ebi alone cost more: collect ₦500k.', a: { k: 'gain', n: 10 } },
    { id: 'chest-uncle', t: 'Uncle abroad remembered you in the will, and the family group chat has not recovered: collect ₦5m.', a: { k: 'gain', n: 100 } },
  ],
};
