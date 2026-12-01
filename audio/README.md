# Audio banter — recording checklist

Every moment the game can narrate carries a **standardized label**. A label is
one row in a manifest and one line in a recording session. Nothing is recorded
yet: **0 of 172 labels have audio**, and the game is fully playable silent.

Sounds live in **two tiers**:

- `audio/shared/manifest.json` — board-agnostic labels: game events (`buy`,
  `win`, `pass-go`…) and token sounds. Files sit in `audio/shared/`.
- `audio/states/<board>/manifest.json` — that board's tile and card labels.
  Files sit in `audio/states/<board>/`.

`play()` checks the current board's manifest first, then shared. No file? That
moment is silent. The mute toggle (🔊 in the top bar) is remembered per browser.

Easiest way in: open **`/admin.html`** (the board room) while `save.py` runs —
every label has an upload/delete widget in the right scope and the manifest
updates itself.

## How a cue behaves in play

- **One voice at a time.** A new cue stops the one still playing. Two people
  talking over each other is noise, and the newest moment is the one being
  narrated.
- **The cue is a beat.** Playback sits on the same timeline as the animations
  (`view.js`), so once a clip's length is known the game holds the screen until
  the line finishes, then moves on. `audio.js` learns each clip's length the
  first time it plays and caps the hold at 2.4s — a cue punctuates a moment, it
  does not become the moment.
- **Silence costs nothing.** An unrecorded label holds for 0ms, so the game runs
  exactly as it does today until you add the file.

This is why clips should be **short**. 1–3s for banter, under 1s for effects.

## Recording notes

| | |
|---|---|
| Format | `.mp3` (best support), or `.ogg` / `.m4a` / `.wav` |
| Length | effects < 1s · banter 1–3s · nothing over 2.4s gets heard in full |
| Loudness | normalise to about -16 LUFS; the player sets volume to 0.85 |
| Variants | 2–4 per label, so repeats do not grate |
| Head/tail | trim hard — the cue has to land on the frame the action does |

File paths in a manifest are relative to that manifest's own folder:

```json
{
  "chance-go-jail": ["entamoto-1.mp3", "yubi-yahu-abi.mp3"],
  "property-blue-2-rent": ["banana-owambe.mp3"]
}
```

The same label namespace also drives **text pools** (`event.<label>` in
`content/*.json` → a slang line in the log). One label, one sound, one caption.

## Keeping the list honest

The manifests *are* this checklist, so they are generated from the labels the
code really emits:

```sh
node test/manifests.mjs          # check: nothing missing, nothing stale
node test/manifests.mjs --write  # rewrite both manifests, keeping recorded files
```

`--write` preserves every file list already recorded and warns if a label that
had files has disappeared from the code. `test/content.mjs` checks the text
pools against the same labels, so text and audio can never drift apart.

---

# The checklist

## Shared tier — game events (30)

Board-agnostic. Record these once and every city has a voice.

### Movement and the clock
| Label | Moment | ☐ |
|---|---|---|
| `dice` | the roll itself — the shake and the clatter | ☐ |
| `doubles` | same face twice, roll again | ☐ |
| `pass-go` | salary collected crossing Start | ☐ |
| `land-go` | landed exactly on Start | ☐ |
| `park` | resting on free parking | ☐ |

### Jail
| Label | Moment | ☐ |
|---|---|---|
| `go-jail` | sent to Kirikiri | ☐ |
| `jail-visit` | just visiting | ☐ |
| `jail-stuck` | tried for doubles and failed | ☐ |
| `jail-out` | released — doubles, paid, or a card | ☐ |
| `jail-card` | a Get Out of Jail Free card goes into your hand | ☐ |

### Money and areas
| Label | Moment | ☐ |
|---|---|---|
| `buy` | an area bought from the bank | ☐ |
| `tax` | a tax tile collects | ☐ |
| `build` | a house goes up | ☐ |
| `hotel` | the fifth house becomes a hotel | ☐ |
| `sell` | a house sold back, by choice | ☐ |
| `forced-sell` | a house sold to cover a debt | ☐ |
| `mortgage` | papers to the bank, by choice | ☐ |
| `forced-mortgage` | papers to the bank, under pressure | ☐ |
| `redeem` | mortgage paid off, area free again | ☐ |
| `interest` | the bank's 10% on a mortgage changing hands | ☐ |

### The hammer
| Label | Moment | ☐ |
|---|---|---|
| `auction` | an unbought area goes up | ☐ |
| `bank-auction` | an area a bankruptcy returned to the bank goes up | ☐ |
| `bid` | a bid is placed | ☐ |
| `bid-pass` | a driver passes | ☐ |
| `sold` | gavel down, somebody won it | ☐ |
| `nobid` | nobody bid, the bank keeps it | ☐ |

