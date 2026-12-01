# Checklist — Nigerian Monopoly
Updated: 2026-12-01 (the big overhaul). [x] done · [ ] planned · [?] needs your input

## Done — 2026-12-01 round 17 (the overhaul: timeline, mobile, rules, money, banter, audio)
Eight phases, each verified before the next. User's three calls up front: keep GO at ₦10m, card people are archetypes not real names, work in phases.

### Phase 1 — view.js, the presentation layer
[x] The "what just happened?" bug fixed at the root: the UI no longer reads the live Game for anything it displays. view.js adds snapshot(game) + a Timeline of beats — a beat owns one animation and the snapshot that becomes true when it ends, beats play one at a time in emission order, so the deal is always seen before the result
[x] blockUntil / animHold / lastDiceAt / feedEnd collapsed into timeline.idle(); pumpAI became timeline.onIdle — the AI cannot act mid-animation

### Phase 2 — a beat for every deal
[x] Beats and keyframes for rent, buy, build/hotel, mortgage/redeem, jail, the bankruptcy cascade, the trade swap and the GO salary; every duration in one BEAT table
[x] Persisted animation speed — Normal / Quick / Instant (×1 / ×0.5 / ×0.12) scaling the timeline and the CSS through --fx; nothing is ever skipped, only hurried; honours prefers-reduced-motion on first run

### Phase 3 — mobile-first layout
[x] viewport-fit=cover, safe-area insets, 100dvh with a 100vh fallback, touch-action and overscroll containment
[x] Under 720px: board-first column — driver strip, full-width board, live log ticker, thumb-reach dice and actions, 4-tab bottom bar opening Areas/Log as bottom sheets (flick down or scrim to dismiss); every dialog becomes a bottom sheet; ≥44px tap targets except the board tiles
[x] Landscape block (max-height 520px): board left, rail right, fixed control pod
[x] Desktop three-column above 1180px untouched; verified at 390×844, 430×932, 844×390, 932×430, 768/834/1000px and 1440×900

### Phase 4 — the last rules gaps
[x] A Go To Jail card ends the turn and cancels the doubles re-roll
[x] Bankruptcy to the bank auctions the properties — they queue, run one after another, and hold the finished turn open until the hammer falls on all of them
[x] Mortgaged areas changing hands charge the bank's 10%, on bankruptcy transfers and both sides of a trade
[x] Trades carry cash and Get Out of Jail Free cards, not just property (new sweetener step in the trade sheet; the AI closes value gaps with cash)
[x] Two real bugs found doing it: proposeTrade's valuation was INVERTED (it accepted only deals that lost the receiver value — fixing it cut average game length 345→~190 turns and sudden death 15%→3%), and payJail() could bankrupt a player without ending the turn
[x] The rules that look like gaps and are not (Free Parking pays nothing, flat income tax, building/trading while in jail, no rent on mortgaged areas, jail doubles earn no second roll, finite 32/12 supply) documented at the top of engine.js
[x] New test/rules.mjs — 38 checks pinning all of it

### Phase 5 — money.js, one anchor
[x] money.js owns the naira definition: GO_UNITS 200, GO_NAIRA ₦10m, STEP/SCALE ₦50,000, naira(), ratioToGo(), fmt(); engine re-exports from it
[x] Confirmed the requirement is met exactly, not approximately: at GO = ₦10m every one of the 218 amounts is a whole unit and therefore an exact ₦50,000 multiple — zero rounding drift
[x] New test/money.mjs freezes the printed deed table — which immediately caught three rent rows that had drifted from the real title deeds (Igbogbo/Mediterranean, Ajah/North Carolina, Lekki/Pennsylvania), now corrected

### Phase 6 — archetype banter on every card
[x] All 48 Chance/CDA/CDA-classic texts rewritten as Nigerian scenes with byte-identical ids and effects — the agbero on the danfo door, gen fuel finishing, the gateman swearing under oath, the Christmas ajo maturing, aso-ebi costing more than the prize. Archetypes only, no real names
[x] New test/cards.mjs freezes every slot, id and effect and checks the writing: every ₦ figure in a text equals a figure the card moves and vice versa, no $ amounts, no shouting, ids unique and lower-case
[x] 73 phrase pools filled: 29 event pools + 2 card-flavour pools shared, 56 place-specific arrive/rent pools for Lagos

