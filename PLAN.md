# Nigerian Monopoly — plan
This file is the contract for the game. CHECKLIST.md beside it tracks state.
Both are linked from the home directory: ~/monopoly-plan.md, ~/monopoly-checklist.md.
Keep both updated whenever work lands.

## Where it lives
Its own repo: ~/Projects/monopoly-ng (git, branch main), pushed to
github.com/rilwanbello4life/monopoly-ng. It was moved out of the workstation
repo on 2026-11-28 so it can be worked on anywhere. Run it with
`python3 save.py 8123` from that directory.

## What we are building
A single-file browser game (index.html). One board per state: you pick a city and
the whole board — areas, airports, utility bills, cards — is about that city. The
current board is Lagos. Rules follow real Monopoly exactly; names and currency change.

## Requirements (kept as the validation list)
1. One board = one state. Pick a city and every property on the board is a
   well-known area of that city, ordered from cheap outskirts to expensive crown —
   district level, never streets. Colour groups are area tiers, not other states.
   (corrected 2026-11-28)
2. The dark-blue crown is the Victoria Island axis: Ikoyi, Banana Island,
   Victoria Island CBD — three properties.
3. The two utilities are the local utility bills — IKEJA electricity and the
   other relevant one for the state (borehole water).
4. Chance and Cargo cards are funny but common country/state happenings that
   carry the same effect as the matching real Monopoly card.
5. Currency is Naira. GO salary is the reference point: every property price is
   a ratio of it (0.30× to 2.00×), and no two properties share a price — even
   inside a colour group, where the real game's twins do. (corrected 2026-11-28:
   the user asked for a GO-anchored ladder instead of exact real-game ratios)
6. Amounts are rounded to the nearest 50,000 and displayed like ₦10.23m.
7. Leaderboard, per board and per match size (2/3/4 drivers): best of the last
   5 games, each user's highest ever total asset amount, total games played,
   lifetime asset accumulations.
8. "Total asset amount" = cash + printed value of owned properties + house costs.
   (agreed 2026-11-28)
9. Leaderboard stored in scores.json next to the game. (agreed 2026-11-28)

## How the ratios are kept
All amounts are stored in units where GO salary = 200 units = ₦10m, and
multiplied by SCALE = 50,000 naira/unit. Property prices are a deliberate
ladder of ratios to GO salary — 0.30× (₦3m) up to 2.00× (₦20m), strictly
increasing around the ring, no duplicates inside a colour group. Rent tables
keep the real table's shape (base, 1–4 houses, hotel) scaled by that
property's price change, rounded to whole units. House cost is half the
printed price (integers by construction). Rail rent stays 25/50/100/200
units; utility rent 4x/10x the dice. Card amounts stay the real deck's
unit values. GO salary ₦10m; starting cash 1500 units = ₦75m.

## Game flow (asked for 2026-11-28)
A flow panel walks the player through: sign in (name for the leaderboard) →
pick a state → choose a token and a dice skin (defaults preconfigured) →
solo against 1–3 drivers, or find a table online. Online: the player joins a
pool of people searching for the same board (/pool endpoint, pool.json,
entries older than 5 minutes pruned); a 20-second countdown with a bar; at
the end the game starts if at least 2 are at the table, up to 4. Token and
dice stay changeable during the countdown. Board life: tokens walk tile to
tile, dice are clickable, purchases flash, passing Start glows. The action
prompts (Roll, Buy, Trade...) sit at the centre of the board, under the dice.
Clicking an area opens a real Monopoly property card — colour header with the
area name and price, rent ladder line by line, house cost, and the group note —
opened dead centre of the board; click it to close. Voice chat for the online
lobby is a stated future step, not built.

## Decisions I made (not asked for — flag if wrong)
- The lucky-seven airport doubling was removed: it broke the real ratios.
- The green group carries two areas (Lekki, Ajah) so the ring stays 40 tiles
  while the dark-blue axis keeps three.
- Card texts follow the real 16 Chance / 17 Cargo decks one-for-one in effect.
- The first build wrongly put several states on one board; corrected to one state
  per board (see requirement 1). Colour groups are now area tiers.
- The first Lagos board used ward names from the 2006 Ibadan LGA list (Ebola,
  Akowwoe, Ijebum, Age Mill, Ashanti, Oworo, Ibo Town, Ilobo, Egbin, Onoy,
  Anambulu...) — those are Ogun State areas, not Lagos. Rebuilt 2026-11-28 with
  real Lagos areas from the Lagos State LGAs (Isolo/Mafoluku/Okota, Onipanu/Palm
  Grove/Ajeromi, Agege/Mushin/Surulere, Ikeja/Gbagada/Adeniyi Estate, Apapa/
  Anifowose/Ilupeju, Lekki/Ajah) and the state's real transport hubs (Murtala
  Muhammed Airport, Oshodi Interchange, Lagos Port Complex, Tin Can Island Port).
  The stations are called "hubs" on the cards because Lagos has one airport.
- The utility bill is IKEJA (Lagos's own electricity company); the earlier
  LUMING was a Ghana company.
- Sudden death: a game that reaches 1200 rolls ends with the driver owning the
  most of the board winning. Real Monopoly has speed-up rules for exactly this;
  without one, games where everyone buys can grind forever. The cap is a knob —
  see Needs your input.

## Needs your input
- Which boards beyond Lagos (OYO, Rivers, Akwa Ibom...) and their area names.
- Lagos area names: the rebuilt board above — confirm or replace any area.
- Leaderboard display: all scores of the last 5 games (current) or only winners.
- Whether hotels count as 5 houses in the asset score (current: yes).
- Sudden-death cap: 1200 rolls (current). Keep it, change the number, or drop
  the rule?
- Trade rules: the other driver accepts when the area it receives is worth at
  least the one it gives up (printed prices, current). Property-for-property
  only — no cash in trades yet. Confirm or extend.

## Structure (asked 2026-11-28)
Plain files, no framework: index.html entry, style.css, engine.js (rules only),
ui.js (flow screens, rendering, storage), boards/<city>.js (one data file per
board). Each flow step is its own centered screen; the board is hidden until a
game starts. A "Your areas" panel lists holdings with the rent each pays now.
Trading: offer one of your areas for another driver's; the driver weighs printed
prices and accepts or declines; houses on traded areas come back.

## Later boards
Same engine, new BOARD table + boardId. Leaderboard keys are boardId + match
size, so boards never collide.
