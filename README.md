# Nigerian Monopoly

A localized Monopoly where one board = one city. Serve it with `save.py` so
scores persist next to the game:

    python3 save.py 8123

Then open http://localhost:8123. (ES modules need the server — opening the
file directly won't load the code.)

## What changed in the 2026-11-28 overhaul

The game now actually plays: **computer drivers take their own turns** (the old
"solo vs drivers" had no AI — you played every seat by hand), and the rules got
the missing Monopoly core: **mortgage/redeem, build or sell on any area you own
during your turn, even-build and even-sell, automatic liquidation before
bankruptcy, property transfer to the creditor, three doubles to jail, and a
single GO salary** (landing on Start used to pay twice). The UI is rebuilt:
responsive three-column layout, a real board look (cream tiles on felt, colour
bands on the inner edge), proper dialogs, keyboard and screen-reader support.
"Find a table online" is now honest — matched players share one device as a
pass & play table; true networked play needs a real server (see PLAN).

## One board per state

Pick a city and the whole board is that city: its areas from cheap outskirts to
expensive crown, its airports, its utility bills, its common happenings on the
cards. Only the Lagos board is built so far.

## The Lagos board

The board copies the **original 40-tile structure exactly** — group sizes
2/3/3/3/3/3/3/2, no group crossing a corner (see `boards/REFERENCE.md`, the
master spec every city board follows). Each colour group is **one real Lagos
axis**, every area genuinely sits along that axis, and the tiers ascend in the
order the axes' real land values do — you can judge "that axis is pricier"
from life, and within an axis the cheaper area comes first:

| Tier | Axis | Areas (cheap → dear) |
|---|---|---|
| brown (cheapest) | Ikorodu axis | Igbogbo, Agric |
| light blue | Mushin axis | Onipanu, Mushin, Oke-Afa |
| pink | Isolo axis | Isolo, Mafoluku, Okota |
| orange | Surulere axis | Ajeromi, Palm Grove, Surulere |
| red | Apapa axis | Festac Town, Apapa, Amuwo-Odofin |
| yellow | Ikeja axis | Ilupeju, Anifowose, Ikeja |
| green | Lekki–Epe axis | Sangotedo, Ajah, Lekki |
| **dark blue (crown)** | **Victoria Island axis** | **Ikoyi, Banana Island** |