### Phase 7 — the audio layer
[x] 16 new cue labels for the beats this overhaul added (dice, land-go, park, jail-visit, jail-card, sell, forced-sell, mortgage, forced-mortgage, redeem, interest, bid, bid-pass, sold, nobid, bank-auction) — 172 labels in all: 30 events + 38 token cues shared, 56 arrive/rent + 48 cards for Lagos
[x] Manifests are now generated from the labels the code really emits: `node test/manifests.mjs --write` rewrites them keeping recorded files, and the suite fails on a missing or stale label; test/content.mjs checks the text pools against the same list so text and audio cannot drift
[x] Cue playback moved onto the beat timeline: one voice at a time (a new cue cuts the one playing) and the beat holds for the clip's length once learned, capped at 2.4s — a spoken line finishes before the next thing happens. Silent labels hold 0, so the game is unchanged until files land
[x] audio/README.md rewritten as a per-label recording checklist (cue, moment, tick box) with format/length/loudness notes
[x] Verified in Chromium with a probe clip: length learned (1200ms), second cue takes the channel, mute kills the hold, no errors

### Phase 8 — docs and verification
[x] README.md, PLAN.md, CHECKLIST.md updated
[x] All suites green: cards, content, dice, manifests, money, rules, sim 360/360, timeline; out-of-repo jsdom smoke 24/24 and reveal 11/11; mobile screenshot sweep re-run

## Done — 2026-12-01 round 16 (provably fair dice)
[x] Each die is now an independent CSPRNG draw (crypto.getRandomValues) with rejection sampling — no modulo bias, one die never influences the other; Math.random only as a no-crypto fallback
[x] New test/dice.mjs: stubbed-crypto determinism + 300k-roll statistics (face uniformity, doubles ≈ 1/6, mean 3.5, zero inter-die correlation) — all green

## Done — 2026-12-01 round 15 (no cue ahead of the walk)
[x] GO salary (and the same bug on rent shakes, tax and jail cues) no longer fires before the piece arrives: glow/shake/sfx and the action feed now hold until the walk ends — every landing cue plays at the tile, never at the roll; the AI gate accounts for the hold
[x] Verified: 360/360 sim games clean; ui.js syntax-checked

## Done — 2026-11-30 round 14 (rules completeness + one action per animation)
[x] Full rules audit vs the official game; four gaps closed: Get Out of Jail Free cards are kept when drawn outside the jam (🃏 badge, "Play card" button, AI uses them before paying); the bank's 32-house/12-hotel supply is enforced and shown in the top bar (hotels break back only when houses exist; supply returns on sell/bust/trade); doubles that get you out of jail no longer grant an extra roll or count toward three-doubles; declined-property auctions open at the next player
[x] Pacing: aiStep now takes ONE decision per call so the UI's animation gate (dice settle → walk → banner → coin) plays between every AI buy, build, bid and trade — no action is taken before the last animation completes; clicking the dice mid-walk is ignored (it used to bypass the gate)
[x] Forced liquidation flies coins like every other money movement; declined trade offers raise a banner instead of being silent; locked build/sell buttons explain supply shortages precisely
[x] Verified: targeted checks for all four rules pass; sim adds supply-conservation invariants (bank+board = 32/12 every game) — 360/360 games clean across both CDA editions; content.mjs green

## Done — 2026-11-30 round 13 (canonical card decks, two CDA editions)
[x] The American card inventory (16 Chance, 16 CC 2008–2021, 16 CC 2021+) saved as boards/CARDS-REFERENCE.md — the slot-by-slot mapping reference for every city; original card text lives nowhere else
[x] Original cards removed from the localized board: card `ref` stripped from lagos.js, the card event, the card fly/dialog and the board room (tiles keep their `ref`)
[x] Decks rebuilt 1:1 with the canonical inventories, 16/16/16 in slot order: wrong amounts fixed (stock 50, school 50, birthday 10 each, speeding fine 15), building loan moved to Chance, historical one-offs dropped, missing slots added (hub trip, chairman, tax refund)
[x] Two CDA editions: chest = 2021+ deck (default), chestClassic = 2008–2021 deck via ?chest=classic; content merge, board room and audio manifest cover all three decks; card ids unique across a board's decks
[x] Verified: content.mjs green incl. new 16/16/16 + no-card-ref + cross-deck-id checks; sim alternates both editions — 120/120 games clean

