/* ui.js — flow screens, board rendering, dialogs, storage. Rules live in engine.js,
   driver AI in ai.js, boards in boards/*.js. No framework, no inline handlers. */
import { Game, SCALE, fmt, JAIL_PAY, HOUSE_MAX } from './engine.js';
import { BOARDS, BOARD_META } from './boards/index.js';
import { aiStep } from './ai.js';
import { loadAudio, setAudioBoard, play, cueLength, isMuted, toggleMute } from './audio.js';
import { loadShared, loadState, loadImageManifest, applyContent, applyMeta, tokenName, drawLine, imageUrl } from './content.js';
import { TOKENS, TOKANIM, slugOf } from './tokens.js';
import { snapshot, Timeline, BEAT } from './view.js';

const $ = s => document.querySelector(s);
const SKINS = [['clay', 'Clay'], ['gold', 'Gold'], ['adinkra', 'Adinkra'], ['jade', 'Jade'], ['onyx', 'Onyx'], ['cowrie', 'Cowrie']];
const PC = ['#e9c46a', '#e76f51', '#6fb98a', '#7fb3d5']; // player colours, readable on cream tiles
/* colour bands + group names always come from the current board's meta */
const BG = () => BOARD_META[boardId].G;
const BGN = () => BOARD_META[boardId].GROUP_NAMES;

let game = null;
let me = { name: '', token: '🛵', dice: 'clay' };
let flowStep = 'signup', boardId = 'lagos', mode = 'solo', roster = [];
let hotRoster = [];       // pass & play: what each seat chose for itself
let pSetup = null;        // { i, total, tok, name } while seats introduce themselves
let tr = null;            // trade being built: {t, x}
let aiTimer = null;

/* ---------- the presentation layer (see view.js) ----------
   `view` is what the screen shows. It is NEVER the live game: the engine
   runs a whole turn in one stack, so reading it directly would paint the
   result before the animation of how we got there. Each engine event
   becomes a beat on the timeline, and a state snapshot only reaches `view`
   when the beat carrying it finishes. Money moves after its coin lands,
   an area changes colour after its tile bursts, a house appears after it
   is built — never before. */
let view = null;
const tl = new Timeline({
  rate: () => SPEED,
  onCommit: v => { view = v; paint(); },
  onIdle: () => settle(),
  /* the moment anything starts moving, the controls go away: a button left
     on screen during an animation is a button that acts on a stale board */
  onBusy: () => { $('#actions').innerHTML = ''; $('#dock').hidden = true; },
});
/* Animation speed. Every beat and every inline duration is scaled by it, and
   the CSS side is scaled by the --fx variable, so one knob slows or hurries
   the whole game without any animation being skipped. Someone who has
   watched the walk a hundred times can turn it down; nothing is ever cut. */
const SPEEDS = [
  ['normal', 'Normal', 1],
  ['quick', 'Quick', 0.5],
  ['instant', 'Instant', 0.12],
];
let speedIx = 0, SPEED = 1;
function applySpeed(ix) {
  speedIx = ((ix % SPEEDS.length) + SPEEDS.length) % SPEEDS.length;
  SPEED = SPEEDS[speedIx][2];
  const root = document.documentElement;
  root.style.setProperty('--fx', SPEED);
  SPEEDS.forEach(s => root.classList.remove('fx-' + s[0]));
  root.classList.add('fx-' + SPEEDS[speedIx][0]);
  const b = $('#btn-speed');
  if (b) b.innerHTML = '⏱️<span class="lbl"> ' + SPEEDS[speedIx][1] + '</span>';
  try { localStorage.setItem('ng-speed', SPEEDS[speedIx][0]); } catch (e) {}
}

/* content overrides, phrase pools and images come from content.js — two tiers
   (shared + this board's state), keyed by label / card id. Missing files
   simply mean defaults; the game never waits on a tier that isn't there. */

/* ================= flow ================= */
function showScreen(id) {
  $('#screen-flow').hidden = id !== 'flow';
  $('#screen-game').hidden = id !== 'game';
  $('#topbar').hidden = id !== 'game';
}
function flow(html) {
  const f = $('#flowcard');
  f.innerHTML = html;
  f.classList.remove('rise'); void f.offsetWidth; f.classList.add('rise');
}
function renderFlow() {
  showScreen('flow');
  const steps = { signup: 1, state: 2, gear: 3, mode: 4 };
  const dots = [1, 2, 3, 4].map(n => `<span class="dotstep${n === steps[flowStep] ? ' on' : ''}${n < (steps[flowStep] || 5) ? ' done' : ''}"></span>`).join('');
  const head = t => `<div class="fprog">${dots}</div><h2 class="fstep">${t}</h2>`;

  if (flowStep === 'signup') {
    flow(`${head('Sign in')}<p class="fnote">Your name is what the leaderboard keeps scores under. Leave it blank to play as “You”.</p>
      <input id="fname" maxlength="18" placeholder="Your name" value="${esc(me.name)}">
      <button class="go big" id="fnext">Continue</button>`);
    const go = () => { me.name = $('#fname').value.trim() || 'You'; flowStep = 'state'; renderFlow(); };
    $('#fnext').onclick = go;
    $('#fname').onkeydown = e => { if (e.key === 'Enter') go(); };
    $('#fname').focus();
  } else if (flowStep === 'state') {
    flow(`${head('Pick your state')}<p class="fnote">The whole board is that city — its areas, hubs, bills and happenings.</p>` +
      Object.keys(BOARDS).map(id => { const m = applyMeta(BOARDS[id], id); return `<button class="fcard" data-board="${id}">
        <span class="pickname">${esc(m.name)}</span><span class="picksub">${esc(m.sub)}</span></button>`; }).join(''));
    $('#flowcard').querySelectorAll('[data-board]').forEach(b => b.onclick = () => {
      boardId = b.dataset.board;
      /* warm this board's tiers while the player picks tokens — startGame awaits
         these too, so a fast clicker still gets every edit */
      loadState(boardId); loadImageManifest(boardId); setAudioBoard(boardId);
      flowStep = 'gear'; renderFlow();
    });
  } else if (flowStep === 'gear') {
    flow(`${head('Choose your token and dice')}<p class="fnote">Defaults are set — you can still change them before the game starts.</p>
      <div class="frow">${TOKENS.map(t => `<button class="chip${me.token === t[0] ? ' on' : ''}" data-tok="${t[0]}">${t[0]} ${esc(tokenName(t[2]) || t[1])}</button>`).join('')}</div>
      <div class="frow">${SKINS.map(s => { const k = SKIN_STYLE[s[0]];
        return `<button class="chip${me.dice === s[0] ? ' on' : ''}" data-skin="${s[0]}"><span class="dswatch" style="background:linear-gradient(145deg,${k.d1},${k.d2});border-color:${k.edge};border-radius:${k.rad}"><i style="background:${k.pip}"></i></span>${s[1]}</button>`;
      }).join('')}</div>
      <button class="go big" id="fnext">Continue</button>`);
    $('#flowcard').querySelectorAll('[data-tok]').forEach(b => b.onclick = () => { me.token = b.dataset.tok; renderFlow(); });
    $('#flowcard').querySelectorAll('[data-skin]').forEach(b => b.onclick = () => { me.dice = b.dataset.skin; renderFlow(); });
    $('#fnext').onclick = () => { flowStep = 'mode'; renderFlow(); };
  } else if (flowStep === 'mode') {
    flow(`${head('How will you play?')}
      <button class="fcard" id="m-solo"><span class="pickname">Solo vs drivers</span><span class="picksub">You against 1–3 computer drivers on this device.</span></button>
      <button class="fcard" id="m-hot"><span class="pickname">Pass &amp; play</span><span class="picksub">2–4 people, one device — the game hands over at each turn.</span></button>
      <button class="fcard" id="m-pool"><span class="pickname">Find players on this server</span><span class="picksub">A 20-second search; matched players join a pass &amp; play table.</span></button>`);
    $('#m-solo').onclick = () => openSeatPicker('solo');
    $('#m-hot').onclick = () => openSeatPicker('hotseat');
    $('#m-pool').onclick = findGame;
  } else if (flowStep === 'seats') {
    const max = mode === 'solo' ? 3 : 3;
    flow(`${head(mode === 'solo' ? 'How many drivers?' : 'How many people?')}
      <div class="frow">${[1, 2, 3].map(n => `<button class="chip big" data-n="${n}">${n + 1} ${mode === 'solo' ? 'drivers' : 'players'}</button>`).join('')}</div>
      <button class="ghost" id="fback">Back</button>`);
    $('#flowcard').querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
      const n = n_of(b);
      if (mode === 'hotseat') { /* every seat sets itself up first */
        hotRoster = []; pSetup = { i: 2, total: n + 1, tok: null, name: '' };
        flowStep = 'psetup'; renderFlow();
      } else startGame(n);
    });
    $('#fback').onclick = () => { flowStep = 'mode'; renderFlow(); };
  } else if (flowStep === 'psetup') {
    /* pass & play: the device changes hands before the board does — each
       player picks their own name and token, taken ones stay locked */
    const idx = pSetup.i;
    const taken = new Set([me.token, ...hotRoster.map(r => r.token)]);
    if (!pSetup.tok || taken.has(pSetup.tok)) pSetup.tok = (TOKENS.find(t => !taken.has(t[0])) || TOKENS[0])[0];
    flow(`${head(`Player ${idx} — set yourself up`)}
      <p class="fnote">Pass the device to player ${idx}. Pick the name and token the table will see.</p>
      <input id="pname" maxlength="18" placeholder="Player ${idx}" value="${esc(pSetup.name)}">
      <div class="frow">${TOKENS.map(t => `<button class="chip${pSetup.tok === t[0] ? ' on' : ''}"${taken.has(t[0]) ? ' disabled title="taken"' : ''} data-tok="${t[0]}">${t[0]} ${esc(tokenName(t[2]) || t[1])}</button>`).join('')}</div>
      <button class="go big" id="fnext">${idx >= pSetup.total ? 'Start the game' : `Player ${idx} ready →`}</button>`);
    const keepName = () => { pSetup.name = $('#pname').value; };
    $('#flowcard').querySelectorAll('[data-tok]').forEach(b => { if (!b.disabled) b.onclick = () => { keepName(); pSetup.tok = b.dataset.tok; renderFlow(); }; });
    $('#fnext').onclick = () => {
      hotRoster.push({ name: $('#pname').value.trim() || `Player ${idx}`, token: pSetup.tok });
      if (idx >= pSetup.total) { const extra = pSetup.total - 1; pSetup = null; startGame(extra); }
      else { pSetup.i++; pSetup.tok = null; pSetup.name = ''; renderFlow(); }
    };
  } else if (flowStep === 'pool') {
    /* countdown is driven by findGame() */
  }
}
const n_of = b => +b.dataset.n;

