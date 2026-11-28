# Checklist — Nigerian Monopoly
Updated: 2026-11-28. [x] done · [ ] planned · [?] needs your input

## Done
[x] One-city Lagos board: every property is a Lagos area, cheap outskirts (Ikorodu, Oshodi) to the Victoria Island crown (Ikoyi, Banana Island, CBD); colour groups are area tiers
[x] Lagos board reassessed 2026-11-28: the old names were Ogun State wards (Abeokuta, Ibadan, Ijebum...) — replaced with real Lagos areas (Isolo/Mafoluku/Okota, Onipanu/Palm Grove/Ajeromi, Agege/Mushin/Surulere, Ikeja/Gbagada/Adeniyi Estate, Apapa/Anifowose/Ilupeju, Lekki/Ajah); stations are the state's real hubs (Murtala Muhammed Airport, Oshodi Interchange, Lagos Port Complex, Tin Can Island Port); the electricity bill is IKEJA
[x] City picker: pick a city and its whole board loads; only Lagos is built so far
[x] Unit-based amounts, SCALE 50,000, rail 25/50/100/200, utility 4x/10x dice, GO salary ₦10m, start ₦75m (superseded on prices by the GO-anchored ladder below)
[x] Utilities renamed to state bills: Electric bill (IKEJA), Water bill (borehole)
[x] 16 Chance / 17 Cargo cards, Nigerian flavour, same effects as the real deck
[x] Naira display in 50,000 steps, shown as ₦10.23m
[x] Leaderboard per board + match size: top 5 of last 5 games, all-time best, games played, lifetime assets; score = cash + property values + house costs
[x] scores.json storage: save.py writes it on POST; the page falls back to localStorage when opened without that server
[x] Plan + checklist files, symlinked to the home directory
[x] Engine fixes: rent is paid by the owner's holdings (not the visitor's), the board is cleared when a new game starts, a turn does not continue after a bankruptcy
[x] Sudden death: a game past 1200 rolls ends with the richest driver winning, so games cannot grind forever
[x] Headless test: games (2/3/4 drivers) all reach a winner — re-run after the Lagos rebuild

[x] GO-anchored money ladder: every price is a ratio of the GO salary (0.30× to 2.00×), strictly increasing, no two properties share a price even inside a colour group; rents keep the real table shape scaled to each new price; all amounts land on 50,000 steps
[x] Game flow: sign in → pick state → choose token (6 tokens) and dice skin (clay/gold/adinkra) → solo vs 1–3 drivers, or find a table online
[x] Online matchmaking: /pool endpoint in save.py (pool.json, stale entries pruned past 5 minutes), 20-second countdown with a bar, game starts at 2 up to 4; token and dice stay changeable during the countdown
[x] Board life: tokens hop tile to tile, dice tumble on every roll, a bought area flashes, passing Start glows

[x] Split into plain files: index.html entry, style.css, engine.js rules, ui.js flow/rendering, boards/lagos.js data — no framework; headless harness still runs the engine
[x] Flow screens: each step is its own centered card; the board no longer overlays the flow and only appears when a game starts
[x] Your areas panel: every owned area with the rent it pays now, houses and hotels shown
[x] Trading: offer one area for another driver's; the driver weighs printed prices and answers; houses come back on traded areas
[x] Board life round 2: colour bands doubled, tokens walk tile to tile, dice are clickable to roll, tiles clicked open a popping detail card (rent table, owner, houses), Chance/Cargo cards flip over the board, rent-taking tiles shake, flow screens slide in, buttons have hover/press states
[x] Own repo: moved out of the workstation repo to ~/Projects/monopoly-ng, git initialised, pushed to github.com/rilwanbello4life/monopoly-ng; home symlinks repointed
[x] Board life round 3: action prompts (Roll, Buy, Trade...) live at the centre of the board under the dice; clicked areas open a real Monopoly card — colour header with the area name and price, rent ladder line by line, house cost, group note ("own all X, rent doubled") — opening dead centre of the board, click to close

## Planned
[ ] Voice chat in the online lobby (stated future step)
[ ] Other boards (OYO, Rivers, Akwa Ibom...) — waiting on names from you
[x] Commit the game project to git — done 2026-11-28: own repo, pushed to GitHub

## Needs your input
[?] Which boards beyond Lagos, and their area names
[?] Lagos area names: confirm or replace the rebuilt picks (the old ones were Ogun State wards)
[?] Leaderboard display: all scores of the last 5 games vs only each game's winner
[?] Hotels as 5 houses in the asset score (current: yes)
[?] Sudden-death cap: 1200 rolls (current) — confirm or set another number