## Done — 2026-11-29 round 12 (two-tier content, object-store paths, board room drill-down)
[x] Two content tiers: shared (every board) + per-state overrides, merged state > shared > built-in per field by content.js; cards keyed by unique id (duplicate chance-hub-double split into -2)
[x] Live phrase pools: slang/joke lines under event.<label> print in the log, card.<deck>.flavor under drawn cards, toast.<name> for toasts — state first, shared fallback, silence otherwise
[x] paths.js owns every asset URL; content/ + audio/ + images/ serve verbatim from an object store via __ASSET_BASE__; audio/image manifests split per scope
[x] Board room is now drill-down (scope → section → item → popup), hash-routed, per-item saves, tier badges from the game's own resolver; registry-driven, no hardcoded Lagos (BOARD_META)
[x] save.py: allowlist routes for the scope tree; delete unlinks + un-references only the right manifest
[x] Verified: 360/360 sim games clean; content.mjs 26/26; server smoke all-green (GETs, 400 on garbage, upload allowlist, scoped un-reference)

## Done — 2026-11-29 round 11 (watchable AI turns, celebration + billing)
[x] Fixed the AI rolling doubles again before you could see the first roll: pumpAI no longer fires on a fixed 750ms timer — it waits for the dice to settle, the piece to walk to its tile, and the landing action to play (gate = max(blockUntil, animHold, lastDiceAt+1900)), so every roll → move → deal is watchable even on a doubles chain
[x] Purchase celebration: a bought tile bursts with a gold ring and a rising 🎉 pop; the new owner's balance floats a green +₦ amount
[x] Billing made visible: a charged tile shakes and the payer's balance floats a red −₦ amount (covers rent, tax, bills, card payments) — every money change now shows the amount
[x] The AI also pauses to show a drawn Chance/CDA card before resolving it
[x] Verified: 360/360 games clean; all six DOM suites 0 FAILs; new pacing test forces doubles and asserts no two rolls land within the dice-settle window (min gap ~2.7s)

## Done — 2026-11-29 round 10 (forced property decision, come-back-to-card, dice skins)
[x] Can't roll again or end turn while a property is undecided: while standing on an unowned area the centre shows only "View the deed" (no End turn / Roll again), and clicking the dice is blocked — you must Buy or send to auction first
[x] Come back to the card: a pending deed no longer closes when you click it (or press Escape); clicking the area you're standing on re-opens it with Buy + Send to auction, as does "View the deed"
[x] Change your mind still works: Send to auction → confirm → ← Back returns to Buy/Send; only "Yes, auction it" commits — and you bid in your own auction
[x] Dice design variety: six skins (clay, gold, adinkra, jade, onyx, cowrie), each with its own body colour, surface texture (speckle/sheen/stamp) and edge roundness, previewed on a swatch in the picker
[x] Verified: 360/360 games clean; smoke + hotseat + refadmin + auctstep + docktest 0 FAILs; new gating test 12/12 (turn locked while deciding, card won't dismiss, Back restores Buy, dice vars set)

## Done — 2026-11-29 round 9 (join your own auction, side dock, tile art, CDA)
[x] You bid in your own auction: after sending a property up, the human gets Bid/Pass when it's their call and a nudge that they can still win it for less — decline a dear area, buy it back cheap when opponents are short (the round-8 confirm step still lets you return to buying before the auction starts)
[x] Side dock: Manage areas + Make an offer moved from the board centre to a #dock panel on the side, shown only on your turn when relevant and hidden otherwise (AI turn, auction, card, over, mid-glide)
[x] Raise money any time on your turn: management and offers now available in the roll phase too, so you can mortgage/sell before you roll (action methods never gated on phase; AI unaffected)
[x] Chance tiles show a bold question mark, CDA tiles a carry bag (Ghana-must-go sack); both replaceable by an uploaded photo (board room now offers photos for chance/chest tiles)
[x] "Cargo" deck renamed to CDA (Community Development Association meeting = localized Community Chest) across tiles, card fly and board room; internal key stays 'chest'
[x] Verified: 360/360 games clean; smoke + hotseat + refadmin 0 FAILs; auction-flow test 14/14 (incl. bidding in own auction); new dock/art test 10/10

## Done — 2026-11-29 round 8 (dice pips, auction button, change your mind)
[x] Dice pips bolder: from ~7.6% to ~16% of the die width (real-dice proportion), with a deeper inset shadow — the 3×3 grid keeps clear gaps on every face
[x] "Send to auction" on the cream deed is now readable: dark ink on a solid cream fill (the base ghost button was light-on-dark, so its text vanished on the card)
[x] Change your mind: "Send to auction" no longer commits — it asks "Put X up for auction?" with [← Back] and [Yes, auction it]; Back returns to Buy/Auction, only the confirm starts the auction
[x] Verified: 360/360 games clean; DOM suites 19/19 + hotseat + solo, 0 FAILs; new flow test 11/11 (confirm appears, auction not committed until "Yes", Back restores Buy)

## Done — 2026-11-29 round 7 (card timing, 3D dice)
[x] Chance/Cargo cards no longer flash before the move: the engine pauses in phase 'card', the card appears only after the piece lands and stays until you tap to decide, then the effect applies (verified: game holds with no End turn while the card is up)
[x] 3D dice: real CSS cubes with six pip faces; each roll tumbles two extra turns and settles on the thrown value, with a throw-and-bounce toss; skins tint the pips
[x] Verified: 360/360 games clean; DOM suites green 3× in a row; card-pause behaviour confirmed in jsdom

## Done — 2026-11-29 round 6 (deed cards, auctions, animation everywhere)
[x] Landing on an unowned area opens the property's TITLE DEED card with the options inside — Buy · price (disabled when you can't afford) and Send to auction — instead of a bare Buy button
[x] Property cards redesigned: centred deed header with group eyebrow + price, rent ladder, mortgage value, photo, original ref
[x] Real Monopoly auction: decline → whole block bids from half price in +10% steps; highest wins and pays; no bids → bank keeps it; decliner can't re-decline (sim caught the no-bid loop); AI bids to 60% (85% completing a group)
[x] Buy prompt no longer appears before the piece lands — actions and landing cards wait for the walk to finish
[x] Animations everywhere: dialogs ease in, action buttons rise in, balances flash gold/red on every change, bought tiles pop, auction banner pulses, Chance/Cargo flip kept
[x] Verified: 360/360 games clean (auctions cut game length ~15%); DOM suites 19/19 + hotseat + solo, each run 3× stable; auction engine unit test 12/12