function openSeatPicker(m) { mode = m; flowStep = 'seats'; renderFlow(); }

/* the computer drivers: a fresh random crew every game — you never play
   the same Chinedu twice. Tagged COM everywhere they're named. */
const AI_NAMES = ['Chinedu', 'Amina', 'Tunde', 'Ngozi', 'Femi', 'Zainab',
  'Kelechi', 'Halima', 'Segun', 'Adaeze', 'Musa', 'Bola'];
const pickCrew = n => AI_NAMES.map(v => [Math.random(), v])
  .sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);

/* ---------- online pool (same server): honest framing — matched players share one device ---------- */
async function findGame() {
  flowStep = 'pool'; showScreen('flow');
  const city = boardId, t0 = Date.now();
  try { await fetch(`/pool?city=${city}&name=${encodeURIComponent(me.name)}&token=${encodeURIComponent(me.token)}`, { method: 'POST' }); } catch (e) {}
  let others = [];
  /* the card is dealt once — the countdown only updates its live parts.
     Re-rendering through flow() every tick replayed the rise animation,
     so the whole card kept sliding up while you waited. */
  flow(`<h2 class="fstep">Searching ${esc(applyMeta(BOARDS[city], city).name)} tables</h2>
    <p class="fnote" id="pool-count"></p>
    <div class="lbar"><div class="lfill" id="pool-fill"></div></div>
    <div class="frow">${TOKENS.slice(0, 4).map(t => `<button class="chip${me.token === t[0] ? ' on' : ''}" data-tok="${t[0]}">${t[0]}</button>`).join('')}</div>
    <button class="ghost" id="fback">Play solo instead</button>`);
  $('#flowcard').querySelectorAll('[data-tok]').forEach(b => b.onclick = () => {
    me.token = b.dataset.tok;
    $('#flowcard').querySelectorAll('[data-tok]').forEach(x => x.classList.toggle('on', x === b));
  });
  $('#fback').onclick = () => { flowStep = 'mode'; renderFlow(); };
  for (;;) {
    const el = Date.now() - t0;
    $('#pool-count').textContent = `${1 + others.length} at the table — a game starts at 2, up to 4. Matched players take turns on this device.`;
    $('#pool-fill').style.width = `${Math.max(0, Math.round((1 - el / 20000) * 100))}%`;
    if (el >= 20000) break;
    try {
      const d = await (await fetch(`/pool?city=${city}`)).json();
      others = d.filter(x => x.city === city && x.name !== me.name).slice(0, 3);
    } catch (e) {}
    await new Promise(r => setTimeout(r, 1500));
  }
  if (others.length) {
    roster = [{ name: me.name, token: me.token }, ...others.map(o => ({ name: o.name, token: o.token || '🚁' }))];
    mode = 'hotseat';
    startGame(roster.length - 1, true);
  } else {
    flowStep = 'mode'; renderFlow();
    banterToast('pool-empty', 'No one at the table yet — play solo or search again.');
  }
}

/* ================= game start ================= */
async function startGame(extra, fromPool) {
  const players = [{ name: me.name, token: me.token, ai: false }];
  if (fromPool) { players.length = 0; players.push(...roster.map(r => ({ ...r, ai: false }))); }
  else if (mode === 'solo') {
    const names = pickCrew(extra);
    const toks = ['🚁', '🐐', '🪙'];
    for (let i = 0; i < extra; i++) players.push({ name: names[i], token: toks[i], ai: true });
  } else {
    /* pass & play: every seat came through psetup with its own name/token;
       the numbered defaults are only a safety net for a missing roster */
    for (let i = 0; i < extra; i++) {
      const r = hotRoster[i];
      players.push(r ? { name: r.name, token: r.token, ai: false }
        : { name: `Player ${i + 2}`, token: TOKENS[i + 1][0], ai: false });
    }
  }
  const b = BOARDS[boardId];
  await Promise.all([loadShared(), loadState(boardId), loadImageManifest(boardId), setAudioBoard(boardId)]);
  const c = applyContent(b, boardId);
  prevMoney = null;
  tl.clear();
  /* CDA edition: the 2021+ deck is the default; ?chest=classic plays the
     2008–2021 deck (both ship in the board file, see boards/CARDS-REFERENCE.md) */
  const chest = new URLSearchParams(location.search).get('chest') === 'classic' ? c.chestClassic : c.chest;
  /* the jail's name comes from the merged board, so a board-room rename of
     the jail tile reaches the engine's messages too */
  const jailTile = c.board.find(t => t.t === 'jail');
  game = new Game({ board: c.board, chance: c.chance, chest, players, jailName: (jailTile && jailTile.n) || b.jailName });
  view = snapshot(game); // the opening position — everything after it is a beat
  wireGame(game);
  showScreen('game');
  buildBoard();
  restDice(3, 4); // the dice are on the table before anyone throws them
  logLine(`New ${applyMeta(b, boardId).name} board. ${fmt(1500 * SCALE)} each. Buy the areas, keep the crown.`, 'info');
  paint();
  showIntro();
}

/* game-start transition: the board name and the drivers sweep in, then the board is revealed */
let introTimer = null;
function showIntro() {
  const boardName = applyMeta(BOARDS[boardId], boardId).name.toUpperCase();
  $('#intro-board').textContent = boardName + ' BOARD';
  $('#artword').textContent = boardName;
  $('#intro-players').innerHTML = game.players
    .map((p, i) => `<span class="ip" style="animation-delay:${0.35 + i * 0.18}s"><b style="color:${PC[i]}">${p.token}</b> ${esc(p.name)}${p.ai ? ' <span class="ai-tag">COM</span>' : ''}</span>`).join('');
  openDlg('#dlg-intro');
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(introTimer);
    closeDlg('#dlg-intro');
    pumpAI(); // a driver on seat one starts straight away
    // hotseat: no handoff for the first player — they already hold the device
  };
  $('#dlg-intro').onclick = finish;
  clearTimeout(introTimer);
  introTimer = setTimeout(finish, 2600);
}

/* ================= engine events → timeline beats =================
   Every event becomes a beat, queued in the order the engine emitted it.
   Because beats play one at a time, the screen replays the turn as a story
   instead of a result: dice settle, piece walks, tile shakes, coin crosses,
   balance drops. The `state` beats are the only thing that changes what is
   displayed, and each one waits for the animation before it. */
function wireGame(g) {
  const beat = b => tl.push(b);

  g.on('log', e => beat({ tag: 'log', ms: 0, play: () => logLine(e.msg, e.kind) }));

  /* A cue is a beat like any other. If audio.js already knows how long this
     label's clip runs, the beat holds for it, so a spoken line finishes
     before the next thing happens and two cues never overlap. With no files
     recorded the hold is zero and the game runs exactly as it does today. */
  g.on('sfx', label => beat({ tag: 'sfx', ms: () => cueLength(label), play: () => {
    play(label); // localized banter — see audio/README.md
    /* text pools share the audio label namespace (event.<label>): every moment
       that can have a sound can have a slang line, from state or shared tier */
    const line = drawLine(boardId, 'event.' + label);
    if (line) logLine(line.text, 'banter');
  } }));

  g.on('dice', e => beat({ tag: 'dice', ms: BEAT.dice, play: () => {
    showDice(e.d1, e.d2);
    (window.__rollTimes || (window.__rollTimes = [])).push(Date.now());
  } }));

  g.on('card', e => beat({ tag: 'card', ms: 0, play: () => { pendingCard = e; } }));

  /* the walk only knows its length when it starts — the piece may still be
     finishing an earlier move when this beat is queued */
  g.on('move', e => beat({
    tag: 'move',
    ms: () => {
      const cur = tokEls[e.pi] ? +tokEls[e.pi].dataset.tile : e.to;
      const n = e.jump ? 0 : (e.to - cur + 40) % 40;
      return e.jump ? BEAT.jump : n * BEAT.step + BEAT.land;
    },
    play: () => walkToken(e.pi, e.to, e.jump),
  }));

  g.on('flash', i => beat({ tag: 'flash', ms: BEAT.flash, play: () => { pulse(i, 'flash'); celebrateBuy(i); } }));
  g.on('glow', i => beat({ tag: 'glow', ms: BEAT.glow, play: () => pulse(i, 'glow') }));
  g.on('shake', i => beat({ tag: 'shake', ms: BEAT.shake, play: () => pulse(i, 'hit') }));

  g.on('action', e => beat({ tag: 'banner', ms: BEAT.banner, play: () => playAction(e) }));

  g.on('transfer', e => {
    /* every money movement flies a labelled coin: token → token between
       drivers, or token ↔ tile for bank dealings (tax paid into the tax tile,
       salary out of Start, buys/builds into an area, sells/mortgages out).
       A burst — pay-each, a forced liquidation — chains at a quicker beat so
       four coins read as one scramble rather than four separate waits. */
    const chained = tl.tailTag === 'coin';
    beat({ tag: 'coin', ms: chained ? BEAT.coinChain : BEAT.coin, play: () => {
      /* a bank leg with no tile is card money: it rides on the deck at the
         board's centre, where the card was just shown */
      const bank = { x: 50, y: 50 };
      const s = e.from == null ? (e.fromTile != null ? tileCenter(e.fromTile) : bank) : tokPos(posOf(e.from), e.from);
      const d = e.to == null ? (e.toTile != null ? tileCenter(e.toTile) : bank) : tokPos(posOf(e.to), e.to);
      flyCoin(s, d, e.amount);
    } });
  });

  /* THE commit: the only thing that changes what the screen shows, and it
     always rides behind the animation that explains it */
  g.on('state', () => beat({ tag: 'state', ms: BEAT.commit, commit: snapshot(g) }));

  g.on('turn', e => beat({ tag: 'turn', ms: 0, play: () => {
    const tc = $('#turnchip'); tc.classList.remove('turnpop'); void tc.offsetWidth; tc.classList.add('turnpop');
    if (!game.players[e.pi].ai && mode === 'hotseat') handoff();
  } }));

  g.on('over', e => beat({ tag: 'over', ms: 0, play: () => {
    clearTimeout(aiTimer);
    if (e.winner != null) {
      const w = game.players[e.winner];
      $('#win-name').textContent = w.name + (w.ai ? ' (COM)' : '') + ' owns the board';
      $('#win-score').textContent = fmt(game.totalAssets(e.winner) * SCALE) + ' in assets · ' + e.how;
      setTimeout(() => openDlg('#dlg-win'), 900);
    }
    recordScores();
  } }));
}
/* where a token is standing according to the SCREEN, not the engine — a coin
   must leave from where the piece is actually drawn */
