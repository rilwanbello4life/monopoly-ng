/* ui.js — flow screens, board rendering, dialogs, storage. Rules live in engine.js,
   driver AI in ai.js, boards in boards/*.js. No framework, no inline handlers. */
import { Game, SCALE, fmt, JAIL_PAY, assignLabels } from './engine.js';
import { G, GROUP_NAMES } from './boards/lagos.js';
import { BOARDS } from './boards/index.js';
import { aiStep } from './ai.js';
import { loadAudio, play, isMuted, toggleMute } from './audio.js';
import { TOKENS, TOKANIM, slugOf } from './tokens.js';

const $ = s => document.querySelector(s);
const SKINS = [['clay', 'Clay'], ['gold', 'Gold'], ['adinkra', 'Adinkra'], ['jade', 'Jade'], ['onyx', 'Onyx'], ['cowrie', 'Cowrie']];
const PC = ['#e9c46a', '#e76f51', '#6fb98a', '#7fb3d5']; // player colours, readable on cream tiles

let game = null;
let me = { name: '', token: '🛵', dice: 'clay' };
let flowStep = 'signup', boardId = 'lagos', mode = 'solo', roster = [];
let tr = null;            // trade being built: {t, x}
let aiTimer = null;

/* content overrides + images, curated in admin.html and stored beside the game.
   tiles are keyed by their standardized label (property-pink-1…), cards by
   "deck:index" (chance:8). Missing files simply mean no overrides. */
let CONTENT = { tiles: {}, cards: {} };
let IMAGES = {};
async function loadContent() {
  try {
    const r = await fetch('content.json', { cache: 'no-store' });
    if (r.ok) CONTENT = Object.assign({ tiles: {}, cards: {} }, await r.json());
  } catch (e) {}
  try {
    const r = await fetch('images.json', { cache: 'no-store' });
    if (r.ok) IMAGES = await r.json();
  } catch (e) {}
}
loadContent();

/* clone the board data and layer the admin's edits over it, so the source
   files stay the untouched reference and every game starts from the edits */
