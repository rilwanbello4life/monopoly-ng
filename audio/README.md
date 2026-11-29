# Audio banter

Every game moment has a **standardized label**. Sounds live in **two tiers**:

- `audio/shared/manifest.json` — board-agnostic labels: game events (`buy`,
  `win`, `pass-go`…) and token sounds. Files sit in `audio/shared/`.
- `audio/states/<board>/manifest.json` — that board's tile and card labels.
  Files sit in `audio/states/<board>/`.

`play()` checks the current board's manifest first, then shared. No file? That
moment is silent. The mute toggle (🔊 in the top bar) is remembered per browser.

Easiest way in: open **`/admin.html`** (the board room) while `save.py` runs —
every label has an upload/delete widget in the right scope and the manifest
updates itself.

## Manifests

```json
{
  "chance-go-jail": ["entamoto-1.mp3", "yubi-yahu-abi.mp3"],
  "property-blue-2-rent": ["banana-owambe.mp3"]
}
```

File paths are relative to the manifest's own folder. Any format the browser
plays works: `.mp3` (best support), `.ogg`, `.m4a`, `.wav`. Keep banter short
(1–3s) and keep a few variants per label so repeats feel alive.

The same label namespace also drives **text pools** (`event.<label>` in
`content/*.json` → a slang line in the log). One label, sound and caption.

## Labels

### Properties, hubs, bills — two moments each
`<label>-arrive` — someone lands on it while unowned (the "you may buy it" beat).
`<label>-rent` — someone lands on it owned by another driver and pays.

| Label | Tile |
|---|---|
| `property-brown-1` / `-2` | Igbogbo / Agric — *Ikorodu axis* |
| `property-light-1` / `-2` / `-3` | Onipanu / Mushin / Oke-Afa — *Mushin axis* |
| `property-pink-1` / `-2` / `-3` | Isolo / Mafoluku / Okota — *Isolo axis* |
| `property-orange-1` / `-2` / `-3` | Ajeromi / Palm Grove / Surulere — *Surulere axis* |
| `property-red-1` / `-2` / `-3` | Festac Town / Apapa / Amuwo-Odofin — *Apapa axis* |
| `property-yellow-1` / `-2` / `-3` | Ilupeju / Anifowose / Ikeja — *Ikeja axis* |
| `property-green-1` / `-2` / `-3` | Sangotedo / Ajah / Lekki — *Lekki–Epe axis* |
| `property-blue-1` / `-2` | Ikoyi / Banana Island — *Victoria Island axis* |
| `hub-1` … `hub-4` | Murtala Muhammed Airport, Oshodi Interchange, Lagos Port Complex, Tin Can Island Port |
| `utility-1` / `utility-2` | Electric bill (IKEJA) / Water bill (borehole) |

Labels are assigned by **group and board order** (`assignLabels` in
`engine.js`) and are unique within one board — which is all they need to be,
since each board's manifest is its own file. Renaming a tile in
`boards/lagos.js` never breaks your audio. These labels live in
`audio/states/lagos/manifest.json`.

### Chance cards — by effect id
`chance-go`, `chance-hub-double`, `chance-hub-double-2`, `chance-amuwo`, `chance-isolo`,
`chance-banana`, `chance-utility-tenx`, `chance-back-3`, `chance-go-jail`
(the "Entamot!" moment), `chance-leave-jail`, `chance-repairs`,
`chance-poor-tax` (the "Yubi, yahu abi?" agbero moment), `chance-maintenance`,
`chance-dividend`, `chance-okada-fine`, `chance-subsidy`

### CDA (Community Chest) cards — by effect id
`chest-go`, `chest-bank-error`, `chest-clinic`, `chest-stock`,
`chest-leave-jail`, `chest-go-jail`, `chest-xmas`, `chest-hospital`,
`chest-school`, `chest-loan`, `chest-insurance`, `chest-birthday`,
`chest-street-repairs`, `chest-pageant`, `chest-consultancy`, `chest-uncle`,
`chest-festival`

### Tokens — two sounds each
`token-<slug>-move` plays when the piece starts travelling across the board,
`token-<slug>-stop` when it lands. Slugs: `okokari`, `ferry`, `chopper`,
`goat`, `coin`, `cooler`, `danfo`, `keke`, `bus`, `rooster`, `drum`, `crown`,
`briefcase`, `pot`, `parrot`, `scales`, `lamp`, `tent`.
Engine pieces want engine sounds, the chopper a rotor whir, the goat a bleat —
match the sound to how the piece moves (each token also has its own movement
animation).

### Game events — shared tier
`pass-go` (salary), `go-jail` (sent to the traffic jam), `jail-out` (doubles,
paid, or a free card), `jail-stuck` (failed try), `tax`, `buy`, `build`
(house), `hotel`, `bust` (bankrupt), `win` (owns the board), `doubles`,
`trade-accept`, `trade-decline`, `auction`

## Adding a new board
New boards get labels automatically from the same rules. Create
`audio/states/<id>/manifest.json` (the board room creates it on first upload)
and add its card ids; event and token sounds are already covered by the shared
tier. Card `id`s must be unique within a deck — they are the content and audio
key (`test/content.mjs` checks this for every registered board).
