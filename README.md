# Nigerian Monopoly

A localized Monopoly where one board = one city. Serve it with `save.py` so
scores persist next to the game:

    python3 save.py 8123

Then open http://localhost:8123. (ES modules need the server — opening the
file directly won't load the code.)

## What changed in the 2026-12-01 overhaul

**You now see the deal before you see the result.** The UI stopped reading the
live game: it renders a snapshot, and snapshots are applied by a timeline of
beats where each beat owns one animation and the state that becomes true when
that animation finishes (`view.js`). Dice settle → piece walks → tile shakes →
coin flies → *then* the balance drops. Everything is animated, including every
computer driver's turn, and an **animation speed** control (Normal / Quick /
Instant) hurries it without skipping anything.

**It is a phone game now.** Under 720px the board owns the screen: a driver
strip, the full-width board, a live log ticker, dice and actions in thumb
reach, and a bottom tab bar that opens your areas and the log as sheets.
Dialogs are bottom sheets, tap targets are ≥44px, safe areas and `dvh` are
respected, landscape has its own layout. Desktop is unchanged.

**The rules are complete.** A Go To Jail card ends the turn, bankruptcy to the
bank auctions the properties, mortgaged areas changing hands pay the bank's
10%, and trades carry cash and Get Out of Jail Free cards. Two real bugs fell
out of the audit — trade valuation was inverted, and a jail-fee bankruptcy
could hang the turn.

**The money question is settled exactly.** GO = ₦10m = 200 units of ₦50,000,
so every one of the 218 amounts in the game is already a precise ratio of the
salary on a clean ₦50,000 step — no approximation anywhere (`money.js`,
`test/money.mjs`).

**All 48 cards are Nigerian scenes** — the agbero on the danfo door, gen fuel
finishing, the gateman swearing under oath, the Christmas ajo maturing — with
byte-identical effects, plus 73 phrase pools of banter in the log. And every
moment that can be narrated now carries an audio label: **172 of them**,
generated from the code, checked by a test, waiting for clips.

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

## Money — the standard Monopoly table, read in naira

Amounts follow the **standard Monopoly table exactly**, then read as naira at
1 unit = ₦50,000 (GO salary 200 units = ₦10m), so every price, rent, house
cost, tax, jail fee and card amount is at once an exact ratio of the GO salary
and a clean multiple of ₦50,000 — **no approximation anywhere**. `money.js`
owns that anchor (`GO_NAIRA`, `STEP`, `naira()`, `ratioToGo()`, `fmt()`) and
`test/money.mjs` freezes the printed deed table and proves all 218 amounts
land on the step. Properties cost ₦3m–₦20m; house costs are the standard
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
Only the messaging is localized, and it is written as **Nigerian scenes with
archetypes rather than real people** — the agbero hanging off the danfo door
is Advance to the Nearest Railroad, the gateman swearing under oath is Go To
Jail, gen fuel finishing is the $25-a-house repairs, the Christmas ajo
maturing is the $100 collection. No names, so nothing goes stale and nobody's
likeness is used. `test/cards.mjs` freezes every id, slot and effect and
checks the writing — every ₦ figure in a card's text has to equal a figure
that card actually moves. The slot-by-slot mapping and the original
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
  trade and pay rent on their own. The crew is drawn fresh from a pool of
  12 names every game, and every driver is tagged **COM** wherever it's
  named — strip, turn chip, intro and trophy screen.
- **Pass & play** — 2–4 people on one device. Each seat sets itself up
  first (name + token, taken tokens locked), then the game hands over with
  a "pass the device" screen at each turn.
- **Find players on this server** — a 20-second countdown against the pool in
  `pool.json`; matched players join a pass & play table. Entries older than
  5 minutes are pruned.

Then a short transition sweeps in — the board name, your token, the drivers —
and the board is revealed. (18 tokens to choose from: okokari, danfo, keke,
voyage bus, port ferry, chopper, goat, rooster, talking drum, beaded crown,
briefcase, clay pot, parrot, chief's scales, kerosene lamp, tent show, coin,
cooler.)

## Audio banter