function posOf(pi) {
  const el = tokEls[pi];
  if (el && el.dataset.tile !== undefined) return +el.dataset.tile;
  return view ? view.players[pi].pos : game.players[pi].pos;
}

/* ---------- settle: the timeline has drained ----------
   The single place the game is allowed to move on. Everything that asks for
   a decision — the deed card, the drawn card, the auction panel, the centre
   buttons, the next AI step — happens here and nowhere else, which is what
   guarantees nothing is ever decided over a running animation. */
function settle() {
  if (!game || !view) return;
  paint();
  if (game.winner != null) return;

  if (pendingCard) { // the card shows AFTER the count, and stays for the decision
    const e = pendingCard; pendingCard = null;
    if (game.P.ai) { cardFly(e.text, e.deck); setTimeout(() => pumpAI(), ms(1500)); }
    else showCardDialog(e);
    return;
  }
  if (game.phase === 'auction') { renderAuction(); openDlg('#dlg-auction'); }
  else if (game.phase === 'act' && !game.P.ai && game.canBuy()) {
    if ($('#dlg-card').hidden) openCard(game.P.pos, true);
    else refreshDeed();
  } else refreshDeed(); // an open deed re-checks what it now allows
  pumpAI();
}

/* One AI decision, then back to the timeline. ai.js takes exactly one action
   per call; the beats it produces must all play out before it is asked
   again, so the pump is simply "act, then wait for the screen to catch up". */
function pumpAI() {
  clearTimeout(aiTimer);
  if (!game || game.winner != null || !tl.idle()) return;
  const actor = game.phase === 'auction' ? game.players[game.auctionBidder()] : game.P;
  if (!actor.ai) return;
  aiTimer = setTimeout(() => {
    if (!game || game.winner != null || !tl.idle()) return;
    const acted = aiStep(game);
    /* a step that produced no animation (an internal no-op) leaves the
       timeline idle and onIdle will not fire — nudge it so drivers never stall */
    if (acted && tl.idle()) setTimeout(settle, 80);
  }, Math.round(620 * SPEED));
}

/* ---------- pass & play handoff ---------- */
function handoff() {
  const p = game.P;
  $('#handoff-name').textContent = p.name;
  $('#handoff-token').textContent = p.token;
  openDlg('#dlg-handoff');
  $('#handoff-ready').onclick = () => { closeDlg('#dlg-handoff'); paint(); };
}

/* ================= board rendering ================= */
const tileEls = [];
function sideOf(i) {
  if (i === 0) return 'corner-go';
  if (i === 10) return 'corner-jail';
  if (i === 20) return 'corner-park';
  if (i === 30) return 'corner-tojail';
  if (i < 10) return 'side-bottom';
  if (i < 20) return 'side-left';
  if (i < 30) return 'side-top';
  return 'side-right';
}
/* 13x13 grid: thin outer tracks (1 and 13) carry the axis strips; corner
   tracks (2 and 12) are wider; sides fill tracks 3..11. */
function gridPos(i) {
  if (i === 0) return 'grid-column:12;grid-row:12'; // Start, bottom-right
  if (i === 10) return 'grid-column:2;grid-row:12'; // Kirikiri, bottom-left
  if (i === 20) return 'grid-column:2;grid-row:2';  // Lay-by, top-left
  if (i === 30) return 'grid-column:12;grid-row:2'; // Go to Kirikiri, top-right
  if (i < 10) return `grid-column:${12 - i};grid-row:12`;
  if (i < 20) return `grid-column:2;grid-row:${22 - i}`;
  if (i < 30) return `grid-column:${i - 18};grid-row:2`;
  return `grid-column:12;grid-row:${i - 28}`;
}
/* one outer cell per colour group, in that group's colour, labelled with the
   axis of the city it sits on — pink gets its axis, orange its own, and so on */
function renderAxes() {
  const axes = BOARDS[boardId].axes;
  if (!axes) return;
  const board = game.board;
  const sides = [
    { cls: 'bottom', from: 1, to: 9,  dir: '90deg',  pos: (a, b) => `grid-column:${12 - b}/${13 - a};grid-row:13` },
    { cls: 'left',   from: 11, to: 19, dir: '180deg', pos: (a, b) => `grid-column:1;grid-row:${22 - b}/${23 - a}` },
    { cls: 'top',    from: 21, to: 29, dir: '90deg',  pos: (a, b) => `grid-column:${a - 18}/${b - 17};grid-row:1` },
    { cls: 'right',  from: 31, to: 39, dir: '180deg', pos: (a, b) => `grid-column:13;grid-row:${a - 28}/${b - 27}` },
  ];
  sides.forEach(s => {
    const runs = {}; // group → [first, last] tile index on this side
    for (let i = s.from; i <= s.to; i++) {
      const t = board[i];
      if (t.t !== 'p') continue;
      if (!runs[t.g]) runs[t.g] = [i, i];
      else runs[t.g][1] = i;
    }
    Object.entries(runs).forEach(([g, [a, b]]) => {
      const el = document.createElement('div');
      el.className = 'axis axis-' + s.cls;
      el.style.cssText = s.pos(a, b);
      el.style.background = `linear-gradient(${s.dir}, ${BG()[g]}e6, ${BG()[g]}99)`;
      el.textContent = axes[g] || '';
      $('#board').appendChild(el);
    });
  });
}
const CORNER_ICON = { 0: '🏁', 10: '⛓️', 20: '🅿️', 30: '👮' }; // Kirikiri is the prison, not a parking spot
/* Chance shows a question mark; the CDA (Community Chest) tile its plain
   lettered mark — deliberately not an object, so it never reads as a piece.
   Both overridable by a photo uploaded for that tile in the board room. */
const TILE_ICON = { chance: '?', chest: 'CDA' };

function buildBoard() {
  const board = $('#board');
  board.innerHTML = '';
  tileEls.length = 0;
  tokEls.forEach(e => e.remove());
  tokEls.length = 0;
  game.board.forEach((b, i) => {
    const el = document.createElement('button');
    el.className = `tile ${sideOf(i)}`;
    el.style.cssText = gridPos(i);
    el.dataset.i = i;
    el.setAttribute('aria-label', b.n);
    const cardArt = (b.t === 'chance' || b.t === 'chest') ? imageUrl(boardId, b.label) : null;
    const art = CORNER_ICON[i] ? `<div class="ticon">${CORNER_ICON[i]}</div>`
      : (b.t === 'chance' || b.t === 'chest')
        ? (cardArt
          ? `<img class="tileimg" src="${cardArt}" alt="" loading="lazy">`
          : `<div class="ticon ${b.t === 'chance' ? 'qmark' : 'cda'}">${TILE_ICON[b.t]}</div>`)
        : '';
    el.innerHTML = `<div class="band"></div><div class="tname">${b.n}</div>
      <div class="tprice">${(b.t === 'p' || b.t === 'tax') ? fmt(b.p * SCALE) : b.t === 'rail' ? fmt(200 * SCALE) : b.t === 'util' ? fmt(150 * SCALE) : ''}</div>
      ${art}
      <div class="tflags"></div>`;
    /* a tile only answers an idle screen — mid-animation the deed would
       show a result the board has not got round to showing yet */
    el.onclick = () => {
      if (!tl.idle()) return;
      openCard(i, i === game.P.pos && game.phase === 'act' && !game.P.ai && game.canBuy());
    };
    board.appendChild(el);
    tileEls.push(el);
  });
  renderAxes();
}

function pulse(i, cls) {
  const el = tileEls[i];
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
}

/* a purchase celebration: gold ring burst + a rising confetti pop on the tile */
function celebrateBuy(i) {
  const el = tileEls[i];
  if (!el) return;
  el.classList.remove('celebrate'); void el.offsetWidth; el.classList.add('celebrate');
  setTimeout(() => el.classList.remove('celebrate'), ms(1300));
  const pop = document.createElement('span');
  pop.className = 'buypop'; pop.textContent = '🎉';
  el.appendChild(pop);
  setTimeout(() => pop.remove(), ms(1300));
}

/* ---------- action feed: every move gets a visible cue ----------
   Any player's action — buy, build, bid, trade, rent, jail — raises a banner
   over the board naming the actor, pops an emoji above their token and makes
   the tile(s) involved react. Actions queue so a burst (bid, bid, win) plays
   one at a time, each owning a beat of the timeline, so nothing happens
   silently and nothing happens twice at once. */
const ACT_ICON = {
  buy: '💰', bid: '🔨', auction: '🔨', sold: '🔨', pass: '✖️', nobid: '🚫', build: '🏗️', sell: '🏚️',
  mortgage: '📉', redeem: '🏦', trade: '🤝', offer: '🤝', rent: '💸', tax: '🧾', jail: '⛓️', free: '🕊️',
  jailcard: '🃏', bust: '💥', gain: '💵', interest: '🏦',
};
/* The banner owns one beat of timeline time but stays on screen a little
   longer than that, so the coin it announces is already flying while the
   headline is still readable. */
