# Canonical card decks — the mapping reference for every localized board

Saved 2026-11-30 from the American Monopoly card inventory
([monopolyland.com](https://www.monopolyland.com/list-monopoly-Chance-community-chest-cards/)).

**This file is the only place the original card text lives.** Localized board
files (`boards/<city>.js`) carry their localized cards alone — no `ref`, no
original wording. Use these tables to verify a city's decks map **1:1**: same
slot, same effect, same amount, same count. The wording is the only thing a
city may change.

## Deck rules

- Three decks are canonical: **Chance** (16), **CDA classic** = Community
  Chest 2008–2021 (16), **CDA modern** = Community Chest 2021+ (16).
- A board ships `chance` (16), `chest` (16 — the **modern** deck, the default
  played) and `chestClassic` (16 — the classic deck, opt-in with
  `?chest=classic`).
- One localized card per slot, listed here in slot order; the board keeps the
  same order so the mapping is visible at a glance. Effects and amounts must
  match exactly (amounts below are engine units; 1 unit = ₦50,000).
- **CH05/CH06 are two identical physical cards** — the real deck holds 16
  cards with one repeated effect. Keep both copies (suffixed ids).
- Card `id`s are unique **across all three decks** of a board — they key the
  content and audio tiers. `test/content.mjs` enforces counts, order-stable
  ids and uniqueness.
- Historical one-off cards (poor tax, boardwalk maintenance, inflation
  compensation, grand opera, drunk-in-charge, parking fine…) are **not** part
  of the standard decks. Never map a slot to them or add them as extras.

## 1. Chance — 16 cards

| Slot | Original card | Effect (engine action) | Lagos id |
|---:|---|---|---|
| CH01 | Advance to Boardwalk | `advanceTo` Boardwalk twin (tile 39) | `chance-banana` |
| CH02 | Advance to GO. Collect $200. | `advanceTo` Start (tile 0) | `chance-go` |
| CH03 | Advance to Illinois Avenue | `advanceTo` Illinois twin (tile 24) | `chance-amuwo` |
| CH04 | Advance to St. Charles Place | `advanceTo` St. Charles twin (tile 11) | `chance-isolo` |
| CH05 | Advance to nearest Railroad (copy 1) | `nearest` rail, double rent | `chance-hub-double` |
| CH06 | Advance to nearest Railroad (copy 2) | `nearest` rail, double rent | `chance-hub-double-2` |
| CH07 | Advance to nearest Utility | `nearest` util, 10× dice | `chance-utility-tenx` |
| CH08 | Bank pays you dividend of $50 | `gain` 50 | `chance-dividend` |
| CH09 | Get Out of Jail Free | `freeJail` | `chance-leave-jail` |
| CH10 | Go back 3 spaces | `advance` −3 | `chance-back-3` |
| CH11 | Go to Jail. Do not pass GO. | `jail` | `chance-go-jail` |
| CH12 | General repairs: $25 per house, $100 per hotel | `payHouses` 25 / 100 | `chance-repairs` |
| CH13 | Speeding fine — pay $15 | `pay` 15 | `chance-okada-fine` |
| CH14 | Take a trip to Reading Railroad | `advanceTo` hub twin (tile 5) | `chance-reading` |
| CH15 | Chairman of the Board: pay each player $50 | `payEach` 50 | `chance-chairman` |
| CH16 | Your building loan matures. Collect $150. | `gain` 150 | `chance-loan` |

## 2. CDA classic — Community Chest 2008–2021 — 16 cards

| Slot | Original card | Effect (engine action) | Lagos id |
|---:|---|---|---|
| CC01 | Advance to GO. Collect $200. | `advanceTo` Start (tile 0) | `chest-go` |
| CC02 | Bank error in your favour. Collect $200. | `gain` 200 | `chest-bank-error` |
| CC03 | Doctor's fee. Pay $50. | `pay` 50 | `chest-clinic` |
| CC04 | From sale of stock you get $50. | `gain` 50 | `chest-stock` |
| CC05 | Get Out of Jail Free | `freeJail` | `chest-leave-jail` |
| CC06 | Go to Jail. Do not pass GO. | `jail` | `chest-go-jail` |
| CC07 | Holiday fund matures. Collect $100. | `gain` 100 | `chest-xmas` |
| CC08 | Income tax refund. Collect $20. | `gain` 20 | `chest-tax-refund` |
| CC09 | It is your birthday. Collect $10 from each player. | `receiveEach` 10 | `chest-birthday` |
| CC10 | Life insurance matures. Collect $100. | `gain` 100 | `chest-insurance` |
| CC11 | Pay hospital fees of $100. | `pay` 100 | `chest-hospital` |
| CC12 | Pay school fees of $50. | `pay` 50 | `chest-school` |
| CC13 | Receive $25 consultancy fee. | `gain` 25 | `chest-consultancy` |
| CC14 | Street repairs: $40 per house, $115 per hotel | `payHouses` 40 / 115 | `chest-street-repairs` |
| CC15 | Second prize in a beauty contest. Collect $10. | `gain` 10 | `chest-pageant` |
| CC16 | You inherit $100. | `gain` 100 | `chest-uncle` |

## 3. CDA modern — Community Chest 2021+ — 16 cards (default deck)

| Slot | Original card | Effect (engine action) | Lagos id |
|---:|---|---|---|
| CCN01 | Spend time with an elderly neighbour. Collect $100. | `gain` 100 | `chest-neighbour` |
| CCN02 | Organise a community cleanup. Collect $50. | `gain` 50 | `chest-cleanup` |
| CCN03 | Volunteer at a blood donation drive. Collect $10. | `gain` 10 | `chest-blood` |
| CCN04 | Buy cookies at a school bake sale. Pay $50. | `pay` 50 | `chest-bakesale` |
| CCN05 | Rescue a puppy. Get Out of Jail Free. | `freeJail` | `chest-puppy` |
| CCN06 | Organise a neighbourhood party. Collect $10 from each player. | `receiveEach` 10 | `chest-party` |
| CCN07 | Disturb neighbours with loud music. Go to Jail. | `jail` | `chest-noise` |
| CCN08 | Help a neighbour with groceries. Collect $20. | `gain` 20 | `chest-groceries` |
| CCN09 | Help build a school playground. Collect $100. | `gain` 100 | `chest-playground` |
| CCN10 | Play games with children at a hospital. Collect $100. | `gain` 100 | `chest-hospital-visit` |
| CCN11 | Attend a school car-wash fundraiser. Pay $100. | `pay` 100 | `chest-carwash` |
| CCN12 | Complete a fundraising race. Advance to GO, collect $200. | `advanceTo` Start (tile 0) | `chest-race` |
| CCN13 | Help neighbours clean up after a storm. Collect $200. | `gain` 200 | `chest-storm` |
| CCN14 | Donate to an animal shelter. Pay $50. | `pay` 50 | `chest-shelter` |
| CCN15 | Take a home-improvement lesson. Pay $40 per house, $115 per hotel. | `payHouses` 40 / 115 | `chest-home-lesson` |
| CCN16 | Organise a school bake sale. Collect $25. | `gain` 25 | `chest-fete` |

## Duplicate / repeated-effect notes

- The only true duplicate is CH05/CH06 (two copies, same effect).
- Repeated *amounts* are normal and stay separate cards: e.g. classic CC07 /
  CC10 / CC16 all gain 100; modern CCN01 / CCN09 / CCN10 all gain 100.
- The 2021+ deck replaced only the Community Chest wording; Chance is shared
  by both editions.

## Building a new city's decks

1. Copy the three tables' slot order; create one localized card per slot with
   a `<deck>-<slug>` id (ids unique across the board's three decks).
2. Keep every `a:` action and amount identical to this file — only `t:` (the
   wording) is localized.
3. Named-advance cards (CH01–CH04, CH14, CC01, CCN12) point at that city's
   counterpart tiles.
4. Run `node test/content.mjs` — it enforces 16/16/16, cross-deck id
   uniqueness, and that no card carries original text.