The four stations are Lagos transport hubs — Murtala Muhammed Airport, Oshodi
Interchange, Lagos Port Complex, Tin Can Island Port: rent ₦1.25m / ₦2.5m /
₦5m / ₦10m by how many the owner holds. The utilities are the local bills —
Electric bill (IKEJA) and Water bill (borehole): rent is 4x the dice, 10x with
both. Jail is **Kirikiri** — Lagos's real prison; the tax spaces are income
tax and NIMASA. Outside the tiles each colour group carries its own axis
strip, in the group's colour: Ikorodu, Mushin, Isolo, Surulere, Apapa, Ikeja,
Lekki–Epe, Victoria Island.
Chance and CDA cards are Lagos happenings — danfo detours, generator fuel,
street parties — carrying the same effects as the real decks, one-for-one.
**CDA** (the
Community Development Association — the local community's meeting, where dues
and levies move) is the localized **Community Chest**. On the board, Chance
tiles carry a bold **question mark** and CDA tiles a **carry bag** (the
"Ghana-must-go" sack — the chest's stand-in); both are just art and can be
replaced with an uploaded photo in the board room.

## Money — the standard Monopoly table

Amounts follow the **standard Monopoly table exactly**, then read as naira at
1 unit = ₦50,000 (GO salary 200 units = ₦10m), so every price, rent, house
cost, tax, jail fee and card amount is already a clean multiple of ₦50,000 —
no approximation. Properties cost ₦3m–₦20m; house costs are the standard
per-group ladder (₦2.5m/₦5m/₦7.5m/₦10m by tier, not half the price); income
tax ₦10m, luxury tax ₦5m, jail ₦2.5m, starting cash ₦75m. The dark-blue
crown uses Park Place ₦17.5m (Ikoyi) and Boardwalk ₦20m (Banana Island). Amounts display as ₦10.23m.

## Cards — real effects, Lagos words

Three canonical decks, each exactly 16 cards: **Chance**, the **CDA deck**
(the 2021+ Community Chest — the default played) and the **CDA classic deck**
(the 2008–2021 edition, played with `?chest=classic`). Every deck mirrors its
canonical counterpart **one-for-one in effect and amount** — bank dividend
₦2.5m, speeding fine ₦750k, generator fuel ₦1.25m/house (repairs $25),
street repairs ₦2m/house, birthday collections, bank error ₦10m, and so on.
Only the messaging is localized: "TSA seals the expressway" is Go To Jail;
"Okada express" is Advance to Go. The slot-by-slot mapping and the original
card text live in `boards/CARDS-REFERENCE.md` — board files carry localized
cards only, and `test/content.mjs` enforces the 16/16/16 shape. A **Get Out
of Jail Free** card drawn outside the jam is kept — a 🃏 badge rides beside
its holder's name until they play it instead of paying the fee.

## How a game starts

A four-step flow walks you through it (with a progress bar): sign in (your name
for the leaderboard) → pick your state → choose your token (okokari, port
ferry, news chopper…) and your dice skin (clay, gold, adinkra, jade, onyx,
cowrie — each its own colour, texture and edge roundness) → choose how to
play:

- **Solo vs drivers** — you against 1–3 computer drivers that buy, build,
  trade and pay rent on their own.
- **Pass & play** — 2–4 people on one device; the game hands over with a
  "pass the device" screen at each turn.
- **Find players on this server** — a 20-second countdown against the pool in
  `pool.json`; matched players join a pass & play table. Entries older than
  5 minutes are pruned.

Then a short transition sweeps in — the board name, your token, the drivers —
and the board is revealed. (18 tokens to choose from: okokari, danfo, keke,
voyage bus, port ferry, chopper, goat, rooster, talking drum, beaded crown,
briefcase, clay pot, parrot, chief's scales, kerosene lamp, tent show, coin,
cooler.)

## Audio banter

Every moment has a **standardized label** — `property-pink-1-rent`,
`chance-go-jail` (the "Entamot!" beat), `chance-poor-tax` (the "Yubi, yahu
abi?" agbero beat), `hub-2-arrive`, `win`, `bust`… Sounds live in two tiers:
`audio/shared/manifest.json` for board-agnostic labels (game events, tokens)
and `audio/states/<board>/manifest.json` for that board's tiles and cards;
files sit beside their manifest. The game checks the board's manifest first,
then shared. No file, no sound — it never breaks. The 🔊 button mutes and
remembers it. `audio/README.md` documents every label and which tile/card it
belongs to. You don't have to edit manifests by hand: the board room
(`admin.html`) uploads the file and wires the label for you.

## Phrase pools — slang and jokes that play

The same label namespace also carries **text**: each tier can hold pools of
pidgin lines under `event.<label>` (shown in the log beside the sound),
`card.chance.flavor` / `card.chest.flavor` (a line under the drawn card) and
`toast.<name>`. A state pool wins over the shared pool; no pool, no line.
So "Banana Island no be for everybody" can be a Lagos-only caption while the
generic "Oga has bought!" stays shared. Managed in the board room, resolved by
the same `content.js` the game uses.

## The board room (management backend)

Open **http://localhost:8123/admin.html** while `save.py` is running. It is a
drill-down: pick a **scope** (🌍 Shared — content for every board — or a
state), then a **section** (a colour group, the Chance deck, the CDA deck,
hubs & bills, phrase pools, token sounds…), then an **item** — edits open in
a popup, browser-back works, and every row shows the *original Monopoly*
reference beside your version plus a badge saying which tier currently wins
(state → shared → built-in, exactly how the game resolves it).

- **Text** — rename any tile, rewrite any card, per scope. A state edit
  overrides the shared one; "Revert" drops back down a tier.
- **Sounds** — upload/delete per label; the right tier's manifest updates
  itself.
- **Photos** — tile photos upload to the state scope and show greyed on the
  property card in the game.
- **Phrase pools** — one line per row, with the shared fallback shown.

Saves are per item and write only that item's tier file
(`POST /content/<scope>.json`, `/audio/<scope>/manifest.json`,
`/images/states/<board>.json`), raw uploads go to `POST /file?dir=…`
(allowlisted dirs, sanitized basenames, size-capped), and `POST /api/delete`
unlinks the file and un-references it from the right manifest only.

## Object-store ready

`paths.js` is the single owner of every content/asset URL; reads are plain
static GETs under `content/`, `audio/`, `images/`. To serve the game from an
object store, upload those three directories **verbatim** and set
`window.__ASSET_BASE__ = 'https://your-bucket/'` in the HTML before the
modules load. Only the admin's writes need a server.

## Landing, deeds and auctions

Land on an unowned area and its **title deed card opens right there** — colour
header, rent ladder, mortgage value, your two choices: **Buy** it, or **Send to
auction** — which asks first ("Put X up for auction?") so you can change your
mind and go back to buying. **The turn won't move on until you decide** — no
rolling again or ending the turn while the deed is open; click the area (or
**View the deed**) to bring the Buy/Auction card back if you stepped away.
Decline and the whole block bids — opening at the player **next to the one who
passed**, per the real rules — at half the price, up in
10% steps, highest bidder wins and pays (drivers bid up to ~60% of a fair
price, 85% when it completes a group). **You bid in your own auction too** —
pass on a dear area, then win it back cheap if the others are short of cash
(the panel nudges you when it's your call). No bids and the bank keeps it.
Nothing asks you before the piece has actually landed — prompts and cards wait
for the glide to finish, and clicking the dice mid-walk does nothing. **No cue
runs ahead of the walk either**: the Start salary glow, the rent shake, their
banners and sounds all wait for the piece to arrive, so money is never seen to
be given or taken before the piece reaches the tile it belongs to. Against
the computer the same gate holds: **a driver takes exactly one action per
animation** — dice settle, piece walks, banner plays, coin lands — only then
the next buy, build or bid. You can follow every step as it happens.

## Board life

Tokens are big and **glide slowly tile to tile** (traffic-jam trips blink
across). The dice are **real 3D cubes** with bold, deeply-set pips, and **six
skins** — clay, gold, adinkra, jade, onyx, cowrie — each with its own body
colour, surface texture (speckle, sheen or stamp) and edge roundness, previewed
on the picker. A roll tumbles them through two extra
turns and settles with the thrown value facing you, with a throw-and-bounce;
tap them or press Enter. **The throws are genuinely fair**: each die is drawn
separately from the platform CSPRNG (`crypto.getRandomValues`) with rejection
sampling, so no face is favored and one die never influences the other —
`test/dice.mjs` proves uniformity, the 1-in-6 doubles rate and zero
correlation between the dice. The board centre
carries the city wordmark and engraved rings on felt. Click any area and a
real property card opens: colour header, rent ladder line by line, house cost,
group note — plus the area's **photo** if you uploaded one in the board room
(greyed like an old land deed), and a dimmed line naming the **original
Monopoly tile** it stands for. Chance and CDA cards wait until your piece
lands, then **deal up and stay** until you tap to accept — only then does the
effect apply. **Every driver's turn plays out so you can watch it** — the dice
settle, the piece walks, then the deal lands: a **purchase bursts with a gold
ring and a rising 🎉**, a **charge shakes the tile** and the payer's balance
floats a red **−₦** (a gain floats a green **+₦**), passing Start glows. The
computer never rolls its next dice until the current throw, walk and transaction
have finished — even on a doubles chain. Mortgaged areas look drained with an M.
Winning opens a trophy screen with turning gold rays. Colour bands sit flush
against each tile's inner edge, full width, like the real board.

## Managing areas — the side dock

Turn-wide actions live in a **dock on the side of the screen**, not the centre,
because they aren't tied to where you landed: **Manage areas** and **Make an
offer** show up whenever it's your turn and there's something to do, and hide
otherwise. **Manage areas** opens a sheet over every area you own: build (even
across the group), sell a house (even back), mortgage, redeem — anywhere on the
board, not just where you stand, and **any time on your turn, even before you
roll**, so you can mortgage or sell to raise money when you need it. Short on
rent? The game sells houses and mortgages for you, in that order, before you go
under; what's left transfers to the driver you owe. The bank's building supply
is real — **32 houses and 12 hotels**, counted live in the top bar: when the
houses run out, building waits for one to come back, and a hotel only breaks
into four houses if the bank actually has them. Locked buttons always say why.

## Trading

Trade offers one of your areas for one of another driver's. The other driver
weighs printed prices *and* whether the area completes a colour group for it,
then accepts or declines — and the offer, accepted or refused, plays as a
visible banner, never a silent event. Houses on traded areas come back to the
bank at half price. Computer drivers also propose trades to complete their own
groups.

## Leaderboard

Per board and per match size (2/3/4 drivers): the best scores of the last 5
games, the all-time best, games played, and lifetime asset accumulations.
Score = cash + printed value of owned properties + house costs − mortgage debt.
Stored in `scores.json` next to the game; `save.py` writes it when the page
posts. Falls back to browser storage without the server.

## Speed

A game past 1200 turns ends with sudden death: the driver owning the most of
the board wins. The AI trades to complete groups, which is what real Monopoly
speed-up rules lean on too — in simulation only ~12% of games need the cap.

## The game is plain files, no framework

    index.html          entry — layout, dialogs, one module script tag
    admin.html          the board room: drill-down management, popup editors
    admin.js            board room logic (talks to save.py's admin endpoints)
    style.css           the look: dark chrome, felt board, cream tiles
    engine.js           rules only: Game class, events, no DOM — testable in node
    ai.js               the computer drivers: buy, build, trade, jail choices
    ui.js               flow screens, rendering, dialogs, storage, matchmaking
    tokens.js           the 18 playable objects (shared by game + board room)
    paths.js            every content/asset URL in one place; __ASSET_BASE__
                        switches reads to an object store
    content.js          two-tier merge (state > shared > board defaults),
                        phrase-pool resolution, image resolution — no DOM
    boards/REFERENCE.md the master 40-tile spec every city board copies
    boards/CARDS-REFERENCE.md the canonical 16/16/16 card decks — the slot-by-slot
                        mapping reference; original card text lives nowhere else
    boards/index.js     board registry + BOARD_META (colours, group names)
    boards/lagos.js     the Lagos board: names, prices, rents, cards — every tile
                        carries `ref`, the ORIGINAL Monopoly text (cards carry none)
    content/shared.json         shared tier: pools + text for every board
    content/states/<id>.json    state tier: tile/card overrides + state pools
    audio/shared/…              event + token sounds, manifest beside files
    audio/states/<id>/…         that board's tile + card sounds
    images/states/<id>.json     which photo belongs to which tile label
    test/sim.mjs        headless: node test/sim.mjs — runs full games, checks rules
    test/content.mjs    headless: tier precedence, keying, pools, paths
    test/dice.mjs       headless: dice fairness — per-die uniformity, independence

The engine talks to the UI through events (`log`, `dice`, `card`, `move`,
`state`, `over`), so the rules run headless in node and the UI never touches
game state directly. Cards are data (`{t, a}`), interpreted by the engine —
a new city is one data file like `boards/lagos.js`, registered in `BOARDS` —
following `boards/REFERENCE.md` exactly (structure never changes, only names).