### Deals and endings
| Label | Moment | ☐ |
|---|---|---|
| `trade-accept` | an offer taken | ☐ |
| `trade-decline` | an offer refused | ☐ |
| `bust` | a driver goes bankrupt | ☐ |
| `win` | the last driver standing | ☐ |

## Shared tier — tokens (19 pieces × 2)

`token-<slug>-move` plays when the piece starts travelling,
`token-<slug>-stop` when it lands. Match the sound to how the piece moves —
engine pieces want engine sounds, the chopper a rotor whir, the goat a bleat.
Each token also has its own movement animation (`TOKANIM` in `tokens.js`).

| Label | Piece | ☐ |
|---|---|---|
| `token-okokari-*` | 🛵 Okokari | ☐ move ☐ stop |
| `token-ferry-*` | ⛴️ Port ferry | ☐ move ☐ stop |
| `token-chopper-*` | 🚁 News chopper | ☐ move ☐ stop |
| `token-goat-*` | 🐐 Market goat | ☐ move ☐ stop |
| `token-coin-*` | 🪙 Naira coin | ☐ move ☐ stop |
| `token-cooler-*` | 🧊 Cooler box | ☐ move ☐ stop |
| `token-danfo-*` | 🚕 Danfo | ☐ move ☐ stop |
| `token-keke-*` | 🛺 Keke Napep | ☐ move ☐ stop |
| `token-bus-*` | 🚌 Voyage bus | ☐ move ☐ stop |
| `token-rooster-*` | 🐓 Rooster | ☐ move ☐ stop |
| `token-drum-*` | 🥁 Talking drum | ☐ move ☐ stop |
| `token-crown-*` | 👑 Beaded crown | ☐ move ☐ stop |
| `token-briefcase-*` | 💼 Oga briefcase | ☐ move ☐ stop |
| `token-pot-*` | 🏺 Clay pot | ☐ move ☐ stop |
| `token-parrot-*` | 🦜 Parrot | ☐ move ☐ stop |
| `token-scales-*` | ⚖️ Chief's scales | ☐ move ☐ stop |
| `token-lamp-*` | 🪔 Kerosene lamp | ☐ move ☐ stop |
| `token-tent-*` | 🎪 Tent show | ☐ move ☐ stop |
| `token-default-*` | any piece with no slug of its own | ☐ move ☐ stop |

## Lagos tier — areas (28 × 2)