const ACT_HOLD = 1300, ACT_OUT = 300;
let bannerTimer = null;
function playAction(e) {
  const el = $('#banner'), p = e.pi != null ? game.players[e.pi] : null; // nobid has no actor
  const actor = p ? `<span class="b-actor"><span class="odot" style="background:${PC[e.pi]}"></span>${esc(p.token)} <b style="color:${PC[e.pi]}">${esc(p.name)}</b></span>` : '';
  el.innerHTML = `${actor}
    <span class="b-ico">${ACT_ICON[e.kind] || '•'}</span><span class="b-txt">${esc(e.text)}</span>`;
  el.classList.remove('on', 'out'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.classList.remove('on', 'out'), ACT_OUT);
  }, Math.round(ACT_HOLD * SPEED));
  const icon = ACT_ICON[e.kind] || '•';
  if (p) tokPop(e.pi, icon);
  if (e.kind === 'bust' && tokEls[e.pi]) tokEls[e.pi].classList.add('dead');
  if (e.kind === 'trade' && e.tile != null && e.tile2 != null) deedSwap(e.tile, e.tile2);
  if (e.tile != null) tileReact(e, e.tile);
  if (e.tile2 != null) tileReact(e, e.tile2);
  /* areas changing hands at once (bankruptcy): each one is claimed in turn,
     so a collapse reads as a cascade rather than a single repaint */
  if (e.tiles) e.tiles.forEach((t, k) => setTimeout(() => {
    pulse(t, 'flash');
    if (e.pi != null) tilePop(t, '💥');
  }, ms(180 + k * 130)));
}
/* how the tile a thing happened on reacts (buy/rent already pulse via their own events) */
function tileReact(e, i) {
  if (e.kind === 'build') { pulse(i, 'buildpop'); tilePop(i, '🏠'); }
  else if (e.kind === 'sell') { pulse(i, 'buildpop'); tilePop(i, '🏚️'); }
  else if (e.kind === 'mortgage') { pulse(i, 'mortpop'); tilePop(i, '📉'); }
  else if (e.kind === 'redeem') { pulse(i, 'flash'); tilePop(i, '🏦'); }
  else if (e.kind === 'interest') { pulse(i, 'mortpop'); tilePop(i, '🏦'); }
  else if (e.kind === 'trade') { pulse(i, 'flash'); }
  else if (e.kind === 'bid') { pulse(i, 'hit'); tileGavel(i); }
  else if (e.kind === 'sold') { pulse(i, 'flash'); tileGavel(i); setTimeout(() => soldStamp(i), ms(550)); }
  else if (e.kind === 'tax') { tilePop(i, '🧾'); pulse(i, 'hit'); }
  else if (e.kind === 'jail') { tilePop(i, '⛓️'); barTile(i); }
  else if (e.kind === 'free') { pulse(i, 'flash'); tilePop(i, '🕊️'); }
  else if (e.kind === 'gain') tileText(i, '💵 salary');
}
/* auction theatre: every bid gets a gavel swung down onto the lot, and the
   win gets a SOLD stamp pressed over it a beat after the gavel lands */
function tileGavel(i) {
  const c = tileCenter(i);
  const g = document.createElement('span');
  g.className = 'gavel'; g.textContent = '🔨';
  g.style.left = c.x + '%'; g.style.top = c.y + '%';
  $('#toklayer').appendChild(g);
  setTimeout(() => g.remove(), ms(900));
}
function soldStamp(i) {
  const c = tileCenter(i);
  const s = document.createElement('span');
  s.className = 'soldstamp'; s.textContent = 'SOLD';
  s.style.left = c.x + '%'; s.style.top = c.y + '%';
  $('#toklayer').appendChild(s);
  setTimeout(() => s.remove(), ms(1600));
}
/* an emoji that floats up from a token or a tile */
function tokPop(pi, icon) {
  const el = tokEls[pi];
  if (!el) return;
  const pop = document.createElement('span');
  pop.className = 'tokpop'; pop.textContent = icon;
  el.appendChild(pop);
  setTimeout(() => pop.remove(), ms(1200));
}
function tilePop(i, icon) {
  const el = tileEls[i];
  if (!el) return;
  const pop = document.createElement('span');
  pop.className = 'buypop'; pop.textContent = icon;
  el.appendChild(pop);
  setTimeout(() => pop.remove(), ms(1300));
}

/* ---------- money in motion ----------
   A labelled coin glides between two board points — token to token for a
   payment between drivers, tile to token (or back) for anything the bank
   pays or collects at a place. The coin owns its beat: the balances it
   carries only change when the state commit behind it lands, so money is
   always seen to travel before it is seen to arrive. */
function flyCoin(s, d, amount) {
  const chip = document.createElement('span');
  chip.className = 'mfly';
  chip.innerHTML = `🪙 <b>${fmt(amount * SCALE)}</b>`;
  chip.style.left = s.x + '%'; chip.style.top = s.y + '%';
  chip.style.transitionDuration = Math.round(620 * SPEED) + 'ms';
  $('#toklayer').appendChild(chip);
  requestAnimationFrame(() => requestAnimationFrame(() => { // commit the start point, then glide
    chip.style.left = d.x + '%'; chip.style.top = d.y + '%';
  }));
  setTimeout(() => chip.classList.add('land'), Math.round(640 * SPEED));
  setTimeout(() => chip.remove(), Math.round(1100 * SPEED));
}

/* Tiles paint from the snapshot, never from the live board: ownership,
   houses and the mortgage flag are exactly what the last committed beat
   said they were. Only a tile's unchanging half — its name, colour group,
   kind — is read off the board.

   Every difference between this snapshot and the one before it is also
   REVEALED rather than swapped in: the colour washes across a tile that
   changed hands, a house grows out of the roofline, the colour drains out
   of one being mortgaged. The beat before explained why; this is the
   result arriving. */
let paintedBoard = null, paintedSupply = null;
function renderTiles() {
  const sup = $('#supply'); // the bank's building supply is public — shortages are part of the game
  if (sup) {
    const txt = `🏠 ${view.houses} · 🏨 ${view.hotels}`;
    if (paintedSupply !== null && paintedSupply !== txt) {
      sup.classList.remove('tick'); void sup.offsetWidth; sup.classList.add('tick');
    }
    sup.textContent = txt;
    paintedSupply = txt;
  }
  const prev = paintedBoard;
  game.board.forEach((b, i) => {
    const v = view.board[i];
    const p = prev && prev[i];
    const el = tileEls[i];
    const band = el.querySelector('.band');
    band.style.background = b.g ? BG()[b.g] : (b.t === 'rail' || b.t === 'util') ? '#5d6b70' : 'transparent';
    const newOwner = p && p.o !== v.o && v.o != null;
    const grew = p && v.h > p.h;
    const flags = el.querySelector('.tflags');
    let f = '';
    if (v.o != null) f += `<span class="odot${newOwner ? ' fresh' : ''}" style="background:${PC[v.o]}"></span>`;
    if (v.mortgaged) f += `<span class="mort">M</span>`;
    if (v.h) f += `<span class="houses${grew ? ' grew' : ''}">${v.h === 5 ? '🏨' : '🏠'.repeat(v.h)}</span>`;
    flags.innerHTML = f;
    el.classList.toggle('owned', v.o != null);
    el.classList.toggle('mortgaged', v.mortgaged);
    if (!p) return;
    if (newOwner) claimTile(i, PC[v.o]);
    if (v.h === 5 && p.h === 4) el.classList.add('hotelup'), setTimeout(() => el.classList.remove('hotelup'), ms(800));
    if (v.h < p.h) houseLeaves(i);
    if (v.mortgaged !== p.mortgaged) drainTile(i, v.mortgaged);
  });
  paintedBoard = view.board.map(v => ({ o: v.o, h: v.h, mortgaged: v.mortgaged }));
}
const ms = n => Math.max(1, Math.round(n * SPEED));
/* a one-shot overlay that removes itself — the shape every reveal takes */
function overlay(i, cls, life, text, varName, varValue) {
  const el = tileEls[i];
  if (!el) return null;
  const s = document.createElement('span');
  s.className = cls;
  if (text) s.textContent = text;
  if (varName) s.style.setProperty(varName, varValue);
  el.appendChild(s);
  setTimeout(() => s.remove(), ms(life));
  return s;
}
function claimTile(i, colour) { overlay(i, 'claimer', 820, '', '--claim', colour); }
function houseLeaves(i) { overlay(i, 'leaving', 560, '🏠'); }
function drainTile(i, on) {
  const el = tileEls[i];
  if (!el) return;
  const cls = on ? 'draining' : 'undraining';
  el.classList.remove('draining', 'undraining'); void el.offsetWidth; el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms(760));
  if (on) overlay(i, 'mstamp', 1200, 'M');
}
function barTile(i) { overlay(i, 'bars', 1200); }
function tileText(i, text, bad) { overlay(i, 'tiletext' + (bad ? ' bad' : ''), 1400, text); }
/* two title deeds cross over the board and swap places */
function deedSwap(x, y) {
  const a = tileCenter(x), b = tileCenter(y);
  const colour = (t) => game.board[t].g ? BG()[game.board[t].g] : '#5d6b70';
  [[a, b, colour(x)], [b, a, colour(y)]].forEach(([s, d, c]) => {
    const card = document.createElement('span');
    card.className = 'deedfly';
    card.style.setProperty('--claim', c);
    card.style.left = s.x + '%'; card.style.top = s.y + '%';
    $('#toklayer').appendChild(card);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      card.style.left = d.x + '%'; card.style.top = d.y + '%';
    }));
    setTimeout(() => card.remove(), ms(900));
  });
}

/* ---------- tokens: big, slow gliding across the board ---------- */
const tokEls = [];
let pendingCard = null; // the drawn card, held until the piece has arrived

/* the drawn card as a staying dialog — tap anywhere to accept and apply it */
function showCardDialog(e) {
  /* a flavor line from the card.<deck>.flavor pool, if either tier has one */
  const flavor = drawLine(boardId, 'card.' + e.deck + '.flavor');
  $('#cardfly-box').innerHTML = `<div class="cf-card ${e.deck}">
    <div class="cf-label">${e.deck === 'chance' ? 'Chance' : 'CDA meeting'}</div>
    <div class="cf-text">${esc(e.text)}</div>
    ${flavor ? `<div class="cf-flavor">${esc(flavor.text)}</div>` : ''}
    <div class="cf-tap">tap to continue</div></div>`;
  openDlg('#dlg-cardfly');
}
function tileCenter(i) {
  const b = $('#board'), t = tileEls[i];
  const br = b.getBoundingClientRect(), tr = t.getBoundingClientRect();
  if (!br.width) return { x: 50, y: 50 }; // pre-layout (tests)
  return { x: (tr.left - br.left + tr.width / 2) / br.width * 100,
           y: (tr.top - br.top + tr.height / 2) / br.height * 100 };
}
function tokPos(i, pi) { // fan out multiple tokens on one tile — small enough
  // to keep every token clearly inside its tile (a tile is ~7.7% of the board)
  const c = tileCenter(i);
  return { x: c.x + (pi % 2) * 3.2 - 1.6, y: c.y + Math.floor(pi / 2) * 3.2 - 1.6 };
}
function createTokens() {
  const layer = $('#toklayer');
  layer.innerHTML = '';
  tokEls.length = 0;
  (view ? view.players : game.players).forEach((q, pi) => {
    const s = document.createElement('span');
    s.className = 'tok';
    s.textContent = q.token;
    s.dataset.tile = q.pos;
    s.dataset.slug = slugOf(q.token);
    const p = tokPos(q.pos, pi);
    s.style.left = p.x + '%';
    s.style.top = p.y + '%';
    layer.appendChild(s);
    tokEls.push(s);
  });
}
function walkToken(pi, to, jump) {
  const el = tokEls[pi];
  if (!el) { createTokens(); return; }
  const cur = +el.dataset.tile || 0;
  el.dataset.tile = to;
  const slug = el.dataset.slug || 'default';
  const anim = TOKANIM[slug] || 'anim-carry';
  const stepMs = Math.max(40, Math.round(BEAT.step * SPEED));
  el.style.transitionDuration = Math.round(stepMs * 0.92) + 'ms'; // the glide fills its step
  const place = t => { const p = tokPos(t, pi); el.style.left = p.x + '%'; el.style.top = p.y + '%'; };
  const arrive = () => {
    el.classList.remove(anim);
    el.classList.remove('landed'); void el.offsetWidth; el.classList.add('landed');
    play(`token-${slug}-stop`);
  };
  if (jump) {
    el.classList.add('blink'); place(to);
    setTimeout(() => { el.classList.remove('blink', 'landed'); }, Math.round(500 * SPEED));
    play(`token-${slug}-stop`);
    return;
  }
  const n = (to - cur + 40) % 40;
  if (!n) return;
  el.classList.add(anim);
  play(`token-${slug}-move`);
  let k = 0;
  const step = () => {
    k++;
    place((cur + k) % 40);
    if (k < n) setTimeout(step, stepMs); // slow glide, tile to tile
    else arrive();
  };
  setTimeout(step, Math.round(60 * SPEED));
}

