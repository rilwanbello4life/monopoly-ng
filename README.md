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
Chance and CDA cards are Lagos happenings — agbero strikes, generator fuel,
okokari tips — carrying the same effects as the real 16/17 decks. **CDA** (the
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

The 16 Chance and 17 CDA decks mirror the real decks **one-for-one in
effect** — bank dividend ₦2.5m, agbero levy ₦750k (poor tax $15), generator
fuel ₦1.25m/house (repairs $25), street repairs ₦2m/house, birthday
collections, bank error ₦10m, and so on. Only the messaging is localized:
"TSA seals the expressway" is Go To Jail; "Okada express" is Advance to Go.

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
abi?" agbero beat), `hub-2-arrive`, `win`, `bust`… Drop sound files into
`audio/` and list them in `audio/manifest.json` under the label; the game
picks one at random each time. No file, no sound — it never breaks. The 🔊
button mutes and remembers it. `audio/README.md` documents all 137 labels and
which tile/card each one belongs to. You don't have to edit the manifest by
hand: the board room (`admin.html`) uploads the file and wires the label for
you.

## The board room (management backend)

Open **http://localhost:8123/admin.html** while `save.py` is running. Every
property, hub, bill, special tile, Chance card, CDA card and token is a row
you can manage:

- **Text** — rename any tile, rewrite any card. Each row shows the *original
  Monopoly* name and text beside your version, so every state board can be
  checked against the source. Edits save to `content.json` and the game merges
  them over the board data at start — the source files stay the untouched
  reference.
- **Sounds** — each row lists its label and its uploaded files; upload (any
  audio file) or delete right there. The manifest updates itself.
- **Photos** — properties, hubs and bills take an image; it shows greyed on
  the property card in the game. Stored in `images/` + `images.json`.

`save.py` serves it all: `POST /content.json`, `/images.json`,
`/audio/manifest.json`, raw uploads via `POST /file?dir=audio|images&name=…`
(basename-sanitized, size-capped) and `POST /api/delete` which unlinks the
file and un-references it from the manifests.

## Landing, deeds and auctions

Land on an unowned area and its **title deed card opens right there** — colour
header, rent ladder, mortgage value, your two choices: **Buy** it, or **Send to
auction** — which asks first ("Put X up for auction?") so you can change your
mind and go back to buying. **The turn won't move on until you decide** — no
rolling again or ending the turn while the deed is open; click the area (or
**View the deed**) to bring the Buy/Auction card back if you stepped away.
Decline and the whole block bids: open at half the price, up in
10% steps, highest bidder wins and pays (drivers bid up to ~60% of a fair
price, 85% when it completes a group). **You bid in your own auction too** —
pass on a dear area, then win it back cheap if the others are short of cash
(the panel nudges you when it's your call). No bids and the bank keeps it.
Nothing asks you before the piece has actually landed — prompts and cards wait
for the glide to finish.

## Board life

Tokens are big and **glide slowly tile to tile** (traffic-jam trips blink
across). The dice are **real 3D cubes** with bold, deeply-set pips, and **six
skins** — clay, gold, adinkra, jade, onyx, cowrie — each with its own body
colour, surface texture (speckle, sheen or stamp) and edge roundness, previewed
on the picker. A roll tumbles them through two extra
turns and settles with the thrown value facing you, with a throw-and-bounce;
tap them or press Enter. The board centre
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
under; what's left transfers to the driver you owe.

## Trading

Trade offers one of your areas for one of another driver's. The other driver
weighs printed prices *and* whether the area completes a colour group for it,
then accepts or declines. Houses on traded areas come back to the bank at half
price. Computer drivers also propose trades to complete their own groups.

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
    admin.html          the board room: edit cards/properties, upload sounds & photos
    admin.js            board room logic (talks to save.py's admin endpoints)
    style.css           the look: dark chrome, felt board, cream tiles
    engine.js           rules only: Game class, events, no DOM — testable in node
    ai.js               the computer drivers: buy, build, trade, jail choices
    ui.js               flow screens, rendering, dialogs, storage, matchmaking
    tokens.js           the 18 playable objects (shared by game + board room)
    boards/REFERENCE.md the master 40-tile spec every city board copies
    boards/lagos.js     the Lagos board: names, prices, rents, cards — every tile
                        and card carries `ref`, the ORIGINAL Monopoly text
    content.json        your text edits from the board room (merged over the board)
    images.json         which photo belongs to which tile label
    audio/manifest.json label → sound files, for the banter
    test/sim.mjs        headless: node test/sim.mjs — runs full games, checks rules

The engine talks to the UI through events (`log`, `dice`, `card`, `move`,
`state`, `over`), so the rules run headless in node and the UI never touches
game state directly. Cards are data (`{t, a}`), interpreted by the engine —
a new city is one data file like `boards/lagos.js`, registered in `BOARDS` —
following `boards/REFERENCE.md` exactly (structure never changes, only names).
