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
2. The dark-blue crown is the Victoria Island axis: Ikoyi, Banana Island —
   two properties, exactly like Park Place + Boardwalk (corrected 2026-11-29:
   the board must copy the original structure — see boards/REFERENCE.md).
3. The two utilities are the local utility bills — IKEJA electricity and the
   other relevant one for the state (borehole water).
4. Chance and CDA cards are funny but common country/state happenings that
   carry the same effect as the matching real Monopoly card. (CDA = the
   Community Development Association meeting — the localized Community Chest;
   renamed from "Cargo" 2026-11-29.)
5. Currency is Naira. GO salary is the reference point: every property price is
   a ratio of it (0.30× to 2.00×), and no two properties share a price — even
   inside a colour group, where the real game's twins do. (corrected 2026-11-28:
   the user asked for a GO-anchored ladder instead of exact real-game ratios;
   superseded 2026-11-28 by the standard table, and settled 2026-12-01 — see
   phase 5: GO = ₦10m = 200 units makes every printed amount an exact ratio of
   the salary with no rounding at all, so both readings hold at once)
6. Amounts are rounded to the nearest 50,000 and displayed like ₦10.23m.
   (2026-12-01: nothing actually needs rounding — `money.js` owns the anchor
   and `test/money.mjs` proves all 218 amounts land on the ₦50,000 step.)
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
- (superseded 2026-11-29) The green group once carried two areas so dark blue
  could have three; the user corrected this — group sizes now match the
  original exactly (green 3, dark blue 2).
- (superseded 2026-11-30) Card texts once followed a 16/17 deck mix that
  included historical one-off cards; the decks now mirror the canonical
  16/16/16 inventories exactly — see the 2026-11-30 round and
  boards/CARDS-REFERENCE.md.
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

## The 2026-11-28 overhaul (UI/UX + missing features)
The user asked for a full UI/UX overhaul, the missing features, and allowed a
language change. Decision: keep JavaScript — it is the right language for a
browser game; the problem was architecture, not language. A framework would add
a build step against the "plain files" decision. What landed:

- Architecture: ES modules. engine.js is a DOM-free Game class that emits
  events (log/dice/card/move/state/over); ui.js subscribes and renders; ai.js
  holds the drivers; boards are pure data (cards are {t, a} actions the engine
  interprets). boards/index.js is the registry — a new city is one data file.
- Real AI drivers (the old "solo vs 1–3 drivers" had none — the human played
  every seat). They buy aggressively, build evenly with a cash buffer, propose
  group-completing trades, and pay out of the jam on the third try.
- Honest online: the old /pool matchmaking started a fake private game per
  browser. Now matched players share one device as a pass & play table with a
  handoff screen. True networked play needs a stateful server — stated future.
- Rules completed: mortgage/redeem (half price, +10%), build/sell any owned
  area on your turn (was: only the tile you stand on), even-build AND even-sell,
  three doubles → jam, single GO salary (landing on Start paid twice before),
  bankruptcy liquidates houses then mortgages, then transfers areas to the
  creditor (or bank), card-driven busts no longer crash.