/* ---------- centre: 3D dice + actions ---------- */
/* a real cube: 6 pip faces on a preserve-3d box; a roll spins it several
   turns then settles with the thrown value facing the player. */
/* Each dice skin is a full look: body gradient, edge colour, edge roundness,
   pip colour and a surface texture (speckle / sheen / stamp). */
const SKIN_STYLE = {
  clay:    { d1: '#e8a87c', d2: '#c8794a', edge: '#7a3b1e', pip: '#6e2a10', rad: '18%', tex: 'radial-gradient(rgba(255,255,255,.28) 1px, transparent 1.4px)', texo: '.55', texsize: '6px 6px' },
  gold:    { d1: '#fbf6e3', d2: '#e7d8a8', edge: '#b8912f', pip: '#c9a227', rad: '7%',  tex: 'linear-gradient(135deg, rgba(255,255,255,.7), transparent 46%)', texo: '.8', texsize: 'auto' },
  adinkra: { d1: '#f3ead2', d2: '#e0cfa6', edge: '#2e8b57', pip: '#2e6b47', rad: '13%', tex: 'repeating-linear-gradient(45deg, rgba(46,107,71,.20) 0 2px, transparent 2px 7px)', texo: '.7', texsize: 'auto' },
  jade:    { d1: '#46b984', d2: '#1c7350', edge: '#0c4530', pip: '#f2fff8', rad: '24%', tex: 'linear-gradient(135deg, rgba(255,255,255,.5), transparent 52%)', texo: '.7', texsize: 'auto' },
  onyx:    { d1: '#41474e', d2: '#12161a', edge: '#000000', pip: '#e8c15a', rad: '5%',  tex: 'linear-gradient(135deg, rgba(255,255,255,.4), transparent 42%)', texo: '.85', texsize: 'auto' },
  cowrie:  { d1: '#f7e8ca', d2: '#d8bb8b', edge: '#8a6a3a', pip: '#5a3d1a', rad: '32%', tex: 'radial-gradient(rgba(90,61,26,.20) 1px, transparent 1.3px)', texo: '.55', texsize: '5px 5px' },
};
const FACE_ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const pipGrid = n => { let s = ''; for (let i = 0; i < 9; i++) s += `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`; return s; };
const dieHTML = () => `<div class="die3d"><div class="diebox">${
  [[1, 'front'], [6, 'back'], [3, 'right'], [4, 'left'], [5, 'top'], [2, 'bottom']]
    .map(([n, c]) => `<div class="face ${c}">${pipGrid(n)}</div>`).join('')}</div></div>`;
let diceBuilt = false, spin = 0;
/* The dice sit on the board from the first moment, wearing the chosen skin
   and waiting to be tapped — an empty centre gives a player nothing to aim
   at, and the dice are the one control that is always there. */
function buildDice() {
  const d = $('#dice');
  if (!diceBuilt) { d.innerHTML = dieHTML() + dieHTML(); diceBuilt = true; }
  const s = SKIN_STYLE[me.dice] || SKIN_STYLE.clay;
  const set = (k, v) => d.style.setProperty(k, v);
  set('--pip', s.pip); set('--die1', s.d1); set('--die2', s.d2);
  set('--die-edge', s.edge); set('--die-radius', s.rad);
  set('--die-tex', s.tex); set('--die-tex-o', s.texo); set('--die-texsize', s.texsize);
  return d;
}
function restDice(a, b) { // show a pair without throwing them
  const cubes = buildDice().querySelectorAll('.diebox');
  [a, b].forEach((v, i) => {
    const [rx, ry] = FACE_ROT[v];
    cubes[i].style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  });
}
function showDice(a, b) {
  const d = buildDice();
  spin += 2; // two extra full turns each roll, always forward
  const cubes = d.querySelectorAll('.diebox');
  [a, b].forEach((v, i) => {
    const [rx, ry] = FACE_ROT[v];
    const box = cubes[i];
    box.style.transition = 'none';
    box.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; // reset without spin-back
    void box.offsetWidth;
    box.style.transition = `transform ${ms(950)}ms cubic-bezier(.18,.7,.25,1)`;
    box.style.transform = `rotateX(${rx + 360 * spin}deg) rotateY(${ry + 360 * spin}deg)`;
  });
  d.classList.remove('throwing'); void d.offsetWidth; d.classList.add('throwing');
  setTimeout(() => d.classList.remove('throwing'), ms(950));
}

function renderCentre() {
  if (!game) return;
  /* a decision is only ever offered to an idle screen: while any beat is
     still playing there are no buttons to click and no stale prompt */
  if (!tl.idle()) { $('#actions').innerHTML = ''; $('#dock').hidden = true; return; }
  const p = game.P;
  const turn = $('#turnchip');
  turn.innerHTML = `<span class="odot" style="background:${PC[game.cur]}"></span> ${esc(p.name)}${p.ai ? ' <span class="ai-tag">COM</span>' : ''}`;
  $('#turnchip').classList.toggle('mine', !p.ai);
  const a = game.legalActions();
  renderDock(a, p);
  const act = $('#actions');
  act.innerHTML = '';
  const btn = (label, cls, fn, dis) => {
    const b = document.createElement('button');
    b.className = cls; b.textContent = label; b.disabled = !!dis;
    b.onclick = fn; act.appendChild(b); return b;
  };
  if (a.auction) { // live auction takes over the centre
    renderAuction();
    openDlg('#dlg-auction');
    $('#prompt').textContent = `Auction at ${game.board[a.auction.tile].n}.`;
    return;
  }
  if (!$('#dlg-auction').hidden) { closeDlg('#dlg-auction'); clearBidRing(); }
  if (game.winner != null) {
    btn('Play again', 'go big', () => location.reload());
    $('#prompt').textContent = 'Game over — check the leaderboard.';
    return;
  }
  if (game.phase === 'card') { $('#prompt').textContent = `${p.name} draws a card…`; return; }
  if (p.ai) { $('#prompt').textContent = `${p.name} is thinking…`; return; }
  if (game.phase === 'roll') {
    $('#prompt').textContent = p.inJail ? 'You are in the traffic jam.' : 'Your turn — roll the dice.';
    btn('🎲 Roll', 'go big', () => game.roll());
    if (p.inJail) { // a kept Get Out Free card first, then the fee — always shown, greyed with a reason when short
      if (a.useJailCard) btn('🃏 Play Get Out Free card', 'go big', () => game.useJailCard());
      const canPay = p.money >= JAIL_PAY;
      btn(`Pay ${fmt(JAIL_PAY * SCALE)} & walk`, 'ghost', () => game.payJail(), !canPay);
      if (!canPay) {
        const w = document.createElement('div');
        w.className = 'actwhy';
        w.textContent = `You can’t afford the fee — raise funds from Manage areas, or keep trying for doubles.`;
        act.appendChild(w);
      }
    }
  } else if (a.buy) {
    /* standing on an unowned area: the transaction must be concluded first —
       no rolling again or ending the turn until you buy it or send it to auction.
       Short of cash? The deed itself offers the raise-funds routes. */
    const short = p.money < game.priceOf(game.board[p.pos]);
    $('#prompt').textContent = `You landed on ${game.board[p.pos].n} — ${short ? 'raise funds to buy it, or send it to auction.' : 'buy it or send it to auction.'}`;
    btn('View the deed', 'go big', () => openCard(p.pos, true));
  } else {
    $('#prompt').textContent = 'Your business, then end the turn.';
    if (a.extraRoll) btn('🎲 Roll again', 'go', () => game.roll());
    else btn('End turn', 'ghost', () => game.endTurn());
  }
}

/* Side dock: turn-wide actions that aren't tied to where you landed —
   manage holdings, raise money (mortgage/sell), make offers. Shows only on
   the human's turn when there is something to do. */
function renderDock(a, p) {
  const dock = $('#dock');
  const owns = game.board.some(b => b.o === game.cur);
  const show = game.winner == null && !p.ai && game.phase !== 'auction'
    && game.phase !== 'card' && owns;
  markTab('areas', show); // on a phone the dock lives behind a tab — flag it
  if (!show) { dock.hidden = true; dock.innerHTML = ''; return; }
  dock.hidden = false;
  dock.innerHTML = `<h3>Your move</h3>
    <p class="dockhint">Not tied to this roll — open to you any time on your turn.</p>
    <button class="ghost" id="dock-manage">🏠 Manage areas</button>
    ${a.trade ? '<button class="ghost" id="dock-trade">🤝 Make an offer</button>' : ''}
    <p class="docksub">Every move you own is listed there — the greyed ones say why.</p>`;
  $('#dock-manage').onclick = () => openManage();
  if (a.trade) $('#dock-trade').onclick = () => openTrade();
}