## Done — 2026-11-29 round 5 (master spec, axis-true areas, original structure)
[x] boards/REFERENCE.md: the user's original 40-tile board spec stored as the master structure every city board copies — exact positions, group sizes 2/3/3/3/3/3/3/2, special-space positions, money table, localization rules (names change, structure never does)
[x] Lagos rebuilt to the original exactly: yellow all on the top side (no spill onto the right), green 3 on the right, dark blue 2 — Ikoyi (Park Place) + Banana Island (Boardwalk); every tile now maps 1:1 to an original, no interpolated tile
[x] Axis membership is real: Ikorodu axis = Igbogbo + Agric; Mushin = Onipanu, Mushin, Oke-Afa; Isolo = Isolo, Mafoluku, Okota; Surulere = Ajeromi, Palm Grove, Surulere; Apapa = Festac Town, Apapa, Amuwo-Odofin; Ikeja = Ilupeju, Anifowose, Ikeja (Gbagada out); Lekki–Epe = Sangotedo, Ajah, Lekki; VI = Ikoyi, Banana Island; Oshodi is only the hub now
[x] 8 axis strips, one per group, none crossing a corner; chance-amuwo renamed; manifest regenerated to the new label set (138 labels)
[x] Verified: 360/360 games clean; DOM suites 19/19, hotseat + solo clean; ref/admin 13/13; all 8 axis spans checked cell by cell