function applyContent(b) {
  const board = b.board.map(t => ({ ...t }));
  const chance = b.chance.map(c => ({ ...c }));
  const chest = b.chest.map(c => ({ ...c }));
  assignLabels(board);
  board.forEach(t => { const o = CONTENT.tiles[t.label]; if (o) Object.assign(t, o); });
  chance.forEach((c, i) => { const o = CONTENT.cards['chance:' + i]; if (o) Object.assign(c, o); });
  chest.forEach((c, i) => { const o = CONTENT.cards['chest:' + i]; if (o) Object.assign(c, o); });
  return { board, chance, chest };
}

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
      Object.keys(BOARDS).map(id => `<button class="fcard" data-board="${id}">
        <span class="pickname">${BOARDS[id].name}</span><span class="picksub">${BOARDS[id].sub}</span></button>`).join(''));
    $('#flowcard').querySelectorAll('[data-board]').forEach(b => b.onclick = () => { boardId = b.dataset.board; flowStep = 'gear'; renderFlow(); });
  } else if (flowStep === 'gear') {
    flow(`${head('Choose your token and dice')}<p class="fnote">Defaults are set — you can still change them before the game starts.</p>
      <div class="frow">${TOKENS.map(t => `<button class="chip${me.token === t[0] ? ' on' : ''}" data-tok="${t[0]}">${t[0]} ${t[1]}</button>`).join('')}</div>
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
    $('#flowcard').querySelectorAll('[data-n]').forEach(b => b.onclick = () => startGame(n_of(b)));
    $('#fback').onclick = () => { flowStep = 'mode'; renderFlow(); };
  } else if (flowStep === 'pool') {
    /* countdown is driven by findGame() */
  }
}
const n_of = b => +b.dataset.n;

function openSeatPicker(m) { mode = m; flowStep = 'seats'; renderFlow(); }

/* ---------- online pool (same server): honest framing — matched players share one device ---------- */
async function findGame() {
  flowStep = 'pool'; showScreen('flow');
  const city = boardId, t0 = Date.now();
  try { await fetch(`/pool?city=${city}&name=${encodeURIComponent(me.name)}&token=${encodeURIComponent(me.token)}`, { method: 'POST' }); } catch (e) {}
  let others = [];
  for (;;) {
    const el = Date.now() - t0;
    if (el >= 20000) break;
    try {
      const d = await (await fetch(`/pool?city=${city}`)).json();
      others = d.filter(x => x.city === city && x.name !== me.name).slice(0, 3);
    } catch (e) {}
    flow(`<h2 class="fstep">Searching ${BOARDS[city].name} tables</h2>
      <p class="fnote">${1 + others.length} at the table — a game starts at 2, up to 4. Matched players take turns on this device.</p>
      <div class="lbar"><div class="lfill" style="width:${Math.round((1 - el / 20000) * 100)}%"></div></div>
      <div class="frow">${TOKENS.slice(0, 4).map(t => `<button class="chip${me.token === t[0] ? ' on' : ''}" data-tok="${t[0]}">${t[0]}</button>`).join('')}</div>
      <button class="ghost" id="fback">Play solo instead</button>`);
    $('#flowcard').querySelectorAll('[data-tok]').forEach(b => b.onclick = () => { me.token = b.dataset.tok; });
    $('#fback').onclick = () => { flowStep = 'mode'; renderFlow(); };
    await new Promise(r => setTimeout(r, 1500));
  }
  if (others.length) {
    roster = [{ name: me.name, token: me.token }, ...others.map(o => ({ name: o.name, token: o.token || '🚁' }))];
    mode = 'hotseat';
    startGame(roster.length - 1, true);
  } else {
    flowStep = 'mode'; renderFlow();
    toast('No one at the table yet — play solo or search again.');
  }
}

/* ================= game start ================= */
function startGame(extra, fromPool) {
  const players = [{ name: me.name, token: me.token, ai: false }];
  if (fromPool) { players.length = 0; players.push(...roster.map(r => ({ ...r, ai: false }))); }
  else if (mode === 'solo') {
    const names = ['Chinedu', 'Amina', 'Tunde'];
    const toks = ['🚁', '🐐', '🪙'];
    for (let i = 0; i < extra; i++) players.push({ name: names[i], token: toks[i], ai: true });
  } else {
    for (let i = 0; i < extra; i++) players.push({ name: `Player ${i + 2}`, token: TOKENS[i + 1][0], ai: false });
  }
  const b = BOARDS[boardId];
  const c = applyContent(b);
  prevMoney = null;
  game = new Game({ board: c.board, chance: c.chance, chest: c.chest, players, jailName: b.jailName });
  wireGame(game);
  showScreen('game');
  buildBoard();
  logLine(`New ${b.name} board. ${fmt(1500 * SCALE)} each. Buy the areas, keep the crown.`, 'info');
  renderAll();
  showIntro();
}

/* game-start transition: the board name and the drivers sweep in, then the board is revealed */
let introTimer = null;
function showIntro() {
  $('#intro-board').textContent = BOARDS[boardId].name.toUpperCase() + ' BOARD';
  $('#artword').textContent = BOARDS[boardId].name.toUpperCase();
  $('#intro-players').innerHTML = game.players
    .map((p, i) => `<span class="ip" style="animation-delay:${0.35 + i * 0.18}s"><b style="color:${PC[i]}">${p.token}</b> ${esc(p.name)}</span>`).join('');
  openDlg('#dlg-intro');
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(introTimer);
    closeDlg('#dlg-intro');
    if (game.P.ai) pumpAI();
    // hotseat: no handoff for the first player — they already hold the device
  };
  $('#dlg-intro').onclick = finish;
  clearTimeout(introTimer);
  introTimer = setTimeout(finish, 2600);
}

/* ================= engine events ================= */
function wireGame(g) {
  g.on('log', e => logLine(e.msg, e.kind));
  g.on('sfx', label => play(label)); // localized banter — see audio/README.md
  g.on('dice', e => { lastDiceAt = Date.now(); showDice(e.d1, e.d2); (window.__rollTimes || (window.__rollTimes = [])).push(lastDiceAt); });
  g.on('card', e => { pendingCard = e; }); // shown once the piece lands — see afterLanding
  /* the dice finish tumbling, hold half a second, then the piece starts moving */
  g.on('move', e => {
    const wait = Math.max(0, lastDiceAt + 1900 - Date.now()); // dice settle, then a beat, then move
    const cur = tokEls[e.pi] ? +tokEls[e.pi].dataset.tile : e.to;
    const n = e.jump ? 0 : (e.to - cur + 40) % 40;
    const walkMs = e.jump ? 700 : n * 410 + 260;
    blockUntil = Date.now() + wait + walkMs; // no prompts until the piece has landed
    setTimeout(() => walkToken(e.pi, e.to, e.jump), wait);
    setTimeout(afterLanding, wait + walkMs);
  });
  g.on('flash', i => { pulse(i, 'flash'); celebrateBuy(i); animHold = Date.now() + 1300; });
  g.on('glow', i => { pulse(i, 'glow'); animHold = Date.now() + 900; });
  g.on('shake', i => { pulse(i, 'hit'); animHold = Date.now() + 1100; });
  g.on('state', renderAll);
  g.on('turn', e => {
    if (game.players[e.pi].ai) pumpAI();
    else if (mode === 'hotseat') handoff();
  });
  g.on('over', e => {
    clearTimeout(aiTimer);
    if (e.winner != null) {
      $('#win-name').textContent = game.players[e.winner].name + ' owns the board';
      $('#win-score').textContent = fmt(game.totalAssets(e.winner) * SCALE) + ' in assets · ' + e.how;
      setTimeout(() => openDlg('#dlg-win'), 1100);
    }
    recordScores();
  });
}

function pumpAI() {
  clearTimeout(aiTimer);
  if (!game || game.winner != null) return;
  const actor = game.phase === 'auction' ? game.players[game.auctionBidder()] : game.P;
  if (!actor.ai) return;
  /* never act before the dice have settled, the piece has walked to its tile and
     the landing action (buy / bill / card) has played — so each roll, move and
     deal is watchable, even on a doubles chain (lastDiceAt+1900 covers a roll
     that doesn't move the piece, e.g. failing to leave the jam) */
  const gate = Math.max(blockUntil, animHold, lastDiceAt + 1900) - Date.now();
  aiTimer = setTimeout(() => {
    if (aiStep(game)) pumpAI();
  }, Math.max(700, gate + 300));
}

/* ---------- pass & play handoff ---------- */
function handoff() {
  const p = game.P;
  $('#handoff-name').textContent = p.name;
  $('#handoff-token').textContent = p.token;
  openDlg('#dlg-handoff');
  $('#handoff-ready').onclick = () => { closeDlg('#dlg-handoff'); renderAll(); };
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
      el.style.background = `linear-gradient(${s.dir}, ${G[g]}e6, ${G[g]}99)`;
      el.textContent = axes[g] || '';
      $('#board').appendChild(el);
    });
  });
}
const CORNER_ICON = { 0: '🏁', 10: '🚗', 20: '🅿️', 30: '👮' };
/* Chance shows a question mark; the CDA (Community Chest) tile a carry bag —
   both overridable by a photo uploaded for that tile in the board room. */
const TILE_ICON = { chance: '?', chest: '🛍️' };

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
    const art = CORNER_ICON[i] ? `<div class="ticon">${CORNER_ICON[i]}</div>`
      : (b.t === 'chance' || b.t === 'chest')
        ? (IMAGES[b.label]
          ? `<img class="tileimg" src="images/${encodeURIComponent(IMAGES[b.label])}" alt="" loading="lazy">`
          : `<div class="ticon ${b.t === 'chance' ? 'qmark' : ''}">${TILE_ICON[b.t]}</div>`)
        : '';
    el.innerHTML = `<div class="band"></div><div class="tname">${b.n}</div>
      <div class="tprice">${(b.t === 'p' || b.t === 'tax') ? fmt(b.p * SCALE) : b.t === 'rail' ? fmt(200 * SCALE) : b.t === 'util' ? fmt(150 * SCALE) : ''}</div>
      ${art}
      <div class="tflags"></div>`;
    el.onclick = () => openCard(i, i === game.P.pos && game.phase === 'act' && !game.P.ai && game.canBuy());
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
  setTimeout(() => el.classList.remove('celebrate'), 1300);
  const pop = document.createElement('span');
  pop.className = 'buypop'; pop.textContent = '🎉';
  el.appendChild(pop);
  setTimeout(() => pop.remove(), 1300);
}

function renderTiles() {
  game.board.forEach((b, i) => {
    const el = tileEls[i];
    const band = el.querySelector('.band');
    band.style.background = b.g ? G[b.g] : (b.t === 'rail' || b.t === 'util') ? '#5d6b70' : 'transparent';
    const flags = el.querySelector('.tflags');
    let f = '';
    if (b.o != null) f += `<span class="odot" style="background:${PC[b.o]}"></span>`;
    if (b.mortgaged) f += `<span class="mort">M</span>`;
    if (b.h) f += `<span class="houses">${b.h === 5 ? '🏨' : '🏠'.repeat(b.h)}</span>`;
    flags.innerHTML = f;
    el.classList.toggle('owned', b.o != null);
    el.classList.toggle('mortgaged', !!b.mortgaged);
  });
}

/* ---------- tokens: big, slow gliding across the board ---------- */
const tokEls = [];
let lastDiceAt = 0;
let blockUntil = 0; // prompts and landing cards wait until the piece arrives
let animHold = 0;   // a purchase / billing animation is playing — let it finish

/* once the piece has landed: show what happened — the deed card with Buy /
   Auction for a human on an unowned property, the auction panel if it's live */
let pendingCard = null; // the drawn card, held until the piece has arrived

function afterLanding() {
  if (!game || game.winner != null) return;
  renderCentre();
  if (pendingCard) { // the card shows AFTER the count, and stays for the decision
    const e = pendingCard; pendingCard = null;
    if (game.P.ai) { cardFly(e.text, e.deck, e.ref); animHold = Date.now() + 1700; pumpAI(); }
    else showCardDialog(e);
    return;
  }
  if (game.phase === 'auction') { renderAuction(); openDlg('#dlg-auction'); return; }
  if (game.phase === 'act' && !game.P.ai && game.canBuy()) openCard(game.P.pos, true);
}

/* the drawn card as a staying dialog — tap anywhere to accept and apply it */
function showCardDialog(e) {
  $('#cardfly-box').innerHTML = `<div class="cf-card ${e.deck}">
    <div class="cf-label">${e.deck === 'chance' ? 'Chance' : 'CDA meeting'}</div>
    <div class="cf-text">${esc(e.text)}</div>
    ${e.ref ? `<div class="cf-orig">Original: ${esc(e.ref.name)}</div>` : ''}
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
  game.players.forEach((q, pi) => {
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
  const place = t => { const p = tokPos(t, pi); el.style.left = p.x + '%'; el.style.top = p.y + '%'; };
  const arrive = () => {
    el.classList.remove(anim);
    el.classList.remove('landed'); void el.offsetWidth; el.classList.add('landed');
    play(`token-${slug}-stop`);
  };
  if (jump) { el.classList.add('blink'); place(to); setTimeout(() => { el.classList.remove('blink'); el.classList.remove('landed'); }, 500); play(`token-${slug}-stop`); return; }
  const n = (to - cur + 40) % 40;
  if (!n) return;
  el.classList.add(anim);
  play(`token-${slug}-move`);
  let k = 0;
  const step = () => {
    k++;
    place((cur + k) % 40);
    if (k < n) setTimeout(step, 410); // slow glide, tile to tile
    else arrive();
  };
  setTimeout(step, 80);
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
function showDice(a, b) {
  const d = $('#dice');
  if (!diceBuilt) { d.innerHTML = dieHTML() + dieHTML(); diceBuilt = true; }
  const s = SKIN_STYLE[me.dice] || SKIN_STYLE.clay;
  const set = (k, v) => d.style.setProperty(k, v);
  set('--pip', s.pip); set('--die1', s.d1); set('--die2', s.d2);
  set('--die-edge', s.edge); set('--die-radius', s.rad);
  set('--die-tex', s.tex); set('--die-tex-o', s.texo); set('--die-texsize', s.texsize);
  spin += 2; // two extra full turns each roll, always forward
  const cubes = d.querySelectorAll('.diebox');
  [a, b].forEach((v, i) => {
    const [rx, ry] = FACE_ROT[v];
    const box = cubes[i];
    box.style.transition = 'none';
    box.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; // reset without spin-back
    void box.offsetWidth;
    box.style.transition = 'transform .95s cubic-bezier(.18,.7,.25,1)';
    box.style.transform = `rotateX(${rx + 360 * spin}deg) rotateY(${ry + 360 * spin}deg)`;
  });
  d.classList.remove('throwing'); void d.offsetWidth; d.classList.add('throwing');
  setTimeout(() => d.classList.remove('throwing'), 950);
}

function renderCentre() {
  if (!game) return;
  if (Date.now() < blockUntil) { // piece still travelling: no stale buttons to click
    $('#actions').innerHTML = ''; $('#dock').hidden = true;
    setTimeout(renderCentre, blockUntil - Date.now() + 30); return;
  }
  const p = game.P;
  const turn = $('#turnchip');
  turn.innerHTML = `<span class="odot" style="background:${PC[game.cur]}"></span> ${esc(p.name)}${p.ai ? ' <span class="ai-tag">driver</span>' : ''}`;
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
  if (!$('#dlg-auction').hidden) closeDlg('#dlg-auction');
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
    if (a.payJail) btn(`Pay ${fmt(JAIL_PAY * SCALE)} & walk`, 'ghost', () => game.payJail());
  } else if (a.buy) {
    /* standing on an unowned area: the transaction must be concluded first —
       no rolling again or ending the turn until you buy it or send it to auction */
    $('#prompt').textContent = `You landed on ${game.board[p.pos].n} — buy it or send it to auction.`;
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
  const canManage = a.build.length || a.sell.length || a.mortgage.length || a.unmortgage.length;
  const canRaise = a.mortgage.length || a.sell.length;
  const show = game.winner == null && !p.ai && game.phase !== 'auction'
    && game.phase !== 'card' && (canManage || a.trade);
  if (!show) { dock.hidden = true; dock.innerHTML = ''; return; }
  dock.hidden = false;
  dock.innerHTML = `<h3>Your move</h3>
    <p class="dockhint">Not tied to this roll — open to you any time on your turn.</p>
    ${canManage ? '<button class="ghost" id="dock-manage">🏠 Manage areas</button>' : ''}
    ${a.trade ? '<button class="ghost" id="dock-trade">🤝 Make an offer</button>' : ''}
    ${canRaise ? '<p class="docksub">Mortgage or sell a house there to raise money.</p>' : ''}`;
  if (canManage) $('#dock-manage').onclick = openManage;
  if (a.trade) $('#dock-trade').onclick = openTrade;
}

/* live auction panel — who leads, whose call, Bid/Pass for humans */
function renderAuction() {
  const a = game.legalActions();
  if (!a.auction) return;
  const { bidder, bid, high, highBy, tile } = a.auction;
  const b = game.board[tile], q = game.players[bidder];
  $('#auc-body').innerHTML = `
    <div class="aucprop"><span class="hband" style="background:${b.g ? G[b.g] : '#5d6b70'}"></span>
      <b>${esc(b.n)}</b><span class="fnote">worth ${fmt(game.priceOf(b) * SCALE)}</span></div>
    <div class="auchigh">${high ? `${esc(game.players[highBy].name)} leads with <b>${fmt(high * SCALE)}</b>` : 'No bids yet — open the bidding.'}</div>
    ${!q.ai && bidder === game.declinedBy ? `<div class="auchint">You passed on this — you can still win it here for less.</div>` : ''}
    <div class="aucturn">${q.ai ? `${esc(q.name)} is deciding…` : `<b>${esc(q.name)}</b>, it’s your call.`}</div>
    ${q.ai ? '' : `<div class="cardacts">
      <button class="go big" id="auc-bid" ${q.money >= bid ? '' : 'disabled'}>Bid ${fmt(bid * SCALE)}</button>
      <button class="ghost" id="auc-pass">Pass</button></div>`}`;
  if (!q.ai) {
    $('#auc-bid').onclick = () => { game.auctionBid(); pumpAI(); };
    $('#auc-pass').onclick = () => { game.auctionPass(); pumpAI(); };
  } else pumpAI();
}

/* ---------- side panels ---------- */
let prevMoney = null;
function renderPlayers() {
  const el = $('#players');
  el.innerHTML = game.players.map((q, i) => `
    <div class="prow${i === game.cur ? ' cur' : ''}${q.dead ? ' dead' : ''}">
      <span class="odot" style="background:${PC[i]}"></span>
      <span class="ptok">${q.token}</span>
      <span class="pname">${esc(q.name)}${q.ai ? ' <span class="ai-tag">driver</span>' : ''}</span>
      <span class="pamt ${q.money < 100 ? 'low' : ''}">${fmt(q.money * SCALE)}</span>
      <span class="ppos">${q.dead ? 'out' : q.inJail ? '⛓️ ' + game.jailName : game.board[q.pos].n}</span>
    </div>`).join('');
  /* flash every balance that just moved — up gold, down red — and float the
     amount so a charge or a payment is unmistakable */
  if (prevMoney) game.players.forEach((q, i) => {
    if (q.money === prevMoney[i]) return;
    const amt = el.querySelectorAll('.pamt')[i];
    if (!amt) return;
    const delta = q.money - prevMoney[i];
    amt.classList.remove('money-up', 'money-down'); void amt.offsetWidth;
    amt.classList.add(delta > 0 ? 'money-up' : 'money-down');
    const chip = document.createElement('span');
    chip.className = 'mchg ' + (delta > 0 ? 'up' : 'down');
    chip.textContent = (delta > 0 ? '+' : '−') + fmt(Math.abs(delta) * SCALE);
    amt.appendChild(chip);
    setTimeout(() => chip.remove(), 1150);
  });
  prevMoney = game.players.map(q => q.money);
}
function renderHoldings() {
  const el = $('#holdings');
  const pi = mode === 'solo' ? 0 : game.cur; // in hotseat, show whoever is playing
  const mine = game.board.map((b, i) => ({ b, i })).filter(x => x.b.o === pi);
  let h = `<h3>${mode === 'solo' ? 'Your areas' : game.players[pi].name + '’s areas'}</h3>`;
  if (!mine.length) h += '<p class="fnote">Nothing yet — buy what you land on.</p>';
  else h += mine.map(({ b, i }) => {
    const rent = game.rentFor(i);
    return `<div class="hrow"><span class="hband" style="background:${b.g ? G[b.g] : '#5d6b70'}"></span>
      <span class="hname">${b.n}${b.h ? (b.h === 5 ? ' 🏨' : ' 🏠' + b.h) : ''}${b.mortgaged ? ' <span class="mort">M</span>' : ''}</span>
      <span class="hrent">${b.mortgaged ? 'mortgaged' : fmt(rent * SCALE)}</span></div>`;
  }).join('');
  el.innerHTML = h;
}
function logLine(msg, kind) {
  const el = $('#log');
  const d = document.createElement('div');
  d.className = 'l-' + (kind || 'info');
  d.textContent = msg;
  el.prepend(d);
  while (el.children.length > 80) el.removeChild(el.lastChild);
}

function renderAll() {
  if (!game) return;
  if (!tokEls.length) createTokens();
  renderTiles(); renderPlayers(); renderHoldings(); renderCentre();
}

/* ================= overlays (plain divs — no native <dialog>) ================= */
const DLGS = ['#dlg-card', '#dlg-manage', '#dlg-trade', '#dlg-board', '#dlg-handoff', '#dlg-rules', '#dlg-auction'];
let cardPending = false; // a deed open with Buy/Auction — the decision is forced
function openDlg(sel) { $(sel).hidden = false; }
function closeDlg(sel) { $(sel).hidden = true; if (sel === '#dlg-card') cardPending = false; }
function closeAnyDlg() {
  if (cardPending && !$('#dlg-card').hidden) return false; // must buy or auction first
  const s = DLGS.find(d => !$(d).hidden); if (s) closeDlg(s); return !!s;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAnyDlg(); });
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
    color = G[b.g];
    deed = `TITLE DEED · ${GROUP_NAMES[b.g].toUpperCase()} GROUP`;
    rows = `<div class="cr">Rent <b>${fmt(b.r[0] * SCALE)}</b></div>`;
    for (let k = 1; k <= 4; k++) rows += `<div class="cr">${k} house${k > 1 ? 's' : ''} <b>${fmt(b.r[k] * SCALE)}</b></div>`;
    rows += `<div class="cr">Hotel <b>${fmt(b.r[5] * SCALE)}</b></div><div class="cr sep">House cost <b>${fmt(game.houseCost(b) * SCALE)}</b></div>`;
    rows += `<div class="cr">Mortgage value <b>${fmt(game.mortgageValue(b) * SCALE)}</b></div>`;
    note = `Own all ${GROUP_NAMES[b.g]} areas — base rent doubles.`;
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
  const img = IMAGES[b.label]
    ? `<img class="cardimg" src="images/${encodeURIComponent(IMAGES[b.label])}" alt="" loading="lazy">` : '';
  const ref = b.ref
    ? `<div class="cref">Original: <b>${esc(b.ref.name)}</b> — ${esc(b.ref.text)}</div>` : '';
  const decide = withActions && game.canBuy() && !game.P.ai;
  body.innerHTML = img + rows + (note ? `<div class="cnote">${note}</div>` : '')
    + (own ? `<div class="cown">${own}</div>` : '') + ref
    + (decide ? '<div id="card-acts"></div>' : '');
  cardPending = decide;
  openDlg('#dlg-card');
  if (decide) wireCardActs(b);
}

/* Buy / auction choices, with a change-your-mind step before the auction
   commits: "Send to auction" asks for confirmation and lets you go back. */
function wireCardActs(b) {
  const box = $('#card-acts');
  const price = game.priceOf(b), afford = game.P.money >= price;
  const step = ask => {
    box.innerHTML = ask
      ? `<div class="aconfirm">Put <b>${esc(b.n)}</b> up for auction? Every driver bids for it.</div>
         <div class="cardacts">
           <button class="ghost" id="acts-back">← Back</button>
           <button class="go big" id="acts-yes">Yes, auction it</button></div>`
      : `<div class="cardacts">
           <button class="go big" id="card-buy" ${afford ? '' : 'disabled'}>Buy · ${fmt(price * SCALE)}</button>
           <button class="ghost" id="card-auction">Send to auction</button></div>
         ${afford ? '' : `<div class="caution">You can’t afford it — it will go to auction.</div>`}`;
    if (ask) {
      $('#acts-back').onclick = () => step(false);
      $('#acts-yes').onclick = () => { closeDlg('#dlg-card'); game.decline(); };
    } else {
      $('#card-buy').onclick = () => { closeDlg('#dlg-card'); game.buy(); };
      $('#card-auction').onclick = () => step(true);
    }
  };
  step(false);
}

function openManage() {
  const pi = game.cur;
  const a = game.legalActions();
  const mine = game.board.map((b, i) => ({ b, i })).filter(x => x.b.o === pi);
  const lists = {
    build: new Set(a.build), sell: new Set(a.sell),
    mortgage: new Set(a.mortgage), unmortgage: new Set(a.unmortgage),
  };
  $('#manage-body').innerHTML = mine.map(({ b, i }) => {
    const acts = [];
    if (lists.build.has(i)) acts.push(`<button data-act="build" data-i="${i}">Build ${fmt(game.houseCost(b) * SCALE)}</button>`);
    if (lists.sell.has(i)) acts.push(`<button data-act="sell" data-i="${i}">Sell house ${fmt(game.houseCost(b) / 2 * SCALE)}</button>`);
    if (lists.mortgage.has(i)) acts.push(`<button data-act="mortgage" data-i="${i}">Mortgage ${fmt(game.mortgageValue(b) * SCALE)}</button>`);
    if (lists.unmortgage.has(i)) acts.push(`<button data-act="unmortgage" data-i="${i}">Redeem ${fmt(game.mortgageValue(b) * 1.1 * SCALE)}</button>`);
    return `<div class="mrow"><span class="hband" style="background:${b.g ? G[b.g] : '#5d6b70'}"></span>
      <span class="hname">${b.n}${b.h ? (b.h === 5 ? ' 🏨' : ' 🏠' + b.h) : ''}${b.mortgaged ? ' <span class="mort">M</span>' : ''}</span>
      <span class="macts">${acts.join('')}</span></div>`;
  }).join('');
  openDlg('#dlg-manage');
  $('#dlg-manage').querySelectorAll('[data-act]').forEach(btn => btn.onclick = () => {
    const i = +btn.dataset.i;
    ({ build: () => game.build(i), sell: () => game.sellHouse(i),
       mortgage: () => game.mortgage(i), unmortgage: () => game.unmortgage(i) })[btn.dataset.act]();
    openManage(); // refresh the dialog
  });
}

function openTrade() {
  tr = {};
  renderTrade();
  openDlg('#dlg-trade');
}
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
  } else {
    const theirs = game.board.map((b, i) => ({ b, i })).filter(x => x.b.o === tr.t);
    h = `<p class="fnote">You give <b>${game.board[tr.x].n}</b>. Pick an area back from ${esc(game.players[tr.t].name)}.</p>` +
      theirs.map(x => `<button class="chip" data-y="${x.i}">${x.b.n}</button>`).join('');
  }
  h += `<button class="ghost" id="tr-cancel">Cancel</button>`;
  $('#trade-body').innerHTML = h;
  $('#trade-body').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tr.t = +b.dataset.t; renderTrade(); });
  $('#trade-body').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { tr.x = +b.dataset.x; renderTrade(); });
  $('#trade-body').querySelectorAll('[data-y]').forEach(b => b.onclick = () => {
    const res = game.proposeTrade(game.cur, tr.t, tr.x, +b.dataset.y);
    if (!res.ok) toast(res.why);
    closeDlg('#dlg-trade');
  });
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
function cardFly(text, deck, ref) {
  const el = $('#cardfly');
  el.innerHTML = `<div class="cft ${deck}">${deck === 'chance' ? 'Chance' : 'CDA'}<br>${esc(text)}
    ${ref ? `<span class="cfref">${esc(ref.name)}</span>` : ''}</div>`;
  el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip');
  clearTimeout(flyTimer);
  flyTimer = setTimeout(() => { el.classList.remove('flip'); el.innerHTML = ''; }, 1800);
}

/* ---------- toast ---------- */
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
loadAudio();
$('#btn-rules').onclick = () => openDlg('#dlg-rules');
window.__blockUntil = () => Math.max(blockUntil, animHold); // test hook: when the gate lifts
const rollIfMine = () => { if (game && !game.canBuy() && (game.phase === 'roll' || (game.phase === 'act' && game.extraRoll)) && !game.P.ai) game.roll(); };
$('#dice').onclick = rollIfMine;
$('#dice').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rollIfMine(); } };
$('#dlg-card').onclick = () => { if (!cardPending) closeDlg('#dlg-card'); }; // read-only card: click anywhere closes it
/* the drawn card only closes by deciding — tap applies the card's effect */
$('#dlg-cardfly').onclick = () => { closeDlg('#dlg-cardfly'); if (game && game.phase === 'card') game.resolveCard(); };
renderFlow();
