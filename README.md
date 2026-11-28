# Nigerian Monopoly

One file, no dependencies: `index.html`. Serve it with `save.py` so scores
persist next to the game:

    python3 save.py 8123

Then open http://localhost:8123. Opening the file directly also works; scores
then fall back to the browser's own storage.

## One board per state

Pick a city and the whole board is that city: its areas from cheap outskirts to
expensive crown, its airports, its utility bills, its common happenings on the
cards. Only the Lagos board is built so far.

## The Lagos board

| Tier | Areas |
|---|---|
| brown (cheapest) | Ikorodu, Oshodi |
| light blue | Isolo, Mafoluku, Okota |
| pink | Onipanu, Palm Grove, Ajeromi |
| orange | Agege, Mushin, Surulere |
| red | Ikeja, Gbagada, Adeniyi Estate |
| yellow | Apapa, Anifowose, Ilupeju |
| green | Lekki, Ajah |
| **dark blue (crown)** | **Ikoyi, Banana Island, Victoria Island CBD** |

The four stations are Lagos transport hubs — Murtala Muhammed Airport, Oshodi
Interchange, Lagos Port Complex, Tin Can Island Port: rent ₦1.25m / ₦2.5m /
₦5m / ₦10m by how many the owner holds. The utilities are the local bills —
Electric bill (IKEJA) and Water bill (borehole): rent is 4x the dice, 10x with
both. Jail is the traffic
jam; the tax spaces are visa paperwork and NIMASA. Chance and Cargo cards are
Lagos happenings — agbero strikes, generator fuel, okokari tips — carrying the
same effects as the real 16/17 decks.

## Money

GO salary is the reference: ₦10m = 200 units. Every property price is a ratio
of that salary, from 0.30× (₦3m, Ikorodu) to 2.00× (₦20m, Victoria Island CBD),
rounded to 50,000 steps — and every price on the board is unique, including
inside a colour group (the real game's two same-colour twins do not share a
price here). Rents keep the real table's shape (base, 1–4 houses, hotel) scaled
to each property's new price. House cost is half the printed price. GO salary
₦10m, starting cash ₦75m. Amounts display as ₦10.23m.

## How a game starts

A flow panel walks you through it: sign in (your name for the leaderboard) →
pick your state → choose your token (okokari, port ferry, news chopper…) and
your dice skin (clay, gold, adinkra) → solo against 1–3 drivers, or find a
table online. Online puts you in a pool of people searching for the same
board: a 20-second countdown with a bar, and at the end the game starts if
2 or more are at the table, up to 4. Token and dice stay changeable during
the countdown. The pool lives in `pool.json` next to the game (entries older
than 5 minutes are pruned).

## Board life

Tokens walk tile to tile, dice tumble on every roll — and you can roll by
tapping the dice in the middle of the board. Click any area and a card pops
open beside it: rent table, who holds it, houses. Chance and Cargo cards flip
open over the board. A tile that just took rent shakes; a bought area flashes;
passing Start glows. The colour bands on tiles are doubled-width for
legibility.

## Leaderboard

Per board and per match size (2/3/4 drivers): the best scores of the last 5
games, the all-time best, games played, and lifetime asset accumulations.
Score = cash + printed value of owned properties + house costs. Stored in
`scores.json` next to the game; `save.py` writes it when the page posts.

## Speed

A game that runs 1200 rolls ends with sudden death: the driver owning the most
of the board wins. Without such a rule, games where everyone buys can grind
forever — real Monopoly has speed-up rules for the same reason.

## The game is plain files, no framework

    index.html          entry — loads the files below
    style.css           the look
    engine.js           rules only: board walk, rent, cards, trading, sudden death
    ui.js               flow screens, rendering, leaderboard, matchmaking
    boards/lagos.js     the Lagos board: names, prices, rents, cards

Each flow step (sign in → state → token/dice → solo or online) is its own
centered screen; the board only appears when a game starts. A "Your areas"
panel lists everything you own with the rent it pays now.

## Trading

Trade offers one of your areas for one of another driver's. The other driver
weighs the printed prices and accepts or declines; houses on traded areas come
back. A new city is one file like `boards/lagos.js`, registered in `BOARDS`.