## Done — 2026-11-29 round 4 (centering, timing, real-world axes)
[x] Tokens stop dead-centre in their tile: fan-out shrunk from ±4% (half a tile — pieces sat on borders) to ±1.6%, glyph flex-centered in its box
[x] Longer pause between the dice settling and the piece starting to move (~1.2s hold)
[x] One axis cell per colour group instead of per side — pink gets its axis, orange its own, etc. (9 cells, each in the group's colour; yellow wraps the corner)
[x] Board re-sorted to real-world Lagos land values: each colour group is one axis (Ikorodu → Mushin → Isolo → Surulere → Apapa–Ilupeju → Ikeja → Lekki–Epe → Victoria Island), ascending in real expensiveness, cheaper area first within each group; Banana Island now the Boardwalk crown
[x] Chance cards that name areas retargeted with them (chance-apapa / chance-isolo / chance-banana; manifest + audio README updated)
[x] Verified: 360/360 games clean; DOM suites 19/19, hotseat + solo clean; ref/admin 13/13; axis spans checked cell by cell

## Done — 2026-11-29 round 3 (originals, board room, photos)
[x] Original Monopoly text stored on every tile and card (`ref: {name, text}` in boards/lagos.js) — property→title-deed counterpart, every Chance/Cargo card→its canonical original; shown dimmed on the property card and card fly, side by side in the board room
[x] Board room at /admin.html: rename any tile, rewrite any card, with the original beside it; edits save to content.json and merge over the board at game start (source files stay the untouched reference)
[x] Sound management in the board room: upload/delete banter files per label — manifest.json updates itself; same for token move/stop sounds
[x] Photo assets: upload/remove an image per property/hub/bill (images/ + images.json); the property card shows it greyed (grayscale+sepia) for the old-deed vibe
[x] save.py admin endpoints: content/images/manifest JSON writes, raw file upload (basename-sanitized, 40 MB cap, audio|images only), delete that unlinks and un-references
[x] tokens.js split out (shared by game + board room); engine card event carries ref
[x] Verified: 360/360 headless games clean; DOM suites 19/19, hotseat + solo clean; new ref/admin suite 13/13 (override applied, ref shown, image shown, admin rows/save); curl-tested every endpoint incl. bad JSON → 400, bad dir → 400, traversal pinned by basename

## Done — 2026-11-29 round 2
[x] Jail renamed to a real Lagos prison: Kirikiri (tile, cards, logs, rules, player panel); engine takes jailName from the board so every city names its own
[x] Outer axis strips: one cell per side outside the tiles, gradient of that side's colour groups, labelled with its axis (Ikorodu–Oshodi, Onipanu–Surulere, Ikeja–Apapa, Victoria Island) — board data `axes`, 13×13 grid
[x] Per-token movement animations: engines lean (okokari/danfo/keke/bus), chopper hovers, ferry rocks, parrot flutters, goat/rooster hop, coin spins, drum beats, carried items wobble; arrival pop
[x] Per-token audio: token-<slug>-move / token-<slug>-stop labels for all 18 tokens in the manifest (137 labels total)
[x] Dice settle, then a half-second hold, then the piece starts moving; glide 20% slower (410ms/tile)
[x] Verified: 240/240 games clean; DOM suites 19/19, 17/17, 14/14

## Done — 2026-11-29 banter round
[x] Side-column tiles un-squished: name sits beside the colour band, price at the outer edge, text running the full tile height (standard board orientation)
[x] Dice now roll — faces cycle with a shake for ~0.7s before settling on the real throw
[x] Audio banter framework: every tile gets a standardized label (property-pink-1, hub-2, utility-1, tile-go…) assigned by group+order in engine.js; every card has an effect id (chance-go-jail, chest-bank-error…); 101 labels in audio/manifest.json with two per property (-arrive, -rent)
[x] Banter player: random pick per label from manifest, silent when files/manifest missing, 🔊 mute persisted; audio/README.md documents every label and its moment
[x] Verified: every sfx label fired across a full simulated game exists in the manifest; 240/240 games clean; DOM suites 19/19, 17/17, 14/14

## Done — 2026-11-28 polish round
[x] Flow-hide bug fixed ([hidden] was beaten by CSS display rules — the board started under the flow card)
[x] Game-start transition between "how many drivers" and the board (name sweep + driver chips, tap/2.6s to reveal)
[x] Money re-based on the STANDARD Monopoly table: real prices, real rent ladders, real per-group house costs (hc), income/luxury tax, jail fee — all already on 50k steps; GO-ladder superseded
[x] Chance/Cargo rebuilt to the canonical 16/17 decks one-for-one in effect, localized text; utility card pays exactly 10× dice
[x] 18 tokens; bigger tokens that glide slowly tile to tile; jail trips blink across
[x] Standard board positioning: colour bands flush to the inner edge, full width; centre wordmark + rings on textured felt; victory rays overlay; richer dice/buttons
[x] AI trade capped at one per turn (sim caught drivers ping-pong-trading forever)
[x] Re-verified: 450/450 headless games clean; hotseat 17/17, solo 14/14, DOM smoke 19/19

## Done — 2026-11-28 overhaul
[x] Architecture: ES modules — engine.js is a DOM-free Game class with events; ui.js renders; ai.js drives the computers; boards are pure data; boards/index.js registry (a new city = one data file)
[x] Real AI drivers — buy, build evenly, propose group-completing trades, jail decisions; they take their own turns (the old "solo vs drivers" had no AI at all)
[x] Honest online: matched players from /pool now share one device as a pass & play table with a handoff screen (the old flow started a fake private game per browser)
[x] Pass & play for 2–4 people on one device, with pass-the-device handoff
[x] Mortgage / redeem: half the price out, +10% back; mortgaged areas collect no rent and look drained with an M flag
[x] Build, sell, mortgage, redeem any owned area on your turn from a Manage sheet (was: only the tile you stand on)
[x] Even-build AND even-sell enforced; hotels are the 5th step
[x] Bankruptcy: auto-liquidates houses then mortgages to cover a debt; what remains transfers to the creditor (or the bank); card-driven busts no longer crash the game
[x] Three doubles in a row → straight to the traffic jam
[x] Single GO salary — landing on Start used to pay ₦20m twice
[x] "Your areas" rents are computed for the owner, not the current player (old panel showed wrong rents off-turn)
[x] UI rebuilt: responsive players|board|log layout that stacks on narrow screens; cream tiles on felt with colour bands on the inner edge; corner icons; turn chip; colour-coded log; toasts
[x] Overlay dialogs (plain divs, Escape + backdrop + click-to-close): property card, Manage, Trade, Leaderboard, Rules, handoff — native <dialog> dropped: showModal proved unreliable on the user's browser and froze the pass-&-play handoff; save.py now sends Cache-Control: no-store
[x] Pass & play starts on the first player's turn (no "pass the device to you" screen); handoff appears only between players — verified in jsdom for solo and hotseat end to end
[x] Flow with progress dots; Enter submits the name; no inline onclick anywhere
[x] Accessibility: keyboard dice (Enter/Space), aria-live log/prompt, focus rings, reduced-motion, labelled controls
[x] Dice clickable in the centre; tokens hop tile to tile; buy flash, Start glow, rent shake, Chance/Cargo card flip kept
[x] Trade AI weighs group completion, not just printed price; houses on traded areas refund half to their builder
[x] Headless test: node test/sim.mjs — 600/600 games (2/3/4 drivers) finish with invariants held; ~12% need sudden death (AI trading halved game length)
[x] jsdom DOM smoke test walked signup → state → gear → mode → game → dialogs with 17 checks green (test kept outside the repo; needs the jsdom install)

## Done — earlier
[x] One-city Lagos board: every property is a Lagos area, cheap outskirts (Ikorodu, Oshodi) to the Victoria Island crown (Ikoyi, Banana Island, CBD); colour groups are area tiers; stations are real hubs (Murtala Muhammed Airport, Oshodi Interchange, Lagos Port Complex, Tin Can Island Port); the electricity bill is IKEJA
[x] GO-anchored money ladder: every price a ratio of GO salary (0.30×–2.00×), strictly increasing, no duplicates inside a colour group; rents keep the real table shape; all amounts on 50,000 steps; displayed as ₦10.23m
[x] 16 Chance / 17 Cargo cards, Nigerian flavour, same effects as the real deck — now as pure data the engine interprets
[x] Leaderboard per board + match size: top 5 of last 5 games, all-time best, games played, lifetime assets; score = cash + property values + house costs − mortgage debt; scores.json via save.py, localStorage fallback
[x] Sudden death past 1200 turns: the driver owning the most of the board wins
[x] Token (6) and dice-skin (clay/gold/adinkra) pickers; defaults preconfigured
[x] Own repo: ~/Projects/monopoly-ng, pushed to github.com/rilwanbello4life/monopoly-ng

## Planned
[ ] Voice chat in the online lobby (stated future step)
[ ] Other boards (OYO, Rivers, Akwa Ibom...) — waiting on names from you
[ ] True networked multiplayer — needs a stateful server (websocket or long-poll); the pool endpoint is the seed

## Needs your input
[?] Audio: 172 labels are wired and 0 files exist — record against the checklist in audio/README.md and upload through the board room
[?] Pass & play framing for matched online players — confirm, or green-light a real multiplayer server
[?] AI driver personalities (timid/aggressive presets) — worth adding?
[?] Which boards beyond Lagos, and their area names
[?] Leaderboard display: all scores of the last 5 games vs only each game's winner
[?] Sudden-death cap: 1200 turns (current) — confirm or set another number
[?] Trade rules: one area each way, now with cash and Get Out of Jail Free cards as sweeteners — want whole-group or multi-area offers too?