/* live auction panel — who leads, whose call, Bid/Pass for humans */
let lastAucHigh = null, lastBidder = null;
function clearBidRing() { tokEls.forEach(t => t.classList.remove('bidding')); lastBidder = null; }
function renderAuction() {
  const a = game.legalActions();
  if (!a.auction) { lastAucHigh = null; clearBidRing(); return; }
  const { bidder, bid, high, highBy, tile } = a.auction;
  const b = game.board[tile], q = game.players[bidder];
  $('#auc-body').innerHTML = `
    <div class="aucprop"><span class="hband" style="background:${b.g ? BG()[b.g] : '#5d6b70'}"></span>
      <b>${esc(b.n)}</b><span class="fnote">worth ${fmt(game.priceOf(b) * SCALE)}</span></div>
    <div class="auchigh">${high ? `${esc(game.players[highBy].name)} leads with <b>${fmt(high * SCALE)}</b>` : 'No bids yet — open the bidding.'}</div>
    ${!q.ai && bidder === game.declinedBy ? `<div class="auchint">You passed on this — you can still win it here for less.</div>` : ''}
    <div class="aucturn">${q.ai ? `${esc(q.name)} is deciding…` : `<b>${esc(q.name)}</b>, it’s your call.`}</div>
    ${q.ai ? '' : `<div class="cardacts">
      <button class="go big" id="auc-bid" ${q.money >= bid ? '' : 'disabled'}>Bid ${fmt(bid * SCALE)}</button>
      <button class="ghost" id="auc-pass">Pass</button></div>
      ${q.money >= bid ? '' : `<div class="aucwhy">You can’t afford this bid — pass now, or raise funds after the auction.</div>`}`}`;
  if (high !== lastAucHigh) { // a fresh bid pops the lead line — the room sees it
    const h = $('#auc-body').querySelector('.auchigh');
    if (h) h.classList.add('aucpop');
    lastAucHigh = high;
  }
  if (bidder !== lastBidder) { // the call moves: ring the bidder's token, slide the line in
    tokEls.forEach((t, i) => t.classList.toggle('bidding', i === bidder));
    const at = $('#auc-body').querySelector('.aucturn');
    if (at) at.classList.add('aucslide');
    lastBidder = bidder;
  }
  /* the bid itself raises beats; the next bidder is asked when they finish */
  if (!q.ai) {
    $('#auc-bid').onclick = () => game.auctionBid();
    $('#auc-pass').onclick = () => game.auctionPass();
  }
}

/* ---------- side panels ---------- */
let prevMoney = null;
function renderPlayers() {
  const el = $('#players');
  /* the heading belongs to the wide layout; on a phone this same element is
     a swipeable strip of chips and a heading would just eat a row */
  el.innerHTML = '<h3 class="wide-only">Drivers</h3>' + view.players.map((q, i) => `
    <div class="prow${i === view.cur ? ' cur' : ''}${q.dead ? ' dead' : ''}">
      <span class="odot" style="background:${PC[i]}"></span>
      <span class="ptok">${q.token}</span>
      <span class="pname">${esc(q.name)}${q.ai ? ' <span class="ai-tag">COM</span>' : ''}${q.jailCards ? ` <span class="jcard" title="Get Out of Jail Free cards held">🃏${q.jailCards}</span>` : ''}</span>
      <span class="pamt ${q.money < 100 ? 'low' : ''}">${fmt(q.money * SCALE)}</span>
      <span class="ppos">${q.dead ? 'out' : q.inJail ? '⛓️ ' + view.jailName : game.board[q.pos].n}</span>
    </div>`).join('');
  /* flash every balance that just moved — up gold, down red — and float the
     amount. The snapshot only reaches here once the coin that carried the
     money has already crossed the board, so the bump is always the last
     thing to happen, never the first. */
  if (prevMoney) view.players.forEach((q, i) => {
    if (q.money !== prevMoney[i]) bumpBalance(i, q.money - prevMoney[i]);
  });
  prevMoney = view.players.map(q => q.money);
}
/* the balance-row animation itself: the whole row takes the hit or swells,
   the figure flashes, and the amount floats off it. This runs at the commit,
   which is always after the coin has finished crossing the board. */
function bumpBalance(pi, delta) {
  const rows = $('#players').querySelectorAll('.prow');
  const amt = $('#players').querySelectorAll('.pamt')[pi];
  if (!amt || !delta) return;
  const row = rows[pi];
  if (row) {
    const cls = delta > 0 ? 'gained' : 'recoil';
    row.classList.remove('recoil', 'gained'); void row.offsetWidth; row.classList.add(cls);
    setTimeout(() => row.classList.remove(cls), ms(600));
  }
  amt.classList.remove('money-up', 'money-down'); void amt.offsetWidth;
  amt.classList.add(delta > 0 ? 'money-up' : 'money-down');
  const chip = document.createElement('span');
  chip.className = 'mchg ' + (delta > 0 ? 'up' : 'down');
  chip.textContent = (delta > 0 ? '+' : '−') + fmt(Math.abs(delta) * SCALE);
  amt.appendChild(chip);
  setTimeout(() => chip.remove(), ms(1150));
}
function renderHoldings() {
  const el = $('#holdings');
  const pi = mode === 'solo' ? 0 : view.cur; // in hotseat, show whoever is playing
  const mine = game.board.map((b, i) => ({ b, i, v: view.board[i] })).filter(x => x.v.o === pi);
  let h = `<h3>${mode === 'solo' ? 'Your areas' : view.players[pi].name + '’s areas'}</h3>`;
  if (!mine.length) h += '<p class="fnote">Nothing yet — buy what you land on.</p>';
  else h += mine.map(({ b, v }) =>
    `<div class="hrow"><span class="hband" style="background:${b.g ? BG()[b.g] : '#5d6b70'}"></span>
      <span class="hname">${b.n}${v.h ? (v.h === 5 ? ' 🏨' : ' 🏠' + v.h) : ''}${v.mortgaged ? ' <span class="mort">M</span>' : ''}</span>
      <span class="hrent">${v.mortgaged ? 'mortgaged' : fmt(v.rent * SCALE)}</span></div>`).join('');
  el.innerHTML = h;
}
function logLine(msg, kind) {
  const cls = 'l-' + (kind || 'info');
  const el = $('#log');
  const d = document.createElement('div');
  d.className = cls;
  d.textContent = msg;
  el.prepend(d);
  while (el.children.length > 80) el.removeChild(el.lastChild);
  /* the phone has no room for a log column, so the newest lines run in the
     space the square board leaves under it — newest at the bottom, where
     the eye already is */
  const t = $('#ticker');
  const line = document.createElement('div');
  line.className = cls;
  line.textContent = msg;
  t.appendChild(line);
  while (t.children.length > 6) t.removeChild(t.firstChild);
}

/* paint everything the screen shows, from `view` — the committed snapshot */
function paint() {
  if (!game || !view) return;
  if (!tokEls.length) createTokens();
  renderTiles(); renderPlayers(); renderHoldings(); renderCentre();
}

/* ================= overlays (plain divs — no native <dialog>) ================= */
const DLGS = ['#dlg-card', '#dlg-manage', '#dlg-trade', '#dlg-board', '#dlg-handoff', '#dlg-rules', '#dlg-auction'];
let cardPending = false; // a deed open with Buy/Auction — the decision is forced
let cardTile = null;     // the lot awaiting that decision, so raised funds can re-enable Buy
let ownTile = null;      // an owned area's deed open with its action list
/* a dialog always wins the screen: on a phone it is itself a bottom sheet,
   so any open panel sheet gets out of the way first */
function openDlg(sel) { closeSheets(); $(sel).hidden = false; }
function closeDlg(sel) { $(sel).hidden = true; if (sel === '#dlg-card') { cardPending = false; cardTile = null; ownTile = null; } }
function closeAnyDlg() {
  /* close the topmost dialog; the pending deed itself only closes by deciding */
  const s = [...DLGS].reverse().find(d => !$(d).hidden);
  if (!s) return false;
  if (s === '#dlg-card' && cardPending) return false; // must buy or auction first
  closeDlg(s); return true;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAnyDlg() || closeSheets(); });
DLGS.forEach(sel => {
  const d = $(sel);
  d.addEventListener('click', e => {
    if (sel === '#dlg-card' && cardPending) return; // clicking the deed while deciding does nothing
    if (e.target === d || e.target.closest('[data-close]')) closeDlg(sel);
  });
});

/* ================= dialogs ================= */
function openCard(i, withActions) {
  const b = game.board[i];
  const head = $('#card-head'), body = $('#card-body');
  let color = 'var(--line)', rows = '', note = '', deed = '';
  if (b.t === 'p') {
    color = BG()[b.g];
    deed = `TITLE DEED · ${BGN()[b.g].toUpperCase()} GROUP`;
    rows = `<div class="cr">Rent <b>${fmt(b.r[0] * SCALE)}</b></div>`;
    for (let k = 1; k <= 4; k++) rows += `<div class="cr">${k} house${k > 1 ? 's' : ''} <b>${fmt(b.r[k] * SCALE)}</b></div>`;
    rows += `<div class="cr">Hotel <b>${fmt(b.r[5] * SCALE)}</b></div><div class="cr sep">House cost <b>${fmt(game.houseCost(b) * SCALE)}</b></div>`;
    rows += `<div class="cr">Mortgage value <b>${fmt(game.mortgageValue(b) * SCALE)}</b></div>`;
    note = `Own all ${BGN()[b.g]} areas — base rent doubles.`;
  } else if (b.t === 'rail') {
    color = '#5d6b70';
    deed = 'TITLE DEED · TRANSPORT HUB';
    rows = `<div class="cr">1 hub <b>${fmt(25 * SCALE)}</b></div><div class="cr">2 hubs <b>${fmt(50 * SCALE)}</b></div>
      <div class="cr">3 hubs <b>${fmt(100 * SCALE)}</b></div><div class="cr">4 hubs <b>${fmt(200 * SCALE)}</b></div>`;
    note = 'Hubs take no houses.';
  } else if (b.t === 'util') {
    color = '#5d6b70';
    deed = 'TITLE DEED · PUBLIC BILL';
    rows = `<div class="cr">Rent <b>4× the dice</b></div><div class="cr">Both bills <b>10× the dice</b></div>`;
    note = 'Bills take no houses.';
  } else if (b.t === 'tax') {
    rows = `<div class="cr">Pay <b>${fmt(b.p * SCALE)}</b> on landing.</div>`;
  } else if (b.t !== 'go') {
    rows = `<div class="cr">No rent here.</div>`;
  }
  head.style.background = color;
  head.innerHTML = `${deed ? `<span class="deed">${deed}</span>` : ''}
    <span class="dname">${b.n}</span>
    ${(b.p || b.t === 'rail') ? `<span class="dprice">${fmt((b.p || 200) * SCALE)}</span>` : ''}`;
  const own = b.o != null
    ? `Held by ${esc(game.players[b.o].name)}${b.h ? (b.h === 5 ? ' · hotel' : ' · ' + b.h + ' houses') : ''}${b.mortgaged ? ' · mortgaged' : ''}`
    : (b.t === 'p' || b.t === 'rail' || b.t === 'util') ? 'Unowned — you may buy it' : '';
  /* uploaded photo (greyed for the old-deed vibe) + the original Monopoly tile */
  const dimg = imageUrl(boardId, b.label);
  const img = dimg ? `<img class="cardimg" src="${dimg}" alt="" loading="lazy">` : '';
  const ref = b.ref
    ? `<div class="cref">Original: <b>${esc(b.ref.name)}</b> — ${esc(b.ref.text)}</div>` : '';
  const mine = b.o === game.cur && game.winner == null;
  const myTurn = mine && !game.P.ai && (game.phase === 'roll' || game.phase === 'act');
  const decide = withActions && game.canBuy() && !game.P.ai;
  body.innerHTML = img + rows + (note ? `<div class="cnote">${note}</div>` : '')
    + (own ? `<div class="cown">${own}</div>` : '') + ref
    + (decide ? '<div id="card-acts"></div>' : '')
    + (myTurn && !decide ? '<div id="card-own-acts"></div>' : '')
    + (mine && !myTurn && !decide ? '<div class="coatip">Transactions on your areas open during your own turn.</div>' : '');
  cardPending = decide;
  cardTile = decide ? i : null;
  ownTile = myTurn && !decide ? i : null;
  openDlg('#dlg-card');
  if (decide) wireCardActs(b);
  if (myTurn && !decide) wireOwnActs(i);
}

