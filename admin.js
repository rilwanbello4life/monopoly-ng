/* admin.js — the board room, drill-down style.
   Navigate: scope (Shared or a state) → section (colour group, deck, pools,
   sounds…) → item → edit in a popup. Hash-routed, so browser back works.
   Shared scope holds content for every board; a state scope overrides it —
   the same state > shared > built-in resolution the game itself uses
   (content.js), so the badges here can never disagree with the board.
   Saves are per item and write only that item's tier file. */
import { BOARDS, BOARD_META } from './boards/index.js';
import { assignLabels } from './engine.js';
import { TOKENS } from './tokens.js';
import { contentUrl, audioManifestUrl, imagesUrl, imageFileUrl, audioFileUrl, uploadDir } from './paths.js';
import { setContentData, patchFor, resolvePool, metaFor } from './content.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const SCOPES = ['shared', ...Object.keys(BOARDS)];
const EMPTY = () => ({ tiles: {}, cards: {}, pools: {}, meta: {}, tokens: {} });
const CONTENT = {};   // scope -> {tiles, cards, pools, meta, tokens}  (the tier files, editable)
const MANIFEST = {};  // scope -> {label: [files]}
const IMAGES = {};    // boardId -> {label: filename}
const BOARD = {};     // boardId -> cloned board with labels assigned

const scopeName = s => s === 'shared' ? 'Shared' : BOARDS[s].name;
const isBoard = s => s !== 'shared';