Two moments each: `<label>-arrive` when someone lands on it unowned (the "you
may buy it" beat) and `<label>-rent` when someone lands on it owned and pays.

Labels are assigned by **group and board order** (`assignLabels` in
`engine.js`) and are unique within one board — which is all they need to be,
since each board's manifest is its own file. Renaming a tile in
`boards/lagos.js` never breaks your audio.

| Label | Area | ☐ |
|---|---|---|
| `property-brown-1` | Igbogbo | ☐ arrive ☐ rent |
| `property-brown-2` | Agric | ☐ arrive ☐ rent |
| `hub-1` | Murtala Muhammed Airport | ☐ arrive ☐ rent |
| `property-light-1` | Onipanu | ☐ arrive ☐ rent |
| `property-light-2` | Mushin | ☐ arrive ☐ rent |
| `property-light-3` | Oke-Afa | ☐ arrive ☐ rent |
| `property-pink-1` | Isolo | ☐ arrive ☐ rent |
| `utility-1` | Electric bill (IKEJA) | ☐ arrive ☐ rent |
| `property-pink-2` | Mafoluku | ☐ arrive ☐ rent |
| `property-pink-3` | Okota | ☐ arrive ☐ rent |
| `hub-2` | Oshodi Interchange | ☐ arrive ☐ rent |
| `property-orange-1` | Ajeromi | ☐ arrive ☐ rent |
| `property-orange-2` | Palm Grove | ☐ arrive ☐ rent |
| `property-orange-3` | Surulere | ☐ arrive ☐ rent |
| `property-red-1` | Festac Town | ☐ arrive ☐ rent |
| `property-red-2` | Apapa | ☐ arrive ☐ rent |
| `property-red-3` | Amuwo-Odofin | ☐ arrive ☐ rent |
| `hub-3` | Lagos Port Complex | ☐ arrive ☐ rent |
| `property-yellow-1` | Ilupeju | ☐ arrive ☐ rent |
| `property-yellow-2` | Anifowose | ☐ arrive ☐ rent |
| `utility-2` | Water bill (borehole) | ☐ arrive ☐ rent |
| `property-yellow-3` | Ikeja | ☐ arrive ☐ rent |
| `property-green-1` | Sangotedo | ☐ arrive ☐ rent |
| `property-green-2` | Ajah | ☐ arrive ☐ rent |
| `property-green-3` | Lekki | ☐ arrive ☐ rent |
| `hub-4` | Tin Can Island Port | ☐ arrive ☐ rent |
| `property-blue-1` | Ikoyi | ☐ arrive ☐ rent |
| `property-blue-2` | Banana Island | ☐ arrive ☐ rent |

## Lagos tier — cards (48)

One label per card id, played as the card turns over. The text is the script:
read the line, or react to it.

### Chance (16)
| Label | The card | ☐ |
|---|---|---|
| `chance-banana` | The Lekki landlord's son is doing owambe on Banana Island… | ☐ |
| `chance-go` | "Owner's corner!" shouts the conductor, and for once he means it… | ☐ |
| `chance-amuwo` | You said "I'm on my way" two hours ago. It finally became true… | ☐ |
| `chance-isolo` | Mama Put at Isolo is doing fresh ofada and the queue is outside… | ☐ |
| `chance-hub-double` | The agbero hangs off the door, bangs the roof twice… | ☐ |
| `chance-hub-double-2` | "No space" — yet you are the fifth person on a four-seat row… | ☐ |
| `chance-utility-tenx` | They say light will come "very soon."… | ☐ |
| `chance-dividend` | Your village people finally voted in your favour… | ☐ |
| `chance-leave-jail` | Your aunty knows somebody who knows somebody… | ☐ |
| `chance-back-3` | The fuel light has been on since Monday… | ☐ |
| `chance-go-jail` | You tried to explain the law to the officer at the checkpoint… | ☐ |
| `chance-repairs` | Gen don finish fuel, and so has everybody else's… | ☐ |
| `chance-okada-fine` | You took one-way on the okada and the camera was awake… | ☐ |
| `chance-reading` | Your cousin is "landing" today and the whole family must be there… | ☐ |
| `chance-chairman` | They make you chairman of the committee… | ☐ |
| `chance-loan` | The contract money cleared, three financial years late… | ☐ |

### CDA — modern deck (16)
| Label | The card | ☐ |
|---|---|---|
| `chest-neighbour` | You sat and gisted with the aged neighbour all afternoon… | ☐ |
| `chest-cleanup` | You showed up for the Saturday environmental with your own broom… | ☐ |
| `chest-blood` | You gave blood at the park drive… | ☐ |
| `chest-bakesale` | You bought small chops at the school fete purely "to support"… | ☐ |
| `chest-puppy` | You carried a stray puppy off the expressway… | ☐ |
| `chest-party` | You threw a street jollof party and nobody went home hungry… | ☐ |
| `chest-noise` | Your speaker shook the whole street till 4am… | ☐ |
| `chest-groceries` | You carried aunty's market bags up four floors… | ☐ |
| `chest-playground` | You built the school playground yourself… | ☐ |
| `chest-hospital-visit` | You spent the day playing ludo with the children on the ward… | ☐ |
| `chest-carwash` | You attended the car-wash fundraiser… | ☐ |
| `chest-race` | You finished the charity 10k in slippers… | ☐ |
| `chest-storm` | After the storm you helped re-roof half the street… | ☐ |
| `chest-shelter` | The stray dog chose you, and the shelter sent an invoice… | ☐ |
| `chest-home-lesson` | A home-improvement workshop you did not ask for… | ☐ |
| `chest-fete` | You MC'd the school fete and the parents clapped… | ☐ |

### CDA — classic deck (16)
| Label | The card | ☐ |
|---|---|---|
| `chest-go` | Detty December is over and January has sixty days… | ☐ |
| `chest-bank-error` | Bank error in your favour, and the alert landed first… | ☐ |
| `chest-clinic` | Card, consultation, and "come back on Tuesday"… | ☐ |
| `chest-stock` | You finally sold the shares your father bought in 1998… | ☐ |
| `chest-leave-jail` | The CDA chairman stood as your surety… | ☐ |
| `chest-go-jail` | The gateman swore under oath that it was you… | ☐ |
| `chest-xmas` | Your Christmas ajo matured and the coordinator did not travel… | ☐ |
| `chest-tax-refund` | A tax refund. In this economy… | ☐ |
| `chest-birthday` | It is your birthday and the group chat actually remembered… | ☐ |
| `chest-insurance` | The insurance paid out without one "bring one more document"… | ☐ |
| `chest-hospital` | Hospital bill, and they want the deposit before the doctor… | ☐ |
| `chest-school` | School fees, plus PTA levy, plus "development levy"… | ☐ |
| `chest-consultancy` | You "just advised" somebody over the phone and they paid… | ☐ |
| `chest-street-repairs` | The street is grading the road and your houses are contributing… | ☐ |
| `chest-pageant` | Second place at the owambe best-dressed… | ☐ |
| `chest-uncle` | Uncle abroad remembered you in the will… | ☐ |

## Adding a new board

New boards get labels automatically from the same rules. Run
`node test/manifests.mjs --write` after registering the board in
`boards/index.js` and its manifest appears with every tile and card label in
it; event and token sounds are already covered by the shared tier. Card `id`s
must be unique within a deck — they are the content and audio key
(`test/content.mjs` checks this for every registered board).
