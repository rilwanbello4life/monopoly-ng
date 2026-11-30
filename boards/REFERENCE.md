# Master board spec — the original 40-tile Monopoly

Every city board copies this structure **exactly**. It is the base the user
asked for (2026-11-29) so new boards never need structural corrections.
Localizing a city changes only the *names* (and the axis grouping rule at the
bottom) — never the positions, counts, prices or types.

## Numbering

Tile 1 = GO, clockwise, corners included. (In code, arrays are 0-indexed:
subtract 1.)

## 1. Bottom side — GO to Jail (right to left)

| No. | Original tile | Type | Colour | Price |
|---:|---|---|---|---:|
| 1 | GO | Start | — | — |
| 2 | Mediterranean Avenue | Property | Brown | $60 |
| 3 | Community Chest | Card | — | — |
| 4 | Baltic Avenue | Property | Brown | $60 |
| 5 | Income Tax | Tax | — | pay $200 |
| 6 | Reading Railroad | Railroad | — | $200 |
| 7 | Oriental Avenue | Property | Light Blue | $100 |
| 8 | Chance | Card | — | — |
| 9 | Vermont Avenue | Property | Light Blue | $100 |
| 10 | Connecticut Avenue | Property | Light Blue | $120 |
| 11 | Jail / Just Visiting | Corner | — | — |

## 2. Left side — Jail to Free Parking (bottom to top)

| No. | Original tile | Type | Colour | Price |
|---:|---|---|---|---:|
| 12 | St. Charles Place | Property | Pink | $140 |
| 13 | Electric Company | Utility | — | $150 |
| 14 | States Avenue | Property | Pink | $140 |
| 15 | Virginia Avenue | Property | Pink | $160 |
| 16 | Pennsylvania Railroad | Railroad | — | $200 |
| 17 | St. James Place | Property | Orange | $180 |
| 18 | Community Chest | Card | — | — |
| 19 | Tennessee Avenue | Property | Orange | $180 |
| 20 | New York Avenue | Property | Orange | $200 |
| 21 | Free Parking | Corner | — | — |

## 3. Top side — Free Parking to Go to Jail (left to right)

| No. | Original tile | Type | Colour | Price |
|---:|---|---|---|---:|
| 22 | Kentucky Avenue | Property | Red | $220 |
| 23 | Chance | Card | — | — |
| 24 | Indiana Avenue | Property | Red | $220 |
| 25 | Illinois Avenue | Property | Red | $240 |
| 26 | B&O Railroad | Railroad | — | $200 |
| 27 | Atlantic Avenue | Property | Yellow | $260 |
| 28 | Ventnor Avenue | Property | Yellow | $260 |
| 29 | Water Works | Utility | — | $150 |
| 30 | Marvin Gardens | Property | Yellow | $280 |
| 31 | Go To Jail | Corner | — | — |

## 4. Right side — Go to Jail to GO (top to bottom)

| No. | Original tile | Type | Colour | Price |
|---:|---|---|---|---:|
| 32 | Pacific Avenue | Property | Green | $300 |
| 33 | North Carolina Avenue | Property | Green | $300 |
| 34 | Community Chest | Card | — | — |
| 35 | Pennsylvania Avenue | Property | Green | $320 |
| 36 | Short Line Railroad | Railroad | — | $200 |
| 37 | Chance | Card | — | — |
| 38 | Park Place | Property | Dark Blue | $350 |
| 39 | Luxury Tax | Tax | — | pay $100 |
| 40 | Boardwalk | Property | Dark Blue | $400 |

## 5. Colour groups — fixed sizes

| Colour | Count | Positions (1-indexed) |
|---|---:|---|
| Brown | 2 | 2, 4 |
| Light Blue | 3 | 7, 9, 10 |
| Pink | 3 | 12, 14, 15 |
| Orange | 3 | 17, 19, 20 |
| Red | 3 | 22, 24, 25 |
| Yellow | 3 | 27, 28, 30 |
| Green | 3 | 32, 33, 35 |
| Dark Blue | 2 | 38, 40 |

**Never** spill a group across a corner: yellow stays entirely on the top
side, green entirely on the right, dark blue is exactly 2 (Park Place +
Boardwalk). 22 properties total.

## 6. Special spaces — fixed positions

| Space | Count | Positions |
|---|---:|---|
| GO / Jail / Free Parking / Go To Jail | 1 each | 1 / 11 / 21 / 31 |
| Chance | 3 | 8, 23, 37 |
| Community Chest | 3 | 3, 18, 34 |
| Income Tax / Luxury Tax | 1 each | 5 / 39 |
| Railroads | 4 | 6, 16, 26, 36 |
| Utilities | 2 | 13, 29 |

## 7. Money (standard table, our units)

1 unit = ₦50,000; GO salary 200 units = ₦10m. Prices/rents/house costs are
the standard table verbatim (house cost per group `hc`: 50/50/100/100/150/150/
200/200; rail rent 25/50/100/200; utility rent 4×/10× dice; income tax 200;
luxury tax 100; jail 50). Cards mirror the canonical decks one-for-one in
effect and count: **16 Chance, 16 CDA (2021+ Community Chest — the default),
16 CDA classic (2008–2021, opt-in)**. The slot-by-slot mapping and the
original card text live in `boards/CARDS-REFERENCE.md`; board files carry
localized cards only — no `ref`, no original wording.

## 8. Localization rules (what a city board may change)

1. **Names only.** Every tile keeps its position, type, colour, price and
   `ref` (the original name/text, stored for comparison). Cards keep no `ref`
   — their originals live only in `boards/CARDS-REFERENCE.md`.
2. **One colour group = one real axis** of the city, and every area in the
   group must genuinely sit along that axis (no Gbagada under the Ikeja axis,
   no Oshodi under the Ikorodu axis).
3. **Groups ascend with real land values**: brown is the cheapest axis of the
   state, dark blue the crown. Within a group the cheaper area comes first, so
   walking the ring the price always rises.
4. **Railroads** = the state's 4 real transport hubs; **utilities** = its 2
   real bills; **jail** = a real prison in the state, else a real police
   station (`jailName`).
5. **`axes`** names each group's axis; the board draws one outer strip per
   group in the group's colour.
6. **Card `id`s are unique across all three decks of a board** (ids key one
   flat content/audio namespace per scope). They are the stable key for text
   overrides (`content/states/<id>.json` → `cards`) and for sound labels
   (`audio/states/<id>/manifest.json`). Two cards with the same effect get
   suffixed ids (`chance-hub-double`, `chance-hub-double-2`).
   `test/content.mjs` enforces this and the 16/16/16 deck shape for every
   registered board.
7. **Register the board completely.** Add it to `BOARDS` *and* `BOARD_META`
   (its `G` colours + `GROUP_NAMES`) in `boards/index.js`, and create its
   tier files (`content/states/<id>.json`, `audio/states/<id>/manifest.json`,
   `images/states/<id>.json` — the board room creates them on first save).
   Tile labels (`property-pink-1`…) only need to be unique within the board;
   this spec's frozen structure makes them stable across versions.