Every moment the game can narrate has a **standardized label** —
`property-pink-1-rent`, `chance-go-jail`, `hub-2-arrive`, `interest`, `sold`,
`win`, `bust`… **172 labels**: 30 game events and 38 token cues in the shared
tier (`audio/shared/manifest.json`), 56 arrive/rent moments and 48 cards in
the Lagos tier (`audio/states/lagos/manifest.json`); files sit beside their
manifest. The game checks the board's manifest first, then shared. **No file,
no sound — it never breaks**, and nothing is recorded yet, so the game ships
silent. The 🔊 button mutes and remembers it.

In play a cue is a beat like any other: **one voice at a time** (a new cue
stops the one still playing) and the timeline **holds the screen for the
clip's length** once it has learned it, capped at 2.4s — so a spoken line
finishes before the next thing happens. Keep clips short: 1–3s for banter,
under a second for effects.

The manifests *are* the recording checklist, and they are generated from the
labels the code really emits:

    node test/manifests.mjs          # nothing missing, nothing stale
    node test/manifests.mjs --write  # rewrite, keeping recorded files

`audio/README.md` is that checklist in full — every label, the moment it fires
and a tick box. You don't have to edit manifests by hand either: the board
room (`admin.html`) uploads the file and wires the label for you.

## Phrase pools — slang and jokes that play

The same label namespace also carries **text**: each tier can hold pools of
pidgin lines under `event.<label>` (shown in the log beside the sound),
`card.chance.flavor` / `card.chest.flavor` (a line under the drawn card) and
`toast.<name>`. A state pool wins over the shared pool; no pool, no line.
Managed in the board room, resolved by the same `content.js` the game uses.

**73 pools ship filled.** The shared tier covers 29 generic moments — passing
Start, the jam, tax, building, the hammer falling, the bank's ten percent —
and the Lagos tier covers arriving at and paying rent on all 28 areas, so the
jokes are place-specific: Oke-Afa is "fairly decent, until it rains", Banana
Island asks whether the gate will even let you in. `test/content.mjs` checks
every pool key against the labels the engine emits, so a typo can't sit there
silently never firing.

## The board room (management backend)

Open **http://localhost:8123/admin.html** while `save.py` is running. It is a
drill-down: pick a **scope** (🌍 Shared — content for every board — or a
state), then a **section** (the board's own name, a colour group, the Chance
deck, the CDA deck, hubs & bills, phrase pools, tokens…), then an **item** —
edits open in a popup, browser-back works, and every row shows the *original
Monopoly* reference beside your version plus a badge saying which tier
currently wins (state → shared → built-in, exactly how the game resolves it).

- **Text** — rename any tile, rewrite any card, per scope. A state edit
  overrides the shared one; "Revert" drops back down a tier.
- **Board identity** — rename the city itself (name + blurb): the pickers,
  the intro sweep, the log and matchmaking all read the override. Renaming
  the jail tile renames the prison in the engine's messages too.