/* ---------- transport ---------- */
async function getJSON(url, fallback) {
  try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : fallback; }
  catch (e) { return fallback; }
}
async function postJSON(url, data) {
  try { return (await fetch(url, { method: 'POST', body: JSON.stringify(data) })).ok; }
  catch (e) { return false; }
}
async function upload(dir, file) {
  try { return (await fetch(`/file?dir=${encodeURIComponent(dir)}&name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file })).ok; }
  catch (e) { return false; }
}
async function removeFile(dir, name) {
  try { return (await fetch(`/api/delete?dir=${encodeURIComponent(dir)}&name=${encodeURIComponent(name)}`, { method: 'POST' })).ok; }
  catch (e) { return false; }
}

/* persist one tier and re-seed the resolver so badges stay truthful */
async function saveTier(scope) {
  const ok = await postJSON(contentUrl(scope), CONTENT[scope]);
  if (ok) setContentData(scope, CONTENT[scope]);
  return ok;
}

/* ---------- pool keys: the audio label namespace + fixed UI pools ---------- */
const FIXED_POOLS = ['card.chance.flavor', 'card.chest.flavor', 'toast.pool-empty'];
function poolKeys(scope) {
  const keys = new Set(FIXED_POOLS);
  Object.keys(MANIFEST[scope] || {}).forEach(l => keys.add('event.' + l));
  Object.keys(CONTENT[scope]?.pools || {}).forEach(k => keys.add(k));
  return [...keys].sort();
}

/* ---------- widgets ---------- */
const refLine = r => r ? `<div class="aref">original: <b>${esc(r.name)}</b> — ${esc(r.text)}</div>` : '';
const badge = tier => tier ? `<span class="badge b-${tier}">${tier === 'state' ? esc(scopeName(curScope)) : 'shared'}</span>` : '';

/* audition an uploaded clip — one at a time, like the game's own channel */
let preview = null;
function previewAudio(url) {
  if (preview) { preview.pause(); preview = null; }
  const a = new Audio(url);
  preview = a;
  a.play().catch(() => {});
  a.onended = () => { if (preview === a) preview = null; };
}

function soundWidget(scope, label) {
  const files = (MANIFEST[scope] && MANIFEST[scope][label]) || [];
  const chips = files.map(f =>
    `<span class="fchip"><button class="fx play" data-play="${esc(audioFileUrl(scope, f))}" title="play">▶</button>${esc(f)}<button class="fx" data-del="audio" data-scope="${esc(scope)}" data-name="${esc(f)}" title="delete">✕</button></span>`).join('');
  return `<div class="snd"><span class="sndlabel">${esc(label)}</span>
    <span class="fchips">${chips || '<i class="nof">no sounds</i>'}</span>
    <label class="up">＋ sound<input type="file" accept="audio/*" multiple hidden data-up="audio" data-scope="${esc(scope)}" data-label="${esc(label)}"></label></div>`;
}

function imageWidget(board, label) {
  const f = IMAGES[board] && IMAGES[board][label];
  const pic = f
    ? `<span class="fchip big"><img src="${imageFileUrl(board, f)}" alt="">${esc(f)}<button class="fx" data-del="images" data-scope="${esc(board)}" data-name="${esc(f)}" title="remove photo">✕</button></span>`
    : '<i class="nof">no photo</i>';
  return `<div class="snd"><span class="sndlabel">photo</span><span class="fchips">${pic}</span>
    <label class="up">＋ photo<input type="file" accept="image/*" hidden data-up="images" data-scope="${esc(board)}" data-label="${esc(label)}"></label></div>`;
}

/* ---------- navigation model ---------- */
let curScope = null, curCat = null, curKey = null;

function tileItems(scope, cat) {
  const b = BOARD[scope];
  if (cat.startsWith('g:')) return b.board.filter(t => t.t === 'p' && t.g === cat.slice(2));
  if (cat === 'hubs') return b.board.filter(t => t.t === 'rail' || t.t === 'util');
  if (cat === 'special') return b.board.filter(t => !['p', 'rail', 'util'].includes(t.t));
  return [];
}
/* the three card decks a board ships (ids are unique across them — see
   boards/CARDS-REFERENCE.md); each is editable as its own category */
const CARD_CATS = {
  chance: { name: 'Chance deck', desc: 'Card text, sounds, flavor pool' },
  chest: { name: 'CDA deck (2021+)', desc: 'Community Development Association cards — the default deck' },
  'chest-classic': { name: 'CDA deck (classic)', desc: 'The 2008–2021 edition, played with ?chest=classic' },
};
const isCardCat = cat => cat in CARD_CATS;
function cardItems(scope, cat) {
  return cat === 'chance' ? BOARD[scope].chance
    : cat === 'chest-classic' ? (BOARD[scope].chestClassic || [])
    : BOARD[scope].chest;
}

function categories(scope) {
  if (scope === 'shared') return [
    { id: 'pools', icon: '💬', name: 'Phrase pools', desc: 'Slang & banter every board draws from', count: poolKeys('shared').length },
    { id: 'events', icon: '🔊', name: 'Game event sounds', desc: 'Pass Go, jail, buy, build, bust, win…', count: Object.keys(MANIFEST.shared || {}).length },
    { id: 'tokens', icon: '🎲', name: 'Tokens & items', desc: 'Display names + move / stop sounds for every piece', count: TOKENS.length },
  ];
  const meta = BOARD_META[scope], groups = {};
  BOARD[scope].board.forEach(t => { if (t.t === 'p') (groups[t.g] = groups[t.g] || []).push(t); });
  const cnt = f => BOARD[scope].board.filter(f).length;
  return [
    { id: 'board', icon: '🏙️', name: 'Board identity', desc: 'City name and blurb shown in the game', count: 1 },
    ...Object.keys(groups).map(g => ({
      id: 'g:' + g, dot: meta.G[g], name: meta.GROUP_NAMES[g] + ' group',
      desc: groups[g].map(t => t.n).join(' · '), count: groups[g].length })),
    { id: 'hubs', icon: '🚌', name: 'Hubs & bills', desc: 'Stations and utilities', count: cnt(t => t.t === 'rail' || t.t === 'util') },
    { id: 'special', icon: '⭐', name: 'Special tiles', desc: 'Go, jail, taxes, card spaces', count: cnt(t => !['p', 'rail', 'util'].includes(t.t)) },
    { id: 'chance', icon: '❓', ...CARD_CATS.chance, count: BOARD[scope].chance.length },
    { id: 'chest', icon: '👜', ...CARD_CATS.chest, count: BOARD[scope].chest.length },
    { id: 'chest-classic', icon: '🧺', ...CARD_CATS['chest-classic'], count: (BOARD[scope].chestClassic || []).length },
    { id: 'pools', icon: '💬', name: 'State phrase pools', desc: scopeName(scope) + '-only lines — override shared', count: poolKeys(scope).length },
  ];
}

const catName = (scope, cat) => (categories(scope).find(c => c.id === cat) || {}).name || cat;

/* ---------- list rendering ---------- */
function tileRow(scope, t) {
  const p = patchFor(scope, 'tiles', t.label);
  const cur = (p && p.value.n) || t.n;
  const from = p && p.from.n ? badge(p.from.n) : '';
  return `<div class="arow click" data-open="${esc(t.label)}">
    <div class="aleft"><span class="hband" style="background:${t.g ? BOARD_META[scope].G[t.g] : '#5d6b70'}"></span>
      <b>${esc(cur)}</b>${from}<code class="alabel">${esc(t.label)}</code></div>
    ${refLine(t.ref)}</div>`;
}
function cardRow(scope, c, deck) {
  const p = patchFor(scope, 'cards', c.id);
  const cur = (p && p.value.t) || c.t;
  const from = p && p.from.t ? badge(p.from.t) : '';
  return `<div class="arow click" data-open="${esc(c.id)}">
    <div class="aleft"><b class="cardtext">${esc(cur)}</b>${from}<code class="alabel">${esc(c.id)}</code></div></div>`;
}
function poolRow(scope, key) {
  const r = resolvePool(scope, key);
  const own = (CONTENT[scope].pools[key] || []).length;
  return `<div class="arow click" data-open="${esc(key)}">
    <div class="aleft"><b>${esc(key)}</b>${r.lines.length ? badge(r.tier) : '<span class="badge b-none">built-in</span>'}
      <code class="alabel">${own} here · ${r.tier === 'state' ? 'wins' : r.lines.length ? 'from ' + r.tier : 'no lines yet'}</code></div></div>`;
}
function soundRow(scope, label, title) {
  const n = ((MANIFEST[scope] || {})[label] || []).length;
  return `<div class="arow click" data-open="${esc(label)}">
    <div class="aleft"><b>${esc(title || label)}</b><code class="alabel">${esc(label)} · ${n} sound${n === 1 ? '' : 's'}</code></div></div>`;
}

function boardRow(scope) {
  const def = BOARDS[scope], m = metaFor(scope);
  const cur = m.value.name || def.name;
  const from = m.from.name ? badge('state') : '<span class="badge b-none">built-in</span>';
  return `<div class="arow click" data-open="identity">
    <div class="aleft"><b>${esc(cur)}</b>${from}<code class="alabel">name · blurb</code></div>
    <div class="aref">built-in: <b>${esc(def.name)}</b> — ${esc(def.sub)}</div></div>`;
}
function renderList(scope, cat) {
  let h = '';
  if (cat === 'board') {
    h = boardRow(scope);
  } else if (cat === 'pools') {
    h = poolKeys(scope).map(k => poolRow(scope, k)).join('');
  } else if (cat === 'events') {
    h = Object.keys(MANIFEST.shared).map(l => soundRow('shared', l)).join('');
  } else if (cat === 'tokens') {
    h = TOKENS.map(([, name, slug]) => {
      const p = patchFor('shared', 'tokens', slug);
      const cur = (p && p.value.n) || name;
      return `<div class="arow click" data-open="${esc(slug)}">
      <div class="aleft"><span class="atok">${esc(cur)}</span>${p && p.from.n ? badge('shared') : ''}<code class="alabel">token-${esc(slug)}-move / -stop</code></div></div>`;
    }).join('');
  } else if (isCardCat(cat)) {
    h = cardItems(scope, cat).map(c => cardRow(scope, c, cat)).join('');
  } else {
    h = tileItems(scope, cat).map(t => tileRow(scope, t)).join('');
  }
  $('#admin-main').innerHTML = h || '<p class="fnote">Nothing here.</p>';
}

function renderScope(scope) {
  $('#admin-main').innerHTML = `<div class="catgrid">${categories(scope).map(c =>
    `<a class="catcard" href="#/${esc(scope)}/${esc(c.id)}">
      <span class="caticon">${c.dot ? `<span class="gdot" style="background:${c.dot}"></span>` : c.icon}</span>
      <b>${esc(c.name)}</b><span class="catdesc">${esc(c.desc)}</span>
      <span class="catcount">${c.count} item${c.count === 1 ? '' : 's'}</span></a>`).join('')}</div>`;
}

function renderHome() {
  $('#admin-main').innerHTML = `<div class="catgrid">${SCOPES.map(s => {
    const desc = s === 'shared'
      ? 'Text, phrase pools and sounds that apply to every board'
      : `${BOARDS[s].sub} — properties, decks, photos, state lines`;
    const icon = s === 'shared' ? '🌍' : '🏙️';
    return `<a class="catcard" href="#/${esc(s)}"><span class="caticon">${icon}</span>
      <b>${esc(scopeName(s))}</b><span class="catdesc">${esc(desc)}</span></a>`;
  }).join('')}</div>`;
}

/* ---------- popup editor ---------- */
let editing = null; // {scope, cat, key, type}

function openEditor(scope, cat, key) {
  const type = cat === 'pools' ? 'pool' : cat === 'events' ? 'sounds' : cat === 'tokens' ? 'token'
    : cat === 'board' ? 'board' : isCardCat(cat) ? 'card' : 'tile';
  editing = { scope, cat, key, type };
  let body = '';
  if (type === 'tile') {
    const t = tileItems(scope, cat).find(x => x.label === key);
    if (!t) return;
    const p = patchFor(scope, 'tiles', key);
    const cur = (p && p.value.n) || t.n;
    const photoable = ['p', 'rail', 'util', 'chance', 'chest'].includes(t.t);
    const soundable = ['p', 'rail', 'util'].includes(t.t);
    body = `<h2>${esc(cur)}</h2>
      <p class="fnote">Label <code>${esc(key)}</code> · default name <code>${esc(t.n)}</code> ${p && p.from.n ? badge(p.from.n) : '<span class="badge b-none">built-in</span>'}</p>
      <label class="fld">Name<input id="ed-name" class="ain wide" value="${esc(cur)}"></label>
      ${refLine(t.ref)}
      ${photoable ? imageWidget(scope, key) : ''}
      ${soundable ? soundWidget(scope, key + '-arrive') + soundWidget(scope, key + '-rent') : ''}`;
  } else if (type === 'card') {
    const c = cardItems(scope, cat).find(x => x.id === key);
    if (!c) return;
    const p = patchFor(scope, 'cards', key);
    const cur = (p && p.value.t) || c.t;
    body = `<h2>${esc(CARD_CATS[cat].name)}</h2>
      <p class="fnote">Id <code>${esc(key)}</code> ${p && p.from.t ? badge(p.from.t) : '<span class="badge b-none">built-in</span>'}</p>
      <label class="fld">Card text<textarea id="ed-text" class="aint" rows="3">${esc(cur)}</textarea></label>
      ${soundWidget(scope, key)}`;
  } else if (type === 'pool') {
    const own = CONTENT[scope].pools[key] || [];
    const other = scope === 'shared' ? null : (CONTENT.shared.pools[key] || []);
    body = `<h2>Phrase pool</h2>
      <p class="fnote">Key <code>${esc(key)}</code> — one line per row. The game draws from here first, then ${scope === 'shared' ? 'nothing (this is the shared tier)' : 'the shared tier'}.</p>
      <label class="fld">Lines for ${esc(scopeName(scope))}<textarea id="ed-pool" class="aint mono" rows="6">${esc(own.join('\n'))}</textarea></label>
      ${other && other.length ? `<p class="fnote">Shared fallback (edit in the Shared scope):</p>
        <div class="poolview">${other.map(l => `<div>${esc(l)} ${badge('shared')}</div>`).join('')}</div>` : ''}`;
  } else if (type === 'sounds') {
    body = `<h2>Event sound</h2><p class="fnote">Label <code>${esc(key)}</code></p>${soundWidget(scope, key)}`;
  } else if (type === 'token') {
    const tok = TOKENS.find(t => t[2] === key);
    if (!tok) return;
    const p = patchFor('shared', 'tokens', key);
    const cur = (p && p.value.n) || tok[1];
    body = `<h2>${tok[0]} Token</h2>
      <p class="fnote">Slug <code>${esc(key)}</code> · default name <code>${esc(tok[1])}</code> ${p && p.from.n ? badge('shared') : '<span class="badge b-none">built-in</span>'} — the emoji stays the token's identity, only the name shown beside it changes.</p>
      <label class="fld">Display name<input id="ed-name" class="ain wide" value="${esc(cur)}"></label>
      <h2>Token sounds</h2><p class="fnote">token-${esc(key)}-move / -stop</p>
      ${soundWidget(scope, 'token-' + key + '-move')}${soundWidget(scope, 'token-' + key + '-stop')}`;
  } else if (type === 'board') {
    const def = BOARDS[scope], m = metaFor(scope);
    const name = m.value.name || def.name, sub = m.value.sub || def.sub;
    body = `<h2>Board identity</h2>
      <p class="fnote">The city name and blurb the game shows in its pickers, intro and log. ${m.from.name || m.from.sub ? badge('state') : '<span class="badge b-none">built-in</span>'}</p>
      <label class="fld">Board name<input id="ed-bname" class="ain wide" value="${esc(name)}"></label>
      <p class="fnote">Built-in: <code>${esc(def.name)}</code></p>
      <label class="fld">Blurb<textarea id="ed-bsub" class="aint" rows="3">${esc(sub)}</textarea></label>
      <p class="fnote">Built-in: ${esc(def.sub)}</p>`;
  }
  $('#edit-body').innerHTML = body;
  $('#edit-status').textContent = '';
  $('#edit-revert').hidden = !(type === 'tile' || type === 'card' || type === 'pool' || type === 'token' || type === 'board');
  $('#dlg-edit').hidden = false;
  const first = $('#ed-name') || $('#ed-bname') || $('#ed-text') || $('#ed-pool');
  if (first) first.focus();
}
function closeEditor() {
  $('#dlg-edit').hidden = true;
  editing = null;
  if (location.hash.includes('/')) {
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    history.replaceState(null, '', '#/' + [parts[0], parts[1]].filter(Boolean).map(encodeURIComponent).join('/'));
  }
}

async function saveEditor() {
  if (!editing) return;
  const { scope, type, key } = editing;
  let ok = true;
  if (type === 'tile') {
    const v = $('#ed-name').value.trim();
    const t = tileItems(scope, editing.cat).find(x => x.label === key);
    const o = CONTENT[scope].tiles[key] = CONTENT[scope].tiles[key] || {};
    if (v && v !== t.n) o.n = v; else delete o.n;
    if (!Object.keys(o).length) delete CONTENT[scope].tiles[key];
    ok = await saveTier(scope);
  } else if (type === 'card') {
    const v = $('#ed-text').value.trim();
    const c = cardItems(scope, editing.cat).find(x => x.id === key);
    const o = CONTENT[scope].cards[key] = CONTENT[scope].cards[key] || {};
    if (v && v !== c.t) o.t = v; else delete o.t;
    if (!Object.keys(o).length) delete CONTENT[scope].cards[key];
    ok = await saveTier(scope);
  } else if (type === 'pool') {
    const lines = $('#ed-pool').value.split('\n').map(s => s.trim()).filter(Boolean);
    if (lines.length) CONTENT[scope].pools[key] = lines; else delete CONTENT[scope].pools[key];
    ok = await saveTier(scope);
  } else if (type === 'token') {
    const v = $('#ed-name').value.trim();
    const tok = TOKENS.find(t => t[2] === key);
    const o = CONTENT[scope].tokens[key] = CONTENT[scope].tokens[key] || {};
    if (v && v !== tok[1]) o.n = v; else delete o.n;
    if (!Object.keys(o).length) delete CONTENT[scope].tokens[key];
    ok = await saveTier(scope);
  } else if (type === 'board') {
    const def = BOARDS[scope];
    const m = CONTENT[scope].meta = CONTENT[scope].meta || {};
    const nv = $('#ed-bname').value.trim(), sv = $('#ed-bsub').value.trim();
    if (nv && nv !== def.name) m.name = nv; else delete m.name;
    if (sv && sv !== def.sub) m.sub = sv; else delete m.sub;
    ok = await saveTier(scope);
  }
  $('#edit-status').textContent = ok ? 'Saved.' : 'Save failed — is save.py running?';
  if (ok) { render(); closeEditor(); }
}

async function revertEditor() {
  if (!editing) return;
  const { scope, type, key } = editing;
  if (!confirm('Remove your override? The built-in text comes back.')) return;
  if (type === 'tile') delete CONTENT[scope].tiles[key];
  else if (type === 'card') delete CONTENT[scope].cards[key];
  else if (type === 'pool') delete CONTENT[scope].pools[key];
  else if (type === 'token') delete CONTENT[scope].tokens[key];
  else if (type === 'board') CONTENT[scope].meta = {};
  if (await saveTier(scope)) { render(); closeEditor(); }
  else $('#edit-status').textContent = 'Save failed — is save.py running?';
}

/* ---------- chrome ---------- */
function renderChrome() {
  $('#scopes').innerHTML = SCOPES.map(s =>
    `<a class="sc${s === curScope ? ' on' : ''}" href="#/${esc(s)}">${s === 'shared' ? '🌍 ' : '🏙️ '}${esc(scopeName(s))}</a>`).join('');
  const parts = [
    `<a href="#/">Board room</a>`,
    curScope && `<a href="#/${esc(curScope)}">${esc(scopeName(curScope))}</a>`,
    curCat && `<a href="#/${esc(curScope)}/${esc(curCat)}">${esc(catName(curScope, curCat))}</a>`,
    curKey && `<span>${esc(curKey)}</span>`,
  ].filter(Boolean);
  $('#crumbs').innerHTML = parts.join('<span class="csep">/</span>');
}

/* ---------- router ---------- */
function render() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const [scope, cat, key] = parts;
  if (scope && !SCOPES.includes(scope)) { location.hash = '#/'; return; }
  curScope = scope || null; curCat = cat || null; curKey = key || null;
  renderChrome();
  if (!scope) return renderHome();
  if (!cat) return renderScope(scope);
  renderList(scope, cat);
  if (key) openEditor(scope, cat, key);
}

/* ---------- delegated events ---------- */
/* one file with every tier, manifest and image map — a backup you can
   diff, or drop straight back onto a fresh deploy's content/ tree */
function exportAll() {
  const dump = { exported: new Date().toISOString(), content: CONTENT, audio: MANIFEST, images: IMAGES };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' }));
  a.download = 'monopoly-ng-content.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

document.addEventListener('click', async e => {
  if (e.target.closest('[data-close]')) return closeEditor();
  if (e.target === $('#dlg-edit')) return closeEditor(); // backdrop
  const pl = e.target.closest('[data-play]');
  if (pl) return previewAudio(pl.dataset.play);
  if (e.target.closest('#export-all')) return exportAll();
  const del = e.target.closest('[data-del]');
  if (del) {
    const { del: kind, scope, name } = del.dataset;
    if (!confirm(`Delete ${name}?`)) return;
    await removeFile(uploadDir(kind, scope), name);
    if (kind === 'audio') {
      const m = MANIFEST[scope];
      for (const label in m) m[label] = m[label].filter(f => f !== name);
      await postJSON(audioManifestUrl(scope), m);
    } else {
      for (const k in IMAGES[scope]) if (IMAGES[scope][k] === name) delete IMAGES[scope][k];
      await postJSON(imagesUrl(scope), IMAGES[scope]);
    }
    return render();
  }
  if (e.target.closest('#edit-save')) return saveEditor();
  if (e.target.closest('#edit-revert')) return revertEditor();
  const row = e.target.closest('[data-open]');
  if (row && !e.target.closest('.dlg')) {
    const cat = curCat;
    location.hash = '#/' + [curScope, cat, row.dataset.open].map(encodeURIComponent).join('/');
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#dlg-edit').hidden) closeEditor(); });

document.addEventListener('change', async e => {
  const inp = e.target;
  if (inp.type !== 'file' || !inp.dataset.up) return;
  const { up, scope, label } = inp.dataset;
  if (up === 'images') {
    const f = inp.files[0];
    if (f && await upload(uploadDir('images', scope), f)) {
      IMAGES[scope][label] = f.name;
      await postJSON(imagesUrl(scope), IMAGES[scope]);
    }
  } else {
    const m = MANIFEST[scope];
    let added = false;
    for (const f of inp.files) {
      if (await upload(uploadDir('audio', scope), f)) {
        (m[label] = m[label] || []).includes(f.name) || m[label].push(f.name);
        added = true;
      }
    }
    if (added) await postJSON(audioManifestUrl(scope), m);
  }
  if (!$('#dlg-edit').hidden && editing) {
    /* refresh the widgets in place without discarding unsaved text edits */
    const keep = { n: $('#ed-name')?.value, t: $('#ed-text')?.value, p: $('#ed-pool')?.value };
    openEditor(editing.scope, editing.cat, editing.key);
    if (keep.n != null && $('#ed-name')) $('#ed-name').value = keep.n;
    if (keep.t != null && $('#ed-text')) $('#ed-text').value = keep.t;
    if (keep.p != null && $('#ed-pool')) $('#ed-pool').value = keep.p;
  } else render();
});

window.addEventListener('hashchange', () => { if (!$('#dlg-edit').hidden) closeEditor(); render(); });

/* ---------- boot ---------- */
(async () => {
  for (const id of Object.keys(BOARDS)) {
    BOARD[id] = { board: BOARDS[id].board.map(t => ({ ...t })), chance: BOARDS[id].chance, chest: BOARDS[id].chest, chestClassic: BOARDS[id].chestClassic };
    assignLabels(BOARD[id].board);
  }
  await Promise.all(SCOPES.map(async scope => {
    const [content, manifest] = await Promise.all([
      getJSON(contentUrl(scope), null), getJSON(audioManifestUrl(scope), null),
    ]);
    CONTENT[scope] = content && typeof content === 'object'
      ? { tiles: content.tiles || {}, cards: content.cards || {}, pools: content.pools || {},
          meta: content.meta || {}, tokens: content.tokens || {} } : EMPTY();
    MANIFEST[scope] = manifest && typeof manifest === 'object' ? manifest : {};
    setContentData(scope, CONTENT[scope]);
  }));
  await Promise.all(Object.keys(BOARDS).map(async id => {
    const im = await getJSON(imagesUrl(id), null);
    IMAGES[id] = im && typeof im === 'object' ? im : {};
  }));
  render();
})();