- UI rebuilt: responsive 3-column (players | board | log) that stacks under
  1180px; real-board look (cream tiles on felt, colour bands on the inner edge,
  corner icons); overlay dialogs (plain divs — native <dialog> dropped after
  showModal proved unreliable on the user's browser) for property/manage/trade/
  leaderboard/rules/handoff; save.py sends Cache-Control: no-store;
  flow with progress dots; colour-coded log; turn chip; toasts; keyboard dice
  (Enter), aria-live regions, focus rings, reduced-motion support; no inline
  onclick anywhere.
- Tests: test/sim.mjs runs full headless games (2/3/4 drivers) and asserts
  invariants (even builds, no houses on mortgaged tiles, dead players own
  nothing, money finite). 600/600 clean; ~12% of games need sudden death.
  A jsdom DOM smoke test walked the whole flow during the build (kept out of
  the repo — it needs the jsdom install).

## The 2026-11-28 polish round (user feedback on the overhaul)
- Fixed: the flow card never actually hid — CSS display rules beat the hidden
  attribute, so the board started underneath the flow. [hidden]{display:none
  !important} now wins.
- Game-start navigation: a transition screen (board name sweep + driver chips)
  plays between "how many drivers" and the board; tap or 2.6s to reveal.
- Money re-based on the STANDARD Monopoly table (user asked to standardize
  before rounding to 50k): real prices/rents per group, real per-group house
  costs (hc field, engine houseCost), income tax 200, luxury tax 100, jail 50.
  Supersedes the GO-anchored unique-price ladder — same-group twins now share
  prices like the real game. Banana Island is the one interpolated tile (375).
- Cards rebuilt to the canonical 16/17 decks one-for-one in effect with
  localized text (agbero levy = poor tax $15, generator fuel = repairs $25/$100,
  bank error = $200, birthday = collect $50 each, street repairs = $40/$115…).
  Utility card now pays exactly 10× the dice (tenX action).
- 18 tokens; tokens are bigger and glide tile-to-tile on an overlay layer
  (CSS-transitioned absolute positions); jail trips blink.
- Board art: city wordmark + engraved rings on textured felt; flush inner-edge
  colour bands (standard positioning); victory overlay with rotating rays;
  intro animation; richer dice/buttons/log.
- AI capped at one trade per turn (drivers could ping-pong trades forever —
  found by the headless sim).
- Language stays JavaScript/HTML: zero-install reach is what "widely played"
  needs; if it outgrows plain files the path is Vite+TypeScript, not a new
  language.

## The 2026-11-29 round 2 (jail, axes, token life)
- Jail = Kirikiri (real Lagos prison). Rule for future boards: real prison in
  the state, else a real police station; engine reads jailName from board data.
- Board data gained `axes` (per-side outer strips naming each side's axis) and
  `jailName`; grid is 13×13 (thin outer tracks for the strips).
- Tokens animate by kind (TOKANIM map) and carry two audio labels each
  (token-<slug>-move / -stop); dice settle + 0.5s hold before pieces move;
  glide at 410ms/tile.

## The 2026-11-29 round 3 (originals, board room, photos)
- Every tile and card in boards/lagos.js now carries `ref: {name, text}` — the
  ORIGINAL Monopoly counterpart (Ikorodu→Mediterranean Avenue, agbero levy→Poor
  Tax, Banana Island→"no original, interpolated"). Rule for future boards: fill
  `ref` from the standard board so every state links to the source. Shown
  dimmed on the property card and the card fly; side by side in the board room.
- Board room: admin.html + admin.js (open /admin.html with save.py running).
  Edit any tile name / card text (saved to content.json, merged over the board
  at game start — source files stay the reference), upload/delete banter sounds
  per label, upload/delete a photo per property/hub/bill.
- Photos: images/ + images.json keyed by tile label; the property card shows
  the photo greyed (grayscale+sepia) for the old-deed vibe.
- save.py admin endpoints: POST /content.json, /images.json,
  /audio/manifest.json, /file?dir=audio|images&name=… (raw upload, basename
  sanitized + 40 MB cap), /api/delete (unlink + strip from manifests).
- tokens.js split out of ui.js so the board room shares the token list.

## The 2026-11-29 round 4 (centering, timing, real-world axes)
- Token centering: the fan-out for multiple tokens was ±4% of the board — half
  a tile — so pieces stopped on tile borders. Now ±1.6% (well inside a tile)
  and the glyph is flex-centered in its box.
- Dice→move hold raised from 0.5s to ~1.2s after the settle (1900ms from roll).
- AXIS RULE: each colour group is one real Lagos axis and the groups ascend in
  real-world land-value order (user asked to be able to judge "this axis is
  pricier than that one" from life, ratios need not be exact). New grouping:
  brown Ikorodu (Ikorodu, Oshodi) < light Mushin (Onipanu, Mushin, Agege) <
  pink Isolo (Isolo, Mafoluku, Okota) < orange Surulere (Ajeromi, Palm Grove,
  Surulere) < red Apapa–Ilupeju (Ilupeju, Anifowose, Apapa) < yellow Ikeja
  (Gbagada, Adeniyi Estate, Ikeja) < green Lekki–Epe (Ajah, Lekki) < blue
  Victoria Island (CBD, Ikoyi, Banana Island — the crown, Boardwalk slot).
  Within each group the cheaper area comes first. Standard prices/rents per
  slot unchanged; refs follow the slots.
- Axis strips are now per colour group (9 cells — yellow wraps a corner), each
  in its group's colour, labelled with its axis. Board data `axes` is keyed by
  group. Chance cards that name an area retargeted with it (chance-apapa,
  chance-isolo, chance-banana — manifest keys renamed).
- Known judgement calls for the user: Ajah (300) prices above Ikeja (280)
  because the green band is the Lekki corridor's tier; Surulere sits below
  Apapa–Ilupeju. Swap names in the board room if you disagree.

## The 2026-11-29 round 5 (master spec, axis-true areas, original structure)
- boards/REFERENCE.md is now the MASTER SPEC (from the user's own 40-tile
  table): exact positions, group sizes (2/3/3/3/3/3/3/2), special-space
  positions, money table, and the localization rules. Every future city board
  copies it — names change, structure never does.
- Lagos rebuilt to the original structure exactly: yellow all on the top side
  (no spill onto the right), green 3 on the right, dark blue 2 (Ikoyi=Park
  Place, Banana Island=Boardwalk). Chance 8/23/37, Cargo 3/18/34, taxes 5/39,
  hubs 6/16/26/36, bills 13/29 (1-indexed). Every tile now maps 1:1 to an
  original — no interpolated tiles.
- Axis rule enforced with real membership: each group's areas genuinely sit
  on its axis. Ikorodu axis = Igbogbo, Agric. Mushin = Onipanu, Mushin,
  Oke-Afa. Isolo = Isolo, Mafoluku, Okota. Surulere = Ajeromi, Palm Grove,
  Surulere. Apapa = Festac Town, Apapa, Amuwo-Odofin. Ikeja = Ilupeju,
  Anifowose, Ikeja (Gbagada out). Lekki–Epe = Sangotedo, Ajah, Lekki. VI axis
  = Ikoyi, Banana Island. Oshodi is only the Interchange hub now.
- chance-apapa → chance-amuwo (tile 24 is Amuwo-Odofin); manifest regenerated
  (property-green-3-* added, property-blue-3-* and stale tile-go removed).

## The 2026-11-29 round 6 (deed cards, auctions, animation everywhere)
- Landing on an unowned area now opens the TITLE DEED card itself with the
  choices inside: Buy · price, or Send to auction. The card is redesigned like
  a real deed (centred header with group eyebrow, rent ladder, mortgage line).
- AUCTION (real Monopoly): declining puts the property up; every live driver
  bids in turn from half the price, +10% steps; highest when everyone else
  passes wins and pays. No bids → bank keeps it and the decliner can't
  re-decline (found by the sim: no-bid + still standing on it = infinite loop).
  AI bids up to 60% of price (85% if it completes a group), else passes.
- Timing: prompts and landing cards wait for the piece to actually arrive
  (blockUntil = dice hold + walk), never during the glide.
- Animations: dialogs ease in; action buttons rise in; balances flash gold up
  / red down whenever money moves; bought tiles pop; auction banner pulses.
- Side effect: auctions distribute skipped properties, games now finish in
  ~375 turns (was ~450), sudden death ~18%.

## The 2026-11-29 round 7 (card timing, 3D dice)
- Chance/Cargo timing fixed: drawing a card now PAUSES the engine in phase
  'card'. The card shows only AFTER the piece finishes counting to the tile,
  and STAYS up until the player taps it — then resolveCard() applies the
  effect (which may move the piece, pay, or jail). No more 1-second flash
  before the animation. AI drivers resolve once their piece lands (pumpAI).
- 3D dice: real CSS cubes (6 pip faces, preserve-3d). A roll spins the cube
  two extra turns and settles with the thrown value facing you, with a
  throw-and-bounce toss on the pair. Skin still tints the pips.

## The 2026-11-29 round 8 (dice pips, auction button, change your mind)
- Dice pips were too tiny (~7.6% of the die width — the 3×3 grid sits inside
  12% face padding). Raised to 65% of each cell ≈ 16% of the die, the
  proportion real dice use; vertical neighbours are one cell apart so they
  never touch. Deeper inset shadow for the bold look.
- The "Send to auction" button on the deed was invisible: the base
  button.ghost is transparent with light (dark-theme) ink, but the deed body
  is cream. Added a .cardacts button.ghost rule — dark ink on a solid cream
  fill with a green-grey border.
- Change your mind: clicking "Send to auction" no longer commits the auction.
  The acts area swaps to a confirm state ("Put X up for auction? Every driver
  bids for it.") with [← Back] and [Yes, auction it]. Back restores the
  Buy/Auction pair; only the confirm runs game.decline(). Implemented as a
  two-state wireCardActs(b) renderer over #card-acts.

## The 2026-11-29 round 9 (auction you can join, side dock, tile art, CDA)
- Auction you can join: the decliner is a bidder in their own auction (the
  engine already put every live player in the order; the UI now shows the human
  Bid/Pass when it's their call and nudges them — "you passed on this, you can
  still win it here for less"). Lets you decline a dear area and buy it back
  cheap when opponents are short. The round-8 confirm step still lets you back
  out to buying BEFORE the auction starts.
- Side dock: turn-wide actions (Manage areas, Make an offer) moved out of the
  board centre into a #dock panel in the left column — they aren't peculiar to
  the landing. Shows only on the human's turn when relevant, hides otherwise
  (AI turn, auction, card, game over, piece travelling).
- Raise money any time on your turn: legalActions now lists build/sell/
  mortgage/redeem/trade in the 'roll' phase too (not just 'act'), so you can
  mortgage or sell to raise cash before you roll. The action methods never
  gated on phase, and the AI only rolls in 'roll', so nothing else shifts.
- Tile art: Chance tiles show a bold red question mark, CDA tiles a carry bag
  (Ghana-must-go sack as the chest stand-in). Both overridable by a photo
  uploaded for tile-chance / tile-chest in the board room (admin now offers a
  photo widget for chance/chest tiles).
- Renamed the "Cargo" deck to CDA (Community Development Association meeting =
  localized Community Chest): tile names, card-fly labels, board-room section.
  Internal deck key stays 'chest' so refs/manifest are untouched.

## The 2026-11-29 round 10 (forced property decision, come-back-to-card, dice skins)
- Bug: you could roll again / end the turn without concluding a property you'd
  landed on. Root cause: the deed card closed on ANY click (the old
  `$('#dlg-card').onclick = close`), and the centre still offered Roll again /
  End turn (and the dice were clickable) while the decision was pending.
- Fix — a cardPending flag: while a deed is open with Buy/Auction, clicking it
  or pressing Escape does nothing (closeDlg/closeAnyDlg/DLGS-handler all guard on
  it). The centre's act branch, when canBuy, shows ONLY "View the deed" — no
  End turn / Roll again. rollIfMine (dice click) also bails when canBuy. So the
  transaction must be concluded (buy, or send→auction) before the turn moves.
- Come back to the card: clicking the tile you're standing on now re-opens the
  deed WITH actions (the tile onclick passes withActions when it's your turn,
  phase act, and canBuy) — previously it always opened read-only, so the
  Buy/Auction options were unrecoverable once the card closed.
- Dice skins expanded from 3 to 6 (clay, gold, adinkra, jade, onyx, cowrie).
  Each skin is a full look via CSS vars set on #dice: --die1/--die2 (body
  gradient), --die-edge, --die-radius (edge roundness), --pip, and a texture
  overlay (.face::after: speckle / sheen / stamp). The gear-step picker shows a
  swatch previewing each skin.

## The 2026-11-29 round 11 (watchable AI turns, celebration + billing)
- Bug: when a driver rolled doubles it rolled again almost immediately — the
  user never saw the throw, the walk, or the purchase/bill. Root cause: pumpAI
  scheduled the next aiStep on a fixed 750ms timer, ignoring the animation
  gate, so on a doubles chain the next roll fired before the dice settled and
  the piece landed.
- Fix: pumpAI now waits for max(blockUntil, animHold, lastDiceAt + 1900) before
  each AI step — the dice settle (1.9s), the piece walks, and any landing action
  (buy / bill / card) plays out first. lastDiceAt+1900 also covers a roll that
  doesn't move the piece (failing to leave the jam), so dice animations never
  overlap. The AI also holds to show a drawn card (animHold) before resolving.
- animHold: a new gate timestamp bumped by flash (purchase), shake (billing),
  glow (GO) and the AI card fly, so the AI lets each animation finish.
- Celebration + billing visuals: a purchase fires a gold ring burst + rising 🎉
  on the tile; every balance change now floats its amount (+₦ green / −₦ red)
  over the player row, so a charge or payment is unmistakable.
- Test hook window.__rollTimes records each throw; a pacing test forces doubles
  and asserts consecutive rolls are spaced by at least the settle window.

## The 2026-11-29 round 12 (two-tier content, object-store paths, board room drill-down)
- Content is now tiered: `content/shared.json` (text + phrase pools for every
  board) and `content/states/<id>.json` (one board's overrides + its own
  lines). Resolution is state > shared > board defaults, per field, in
  `content.js` (DOM-free, tested). Tiles key by label (unique within a board —
  the frozen REFERENCE structure keeps them stable); cards key by `id`, which
  is now enforced unique (the duplicate `chance-hub-double` became
  `chance-hub-double-2`).
- Phrase pools are live: `event.<sfx-label>` lines print in the log beside the
  sound, `card.<deck>.flavor` under a drawn card, `toast.<name>` for toasts.
  State pool wins, shared is the fallback, none is silence — never throws.
- `paths.js` owns every content/asset URL; the whole content/ + audio/ +
  images/ tree is static and can be uploaded to an object store verbatim
  (`window.__ASSET_BASE__`). Audio and image manifests split per scope too.
- Board room rebuilt as drill-down + popup: scope (Shared / state) → section →
  item → modal, hash-routed (back button works), per-item saves, tier badges
  computed with the same resolver the game uses. Registry-driven — no more
  hardcoded Lagos (BOARD_META carries colours/group names per board).
- save.py routes are allowlist regexes over the scope tree; delete unlinks and
  un-references only the matching scope's manifest.
- Verified: 360/360 sim games clean; new test/content.mjs 26/26 (precedence,
  pools, keying, paths); server smoke: all tier GETs 200, garbage JSON 400,
  uploads allowlisted, delete strips refs from the right manifest only.

## The 2026-11-30 round (canonical card decks, two CDA editions)
- The user supplied the complete American card inventory (16 Chance, 16
  Community Chest 2008–2021, 16 Community Chest 2021+) and asked for it to be
  saved as the mapping reference — and for the original cards NOT to live in
  the localized boards. Saved to `boards/CARDS-REFERENCE.md`: every slot, its
  original text, its engine effect, and the Lagos card id that maps to it.
  Board files now carry localized cards only — card `ref` removed from
  lagos.js, the card event, the card fly/dialog and the board room (tiles
  keep their `ref`; that mapping feature was not part of the request).
- Decks rebuilt to the canonical inventories exactly, 16/16/16, in slot
  order. Fixed wrong amounts (sale of stock 150→50, school fees 150→50,
  birthday 50→10 each, speeding fine 50→15); moved building loan to Chance
  (it is a Chance card); dropped the historical one-offs the standard decks
  never had (poor tax, boardwalk maintenance, inflation compensation, grand
  opera); added the missing slots (take a trip to the hub, chairman of the
  board, income tax refund).
- Two CDA editions ship, per the user's "have both, newer default": `chest`
  is the 2021+ deck (default), `chestClassic` the 2008–2021 deck, selectable
  with `?chest=classic`. content.js merges and admin.js edits all three
  decks; card ids are now unique across a board's decks (one flat
  content/audio namespace); the lagos audio manifest was regenerated.
- Verified: content.mjs passes with new 16/16/16 + no-card-ref + cross-deck
  id checks; sim alternates both CDA editions — 120/120 games clean.

## The 2026-11-30 round 2 (rules completeness + one action per animation)
- Full rules audit against the official game. Four gaps found and closed:
  - **Get Out of Jail Free cards are now kept** (`jailCards`) when drawn
    outside the jam, played later instead of paying — with a 🃏 badge on the
    holder, a "Play Get Out Free card" button in the jam, and the AI using
    them before paying. The two card texts carry the keep clause.
  - **The bank's building supply is real**: 32 houses / 12 hotels, shown in
    the top bar. Building waits when they run out; a hotel only breaks back
    into 4 houses if the bank has them; supply returns on sell, bankruptcy
    and trade. Locked build/sell buttons say exactly why.
  - **Doubles that get you out of jail no longer grant an extra roll** and
    don't count toward the three-doubles trip (official rule).
  - **Auction bidding opens at the player next to the one who passed**
    (was starting at seat 0).
- Pacing audit ("never act before the animation completes"): two violations
  fixed — aiStep took many actions per call (buy + trade + a 40-build spree +
  end turn all before one frame), now it takes exactly ONE decision per call
  so the UI's gate (dice settle → walk → banner → coin) plays between every
  buy, build, bid and trade; and clicking the dice bypassed the blockUntil
  gate, letting a human re-roll while the piece was still walking.
- Also: forced liquidation now flies coins like every other money movement
  (it silently mutated balances before), and a declined trade offer gets a
  banner instead of being a silent sfx.
- Documented simplifications (deliberate, not bugs): mortgaged areas stay
  mortgaged when they change hands at bankruptcy (the 10% is charged on
  redeeming); the utility card pays 10× the dice just rolled, not a fresh
  roll; auctions use a fixed min-bid/increment; trades are property-for-
  property with no cash or card consideration; building/mortgaging is open
  any time on your own turn, not between turns.
- Verified: sim adds supply-conservation invariants (bank+board = 32/12 at
  every game end) — 360/360 games clean across both CDA editions.

## The 2026-12-01 round (no cue ahead of the walk)
- User spotted it: the GO salary was given before the piece reached Start.
  Root cause: the engine emits salary/tax/rent cues synchronously BEFORE the
  move event sets blockUntil — only the coin waited (via its tick-0 read);
  the glow, shake, banner and sound played at the roll.
- Fixed in the UI, not the engine: an onArrive() helper defers glow/shake/sfx
  to the piece's arrival (tick-0 read, same pattern as the coin), and the
  action feed now holds its queue until blockUntil — so every landing cue,
  including the Start salary, plays at the tile, never at the roll. feedEnd()
  (the AI gate) accounts for the hold.
- Verified: 360/360 sim games still clean; ui.js syntax-checked.

## The 2026-12-01 round 2 (provably fair dice)
- User asked to ensure the dice are very randomized, each die separately.
  The two dice were already separate Math.random() calls; upgraded so each
  die is now an independent draw from the platform CSPRNG
  (crypto.getRandomValues) with rejection sampling — bytes 252–255 are
  redrawn so all six faces stay exactly 1/6 (no modulo bias); Math.random
  remains only as a no-crypto fallback. roll() calls rollDie() twice.
- New test/dice.mjs: deterministic stubbed-crypto checks (separate draws per
  die, rejection, byte boundaries, Game.roll wiring) plus statistical bounds
  over 300k rolls — per-face uniformity, doubles ≈ 1/6, mean 3.5, zero
  correlation between the dice. All green; sim and content suites clean.

## The 2026-12-01 overhaul (animation timeline, mobile, rules, money, banter, audio)
The user asked for one big round: animation everywhere with **the animation
finishing before the transaction appears**, every Monopoly rule covered, a
properly mobile-optimised layout modelled on the good Monopoly phone apps,
money as a **ratio of the GO salary rounded to ₦50,000**, Nigerian slang and
meme banter on the cards with **identical effects**, and audio hooks for the
clips they plan to record. Three decisions they made up front: keep GO at
**₦10m**, use **archetypes not real people** on the cards (agbero, Mama Put,
the Lekki landlord, the gateman — no likeness risk, no stale memes), and work
in **phases with a check-in after each**. Eight phases landed:

### Phase 1 — view.js, the presentation layer
The root cause of "what just happened?" was structural: engine.js mutates and
emits synchronously inside one call stack, so a roll finished dice → move →
rent → state before a pixel moved. Rendering from the live Game showed the
result and never the deal. Now the UI never reads the live Game for anything
it displays — it reads a **snapshot**, and snapshots are applied by a
**Timeline of beats**. A beat owns one animation plus the snapshot that
becomes true when that animation ends; beats play strictly one at a time in
emission order. The four ad-hoc gates (`blockUntil`, `animHold`, `lastDiceAt`,
`feedEnd`) collapsed into `timeline.idle()`, and `pumpAI` became
`timeline.onIdle` — the AI literally cannot act mid-animation any more.

### Phase 2 — a beat for every deal, and a speed knob
Beats and keyframes for rent, buy, build/hotel, mortgage/redeem, jail,
the bankruptcy cascade, the trade swap and the GO salary. Durations live in
one `BEAT` table in view.js. A persisted **animation speed** control
(Normal / Quick / Instant = ×1 / ×0.5 / ×0.12) scales both the timeline and
the CSS through the `--fx` custom property: one knob hurries the whole game
and **nothing is ever skipped**. Respects `prefers-reduced-motion` on first
run.

### Phase 3 — mobile-first layout
Modelled on how the good Monopoly phone apps lay out: the board owns the
screen, everything else is a sheet. `viewport-fit=cover`, safe-area insets,
`100dvh` with a `100vh` fallback. Under 720px the three-column desktop grid
becomes a column: a scrolling **driver strip**, the full-width board, a live
**log ticker** filling the slack, the dice and actions in thumb reach, and a
four-tab bottom bar opening **Areas** and **Log** as bottom sheets (flick down
or tap the scrim to dismiss). Every dialog becomes a bottom sheet. Tap targets
are ≥44px everywhere except the board tiles themselves, which are the board.
A separate landscape block (`max-height: 520px`) puts the board left and a
rail right. Desktop above 1180px is untouched. Verified at 390×844, 430×932,
844×390, 932×430, 768/834/1000px tablets and 1440×900.

### Phase 4 — the last rules gaps
- A **Go To Jail card ends the turn** and cancels any doubles re-roll.
- **Bankruptcy to the bank auctions the properties** instead of parking them:
  they queue, the auctions run one after another, and the turn counter holds
  open until the hammer has fallen on all of them.
- **Mortgaged areas changing hands charge the bank's 10%** — on bankruptcy
  transfers and on both sides of a trade.
- **Trades carry cash and Get Out of Jail Free cards**, not just property.
Two real bugs surfaced doing it: `proposeTrade` had its valuation **inverted**
(it accepted only deals that lost the receiver value, and the decline message
said the opposite — fixing it cut average game length from 345 turns to ~190
and sudden death from 15% to 3%), and `payJail()` could bankrupt a player
without ending the turn. The rules that *look* like gaps and are not — Free
Parking pays nothing, income tax is the flat printed amount, you may build and
trade while in jail, mortgaged areas collect no rent, jail doubles earn no
second roll, the 32 houses and 12 hotels are finite — are now documented at
the top of engine.js so nobody "fixes" them. `test/rules.mjs` pins all of it
in 38 checks.

### Phase 5 — money.js, one anchor
The requirement was "every amount a ratio of the GO salary, rounded to the
nearest ₦50,000". At **GO = ₦10m** that is already exact: 200 units × ₦50,000,
so every one of the 218 amounts in the game is a whole number of units and
therefore an exact ₦50,000 multiple, with **zero rounding drift**. `money.js`
is now the single place that says so (`GO_UNITS`, `GO_NAIRA`, `STEP`, `SCALE`,
`naira()`, `ratioToGo()`, `fmt()`); engine.js re-exports from it. `test/money.mjs`
freezes the printed deed table and proves the step and the ratios — and
immediately caught three rent rows in `boards/lagos.js` that had drifted from
the real title deeds (Igbogbo/Mediterranean, Ajah/North Carolina,
Lekki/Pennsylvania), now corrected against the Hasbro table.

### Phase 6 — archetype banter on every card
All 48 card texts rewritten as Nigerian scenes with **byte-identical ids and
effects** — the agbero hanging off the danfo door, gen fuel finishing, the
gateman swearing under oath, the Christmas ajo maturing, aso-ebi costing more
than the prize. Archetypes only, no real names. `test/cards.mjs` freezes every
slot, id and effect and checks the writing: every ₦ figure in a text equals a
figure the card actually moves and vice versa, no `$` amounts, no shouting.
The phrase pools grew to 73: 29 generic `event.<label>` pools plus the two
card-flavour pools in the shared tier, and 56 arrive/rent pools in the Lagos
tier — place-specific, so Oke-Afa jokes about rain and Banana Island about the
gate.

### Phase 7 — the audio layer
Every moment the game can narrate now emits a label, including the 16 added by
this overhaul (`dice`, `land-go`, `park`, `jail-visit`, `jail-card`, `sell`,
`forced-sell`, `mortgage`, `forced-mortgage`, `redeem`, `interest`, `bid`,
`bid-pass`, `sold`, `nobid`, `bank-auction`). **172 labels** in all: 30 events
+ 38 token cues in the shared tier, 56 arrive/rent + 48 cards in the Lagos
tier. The manifests are generated from the labels the code really emits
(`node test/manifests.mjs --write`) and checked by the suite, so a moment can
never be silently unrecordable and a recorded file can never go stale.
Playback moved onto the beat timeline: **one voice at a time** (a new cue cuts
the one still playing) and the beat **holds for the clip's length** once
audio.js has learned it, capped at 2.4s — so a spoken line finishes before the
next thing happens. With no files recorded the hold is 0 and the game runs
exactly as before. `audio/README.md` is now a per-label recording checklist
with the cue, the moment and a tick box for each. Verified in Chromium with a
probe clip: the length is learned, a second cue takes the channel, mute kills
the hold.

### Phase 8 — docs and the verification sweep
README, PLAN and CHECKLIST updated; every suite green (`cards`, `content`,
`dice`, `manifests`, `money`, `rules`, `sim` 360/360, `timeline`) plus the
out-of-repo jsdom smoke and reveal suites and the mobile screenshot sweep.

## Needs your input (updated)
- **Audio is wired but silent** — 172 labels, 0 files. The checklist in
  `audio/README.md` is ready to record against; upload through the board room.
- Pass & play replaced fake online for matched players — confirm this framing,
  or green-light a real websocket server for true multiplayer.
- AI personality is one size (aggressive buyer/builder). Want timid/aggressive
  driver presets to pick from?
- Cash and jail cards now ride in trades (the old "needs your input" item
  below is answered); whole-group and multi-area offers are still not built.