/* Every transaction an owned area allows — the FULL list, always. A move that
   money or the rules don't allow stays visible, greyed, with a short reason:
   a locked button explains itself, a missing one leaves you guessing. */
function areaActions(i) {
  const b = game.board[i];
  const a = game.legalActions();
  const acts = [];
  if (b.t === 'p') {
    const cost = game.houseCost(b);
    let why = '';
    if (!game.groupComplete(b, game.cur)) why = `Own all ${game.groupOf(b).length} areas of this colour to build.`;
    else if (b.mortgaged) why = 'Redeem this area first.';
    else if (!game.groupUnmortgaged(b, game.cur)) why = 'A mortgaged area in this group blocks building — redeem it first.';
    else if ((b.h || 0) >= HOUSE_MAX) why = 'This area already has a hotel.';
    else if ((b.h || 0) > Math.min(...game.groupOf(b).map(q => q.h || 0))) why = 'Build evenly — another area here has fewer houses.';
    else if ((b.h || 0) === 4 ? game.hotels === 0 : game.houses === 0) why = `The bank has no ${b.h === 4 ? 'hotels' : 'houses'} left — wait for one to come back.`;
    else if (game.P.money < cost) why = `Needs ${fmt(cost * SCALE)} — you have ${fmt(game.P.money * SCALE)}. Raise funds below.`;
    const bl = (b.h || 0) >= HOUSE_MAX ? '🏨 Hotel already up' : (b.h || 0) === HOUSE_MAX - 1 ? '🏨 Build hotel' : '🏗️ Build house';
    acts.push({ act: 'build', label: bl + ` · ${fmt(cost * SCALE)}`, ok: !why, why });
  }
  if (b.h > 0) {
    const ok = game.canSellAt(i);
    acts.push({ act: 'sell', label: `🏚️ Sell house back · +${fmt(game.houseCost(b) / 2 * SCALE)}`, ok,
      why: ok ? '' : b.h === 5 && game.houses < 4 ? 'The bank has no houses to break the hotel into.' : 'Sell from the most built area in the group first.' });
  }
  if (!b.mortgaged) {
    const ok = game.canMortgageAt(i);
    acts.push({ act: 'mortgage', label: `📉 Mortgage · +${fmt(game.mortgageValue(b) * SCALE)}`, ok, why: ok ? '' : 'Sell the houses on this group first.' });
  } else {
    const c = game.mortgageValue(b) + game.interestOn(b); // the loan plus the bank's 10%
    const ok = game.canUnmortgageAt(i);
    acts.push({ act: 'unmortgage', label: `🏦 Redeem · ${fmt(c * SCALE)}`, ok, why: ok ? '' : `Needs ${fmt(c * SCALE)} — you have ${fmt(game.P.money * SCALE)}.` });
  }
  acts.push({ act: 'trade', label: '🤝 Offer in a trade', ok: a.trade, why: a.trade ? '' : 'No other driver holds areas yet.' });
  return acts;
}
const AREA_FN = {
  build: i => game.build(i), sell: i => game.sellHouse(i),
  mortgage: i => game.mortgage(i), unmortgage: i => game.unmortgage(i),
};
/* the action list inside the deed of an area you hold */
function wireOwnActs(i) {
  const box = $('#card-own-acts');
  const acts = areaActions(i);
  box.innerHTML = `<div class="oahead">Your area — your move</div>` + acts.map((x, k) =>
    `<div class="oarow"><button id="oa-${k}" ${x.ok ? '' : 'disabled'}>${x.label}</button>${x.ok ? '' : `<span class="oawhy">${esc(x.why)}</span>`}</div>`).join('');
  acts.forEach((x, k) => {
    if (!x.ok) return;
    box.querySelector('#oa-' + k).onclick = () => {
      if (x.act === 'trade') { openTrade(i); return; } // the offer dialog opens on top; the deed waits
      AREA_FN[x.act](i);
      openCard(i, false); // the deed updates live: counts, prices, new reasons
    };
  });
}

/* Buy / auction choices, with a change-your-mind step before the auction
   commits: "Send to auction" asks for confirmation and lets you go back.
   Short of the price? The deed offers Raise funds / Make an offer — those
   dialogs open on top, the deed waits behind them, and Buy wakes up the
   moment the money is there. */
function wireCardActs(b) {
  const box = $('#card-acts');
  const price = game.priceOf(b), afford = game.P.money >= price;
  const a = game.legalActions();
  const canRaise = a.mortgage.length || a.sell.length;
  const step = ask => {
    box.innerHTML = ask
      ? `<div class="aconfirm">Put <b>${esc(b.n)}</b> up for auction? Every driver bids for it.</div>
         <div class="cardacts">
           <button class="ghost" id="acts-back">← Back</button>
           <button class="go big" id="acts-yes">Yes, auction it</button></div>`
      : `<div class="cardacts">
           <button class="go big" id="card-buy" ${afford ? '' : 'disabled'}>Buy · ${fmt(price * SCALE)}</button>
           <button class="ghost" id="card-auction">Send to auction</button></div>
         ${afford ? '' : `<div class="caution">You can’t afford it — raise funds from your areas, or it goes to auction.</div>`}
         ${afford || !(canRaise || a.trade) ? '' : `<div class="cardacts raise">
           ${canRaise ? '<button class="ghost" id="card-raise">🏠 Raise funds</button>' : ''}
           ${a.trade ? '<button class="ghost" id="card-trade">🤝 Make an offer</button>' : ''}</div>`}`;
    if (ask) {
      $('#acts-back').onclick = () => step(false);
      $('#acts-yes').onclick = () => { closeDlg('#dlg-card'); game.decline(); };
    } else {
      $('#card-buy').onclick = () => { closeDlg('#dlg-card'); game.buy(); };
      $('#card-auction').onclick = () => step(true);
      if ($('#card-raise')) $('#card-raise').onclick = () => openManage();
      if ($('#card-trade')) $('#card-trade').onclick = () => openTrade();
    }
  };
  step(false);
}
/* after money moves in the background, re-check what an open deed allows —
   a pending purchase (Buy may wake up) or an owned area (reasons may clear) */
function refreshDeed() {
  if ($('#dlg-card').hidden) return;
  if (cardTile != null) wireCardActs(game.board[cardTile]);
  else if (ownTile != null) openCard(ownTile, false);
}

/* the holdings manager: every area you own, every move it allows — locked
   moves greyed with their reason, never hidden */
function openManage() {
  const pi = game.cur;
  const mine = game.board.map((b, i) => ({ b, i })).filter(x => x.b.o === pi);
  $('#manage-body').innerHTML = mine.map(({ b, i }) => {
    const acts = areaActions(i).map(x =>
      `<span class="mact"><button data-act="${x.act}" data-i="${i}" ${x.ok ? '' : 'disabled'}>${x.label}</button>${x.ok ? '' : `<span class="oawhy">${esc(x.why)}</span>`}</span>`).join('');
    return `<div class="mrow"><span class="hband" style="background:${b.g ? BG()[b.g] : '#5d6b70'}"></span>
      <span class="hname">${b.n}${b.h ? (b.h === 5 ? ' 🏨' : ' 🏠' + b.h) : ''}${b.mortgaged ? ' <span class="mort">M</span>' : ''}</span>
      <span class="macts">${acts}</span></div>`;
  }).join('');
  openDlg('#dlg-manage');
  $('#dlg-manage').querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
    const i = +btn.dataset.i;
    if (btn.dataset.act === 'trade') { openTrade(i); return; }
    AREA_FN[btn.dataset.act](i);
    openManage(); // refresh the dialog
    refreshDeed(); // a deed waiting behind this one re-checks affordability
  });
}