- **Tokens & items** — rename any of the 18 pieces (the emoji stays the
  token's identity — only the name shown beside it changes), plus move/stop
  sounds per piece.
- **Sounds** — upload/delete per label; the right tier's manifest updates
  itself, and every uploaded clip has a **▶ button to audition it** in place.
- **Photos** — tile photos upload to the state scope and show greyed on the
  property card in the game.
- **Phrase pools** — one line per row, with the shared fallback shown.
- **Export all** — one button downloads every text edit, sound manifest and
  image map as a single JSON — a backup, or a content tree to drop on a
  fresh deploy.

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
When a driver goes bankrupt owing **the bank**, everything they owned goes
**straight back under the hammer**, one area after another, and the turn does
not move on until the last one is settled.
Nothing asks you before the piece has actually landed — prompts and cards wait
for the glide to finish, and clicking the dice mid-walk does nothing. **No cue
runs ahead of the walk either**: the Start salary glow, the rent shake, their
banners and sounds all wait for the piece to arrive, so money is never seen to
be given or taken before the piece reaches the tile it belongs to. Against
the computer the same gate holds: **a driver takes exactly one action per
animation** — dice settle, piece walks, banner plays, coin lands — only then
the next buy, build or bid. You can follow every step as it happens.

## On a phone

Under 720px the board owns the screen, the way the good Monopoly phone apps
do it. A **driver strip** scrolls across the top, the **board is full width**,
a **live ticker** of the log fills whatever space is left, and the dice and
action buttons sit in thumb reach at the bottom. A four-tab bar opens **your
areas** and the **full log** as bottom sheets — flick one down or tap outside
to dismiss. Every dialog (deed, manage, trade, rules, leaderboard) becomes a
bottom sheet with full-width buttons. Tap targets are at least 44px
everywhere except the board tiles themselves, which are the board. Safe-area
insets, `dvh` sizing and `viewport-fit=cover` mean the browser chrome and the
home indicator never cover anything, and landscape gets its own layout — board
left, drivers and controls in a rail on the right. Above 1180px the desktop
three-column layout is exactly as it was.

## Speed

The **⏱️ button** cycles the animation speed — Normal, Quick, Instant — and
remembers it. It scales the whole timeline and every CSS transition through
one variable, so the game hurries without **ever skipping a step**: you still
see the dice settle, the piece walk and the coin land, just faster. First run
picks Instant automatically if your system asks for reduced motion.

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

Trade offers one of your areas for one of another driver's, and you can
**sweeten it with cash or a Get Out of Jail Free card** — add money to close a
value gap, or ask for money on top of the area. The other driver weighs
printed prices *and* whether the area completes a colour group for it, then
accepts or declines — and the offer, accepted or refused, plays as a visible
banner, never a silent event. Houses on traded areas come back to the bank at
half price; a mortgaged area arriving in the deal costs its new owner the
bank's 10%. Computer drivers propose trades to complete their own groups and
will put cash in to make the numbers work.

## Leaderboard

Per board and per match size (2/3/4 drivers): the best scores of the last 5
games, the all-time best, games played, and lifetime asset accumulations.
Score = cash + printed value of owned properties + house costs − mortgage debt.
Stored in `scores.json` next to the game; `save.py` writes it when the page
posts. Falls back to browser storage without the server.

## Game length

A game past 1200 turns ends with sudden death: the driver owning the most of
the board wins. The AI trades to complete groups, which is what real Monopoly
speed-up rules lean on too — in simulation games now finish in ~190 turns and
only ~3% need the cap.

## The game is plain files, no framework

    index.html          entry — layout, dialogs, one module script tag
    admin.html          the board room: drill-down management, popup editors
    admin.js            board room logic (talks to save.py's admin endpoints)
    style.css           the look: dark chrome, felt board, cream tiles
    engine.js           rules only: Game class, events, no DOM — testable in node
    view.js             the presentation layer: snapshot(game) + the beat Timeline
                        (no DOM, no engine import) — why the deal is always seen
                        before the result
    money.js            the naira anchor: GO = ₦10m = 200 units of ₦50,000
    ai.js               the computer drivers: buy, build, trade, jail choices
    ui.js               flow screens, rendering, dialogs, storage, matchmaking
    tokens.js           the 18 playable objects (shared by game + board room)
    paths.js            every content/asset URL in one place; __ASSET_BASE__
                        switches reads to an object store
    content.js          two-tier merge (state > shared > board defaults) for
                        tiles, cards, pools, board identity and token names,
                        image resolution — no DOM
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
    test/rules.mjs      headless: the rules the audit closed, pinned
    test/money.mjs      headless: the frozen deed table, the ₦50,000 step, GO ratios
    test/cards.mjs      headless: card effects frozen + the writing rules
    test/content.mjs    headless: tier precedence, keying, pools, paths
    test/manifests.mjs  headless: audio labels in sync with the code (--write regenerates)
    test/dice.mjs       headless: dice fairness — per-die uniformity, independence
    test/timeline.mjs   headless: beat ordering and durations

The engine talks to the UI through events (`log`, `dice`, `move`, `card`,
`action`, `transfer`, `glow`, `shake`, `flash`, `sfx`, `turn`, `state`,
`over`), so the rules run headless in node and
the UI never touches game state directly — it turns those events into beats
and renders the snapshot each beat releases. Cards are data (`{t, a}`), interpreted by the engine —
a new city is one data file like `boards/lagos.js`, registered in `BOARDS` —
following `boards/REFERENCE.md` exactly (structure never changes, only names).