/* open the offer dialog; give = an area pre-selected as what you offer */
function openTrade(give) {
  tr = give != null ? { x: give } : {};
  renderTrade();
  openDlg('#dlg-trade');
}
/* cash a human can throw into an offer, in engine units (×₦50,000) */
const TRADE_CASH = [20, 50, 100, 200, 400, 1000];
function renderTrade() {
  const pi = game.cur;
  const live = game.players.map((q, j) => ({ q, j })).filter(x => x.j !== pi && !x.q.dead);
  const mine = game.board.map((b, i) => ({ b, i })).filter(x => x.b.o === pi);
  let h = '';
  if (tr.t == null) {
    h = `<p class="fnote">Pick a driver.</p>` + live.map(x => `<button class="chip" data-t="${x.j}">${x.q.token} ${esc(x.q.name)}</button>`).join('');
  } else if (tr.x == null) {
    h = `<p class="fnote">Pick an area you give to ${esc(game.players[tr.t].name)}.</p>` +
      mine.map(x => `<button class="chip" data-x="${x.i}">${x.b.n}</button>`).join('');
  } else if (tr.y == null) {
    const theirs = game.board.map((b, i) => ({ b, i })).filter(x => x.b.o === tr.t);
    h = `<p class="fnote">You give <b>${game.board[tr.x].n}</b>. Pick an area back from ${esc(game.players[tr.t].name)}.</p>` +
      theirs.map(x => `<button class="chip" data-y="${x.i}">${x.b.n}</button>`).join('');
  } else {
    /* the sweetener: areas rarely balance on their own, so an offer can carry
       cash and a Get Out of Jail Free card either way across the table */
    const them = game.players[tr.t], me = game.P;
    const cash = tr.cash | 0, cards = tr.cards | 0;
    const gap = Math.ceil(game.tradeValue(tr.t, tr.x) - game.tradeValue(tr.t, tr.y));
    const chip = (v, label, on) => `<button class="chip${on ? ' on' : ''}" data-cash="${v}">${label}</button>`;
    h = `<p class="fnote">You give <b>${game.board[tr.x].n}</b> and take <b>${game.board[tr.y].n}</b>
         from ${esc(them.name)}. ${gap < 0
           ? `They value it ${fmt(-gap * SCALE)} higher — sweeten the offer or they will refuse.`
           : 'The areas alone already balance.'}</p>
      <div class="trlab">Add cash</div><div class="trrow">
        ${chip(0, 'None', cash === 0)}
        ${TRADE_CASH.filter(v => v <= me.money).map(v => chip(v, fmt(v * SCALE), cash === v)).join('')}
      </div>
      <div class="trlab">Ask for cash</div><div class="trrow">
        ${TRADE_CASH.filter(v => v <= them.money).map(v => chip(-v, fmt(v * SCALE), cash === -v)).join('')}
      </div>`;
    if (me.jailCards || them.jailCards) h += `<div class="trlab">Jail cards</div><div class="trrow">
        <button class="chip${cards === 0 ? ' on' : ''}" data-cards="0">None</button>
        ${me.jailCards ? `<button class="chip${cards === 1 ? ' on' : ''}" data-cards="1">🃏 Give one</button>` : ''}
        ${them.jailCards ? `<button class="chip${cards === -1 ? ' on' : ''}" data-cards="-1">🃏 Ask for one</button>` : ''}
      </div>`;
    h += `<button class="big" id="tr-send">Make the offer</button>
          <button class="ghost" id="tr-back">Pick a different area</button>`;
  }
  h += `<button class="ghost" id="tr-cancel">Cancel</button>`;
  $('#trade-body').innerHTML = h;
  const q = s => $('#trade-body').querySelectorAll(s);
  q('[data-t]').forEach(b => b.onclick = () => { tr = { t: +b.dataset.t }; renderTrade(); });
  q('[data-x]').forEach(b => b.onclick = () => { tr = { t: tr.t, x: +b.dataset.x }; renderTrade(); });
  q('[data-y]').forEach(b => b.onclick = () => { tr = { t: tr.t, x: tr.x, y: +b.dataset.y }; renderTrade(); });
  q('[data-cash]').forEach(b => b.onclick = () => { tr.cash = +b.dataset.cash; renderTrade(); });
  q('[data-cards]').forEach(b => b.onclick = () => { tr.cards = +b.dataset.cards; renderTrade(); });
  if ($('#tr-back')) $('#tr-back').onclick = () => { tr.y = null; renderTrade(); };
  if ($('#tr-send')) $('#tr-send').onclick = () => {
    const res = game.proposeTrade(game.cur, tr.t, tr.x, tr.y, { cash: tr.cash | 0, cards: tr.cards | 0 });
    if (!res.ok) toast(res.why);
    closeDlg('#dlg-trade');
    refreshDeed(); // a trade can change what the pending lot is worth trying for
  };
  $('#tr-cancel').onclick = () => closeDlg('#dlg-trade');
}

/* ---------- leaderboard ---------- */
async function loadScores() {
  let s = null;
  try { const r = await fetch('scores.json', { cache: 'no-store', mode: 'same-origin' }); if (r.ok) s = await r.text(); } catch (e) {}
  if (!s) { try { s = localStorage.getItem('ng-scores'); } catch (e) {} }
  if (!s) return {};
  try { return JSON.parse(s); } catch (e) { return {}; }
}
async function saveScores(d) {
  try { localStorage.setItem('ng-scores', JSON.stringify(d)); } catch (e) {}
  try { await fetch('scores.json', { method: 'POST', body: JSON.stringify(d), mode: 'same-origin' }); } catch (e) {}
}
async function recordScores() {
  const d = await loadScores();
  const k = boardId + '-' + game.players.length;
  d[k] = d[k] || { games: [], played: 0, lifetime: 0 };
  const scores = game.players.map((p, i) => ({ name: p.name, score: game.totalAssets(i) * SCALE }));
  d[k].games.push({ when: Date.now(), scores });
  if (d[k].games.length > 5) d[k].games.shift();
  d[k].played++;
  d[k].lifetime += Math.max(0, ...scores.map(s => s.score));
  await saveScores(d);
}
async function openLeaderboard() {
  const d = await loadScores();
  let h = '';
  Object.keys(d).sort().forEach(k => {
    const [city, n] = k.split('-');
    const e = d[k];
    if (!e.games || !e.games.length) return;
    const all = [];
    e.games.forEach(g => g.scores.forEach(s => all.push({ ...s, when: g.when })));
    all.sort((a, b) => b.score - a.score);
    h += `<h3>${BOARDS[city] ? BOARDS[city].name : city} · ${n} players</h3>`;
    all.slice(0, 5).forEach(s => {
      h += `<div class="lrow"><b>${fmt(s.score)}</b><span>${esc(s.name)}</span><span class="fnote">${new Date(s.when).toDateString()}</span></div>`;
    });
    const best = Math.max(...all.map(s => s.score));
    h += `<p class="fnote">All-time best ${fmt(best)} · ${e.played} games · lifetime assets ${fmt(e.lifetime)}</p>`;
  });
  $('#board-body').innerHTML = h || '<p class="fnote">No games recorded yet.</p>';
  openDlg('#dlg-board');
}

/* chance/cargo card flips open over the board */
let flyTimer = null;
function cardFly(text, deck) {
  const el = $('#cardfly');
  el.innerHTML = `<div class="cft ${deck}">${deck === 'chance' ? 'Chance' : 'CDA'}<br>${esc(text)}</div>`;
  el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
  clearTimeout(flyTimer);
  flyTimer = setTimeout(() => { el.classList.remove('flip'); el.innerHTML = ''; }, ms(1800));
}

/* ---------- toast ---------- */
/* a toast whose text may come from a phrase pool (toast.<key>), falling back
   to the built-in line when no tier carries one */
function banterToast(key, fallback) {
  const line = drawLine(boardId, 'toast.' + key);
  toast(line ? line.text : fallback);
}
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 3200);
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================= boot ================= */
$('#btn-board').onclick = openLeaderboard;
$('#win-again').onclick = () => location.reload();
const soundBtn = $('#btn-sound');
const paintSound = () => { soundBtn.textContent = isMuted() ? '🔇' : '🔊'; };
soundBtn.onclick = () => { toggleMute(); paintSound(); };
paintSound();
/* speed: remembered, and defaulted to Instant for anyone who has asked their
   system for reduced motion — the beats would otherwise be silent waiting */
{
  let saved = null;
  try { saved = localStorage.getItem('ng-speed'); } catch (e) {}
  let ix = SPEEDS.findIndex(s => s[0] === saved);
  if (ix < 0) {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ix = reduce ? SPEEDS.length - 1 : 0;
  }
  applySpeed(ix);
  $('#btn-speed').onclick = () => applySpeed(speedIx + 1);
}
/* shared tier (pools, generic text, token names) at boot; every state tier
   too, so the state picker can show board-room renames before a pick —
   startGame awaits these again, which is a cached no-op */
loadShared().then(() => Promise.all(Object.keys(BOARDS).map(id => loadState(id))));
loadAudio();
$('#btn-rules').onclick = () => openDlg('#dlg-rules');

/* ---- phone sheets ----
   On a phone the holdings panel and the log are the same elements as on the
   desktop, parked off-screen until a tab is tapped. Only one is ever open,
   and the scrim, the ✕, Escape and a downward swipe all close it. */
const sheetTabs = [...document.querySelectorAll('#mobilebar [data-sheet]')];
function markTab(name, on) {
  const b = sheetTabs.find(t => t.dataset.sheet === name);
  if (b) b.classList.toggle('flag', !!on);
}
function openSheet(name) {
  document.body.classList.toggle('sheet-areas', name === 'areas');
  document.body.classList.toggle('sheet-log', name === 'log');
  $('#scrim').hidden = !name;
  sheetTabs.forEach(b => b.classList.toggle('on', b.dataset.sheet === name));
}
const closeSheets = () => openSheet(null);
sheetTabs.forEach(b => {
  b.onclick = () => openSheet(b.classList.contains('on') ? null : b.dataset.sheet);
});
document.querySelectorAll('[data-sheet-close]').forEach(b => { b.onclick = closeSheets; });
$('#scrim').onclick = closeSheets;
$('#mb-board').onclick = () => { closeSheets(); openLeaderboard(); };
$('#mb-rules').onclick = () => { closeSheets(); openDlg('#dlg-rules'); };
/* a flick downwards puts a sheet away, the way every phone app does it */
[$('#left'), $('#right')].forEach(sheet => {
  let y0 = null;
  sheet.addEventListener('touchstart', e => { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sheet.addEventListener('touchend', e => {
    if (y0 != null && e.changedTouches[0].clientY - y0 > 70) closeSheets();
    y0 = null;
  });
});

window.__blockUntil = () => tl.busyUntil(); // test hook: when the timeline frees up
window.__timeline = tl;
Object.defineProperty(window, '__game', { get: () => game }); // test hook
/* the dice only answer once every animation has played — no re-rolling while
   the piece is still walking or a coin is still in flight */
const rollIfMine = () => {
  if (!game || !tl.idle()) return;
  if (!game.canBuy() && (game.phase === 'roll' || (game.phase === 'act' && game.extraRoll)) && !game.P.ai) game.roll();
};
$('#dice').onclick = rollIfMine;
$('#dice').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rollIfMine(); } };
/* read-only card: click anywhere closes it — except its own buttons, which
   act on the area and keep the deed open to show the result */
$('#dlg-card').onclick = e => { if (!cardPending && !e.target.closest('button')) closeDlg('#dlg-card'); };
/* the drawn card only closes by deciding — tap applies the card's effect */
$('#dlg-cardfly').onclick = () => { closeDlg('#dlg-cardfly'); if (game && game.phase === 'card') game.resolveCard(); };
renderFlow();
