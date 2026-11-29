/* admin.js — the board room. Edits card/property text (saved to content.json),
   uploads/removes banter sounds (audio/ + manifest) and area photos
   (images/ + images.json). Every row shows the original Monopoly ref beside
   the current text so any board can be checked against the source. */
import { BOARDS } from './boards/index.js';
import { G, GROUP_NAMES } from './boards/lagos.js';
import { assignLabels } from './engine.js';
import { TOKENS } from './tokens.js';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const B = BOARDS.lagos;

let CONTENT = { tiles: {}, cards: {} };
let IMAGES = {};
let MANIFEST = {};
let dirty = false;

async function getJSON(url, fallback) {
  try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : fallback; }
  catch (e) { return fallback; }
}
async function postJSON(url, data) {
  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify(data) });
    return r.ok;
  } catch (e) { return false; }
}
async function upload(dir, file) {
  try {
    const r = await fetch(`/file?dir=${dir}&name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
    return r.ok;
  } catch (e) { return false; }
}
async function removeFile(dir, name) {
  try {
    const r = await fetch(`/api/delete?dir=${dir}&name=${encodeURIComponent(name)}`, { method: 'POST' });
    return r.ok;
  } catch (e) { return false; }
}

/* ---------- widgets ---------- */
const refLine = r => r ? `<div class="aref">original: <b>${esc(r.name)}</b> — ${esc(r.text)}</div>` : '';

function soundWidget(label) {
  const files = MANIFEST[label] || [];
  const chips = files.map(f =>
    `<span class="fchip">${esc(f)}<button class="fx" data-del="audio" data-name="${esc(f)}" data-label="${esc(label)}" title="delete">✕</button></span>`).join('');
  return `<div class="snd"><span class="sndlabel">${esc(label)}</span>
    <span class="fchips">${chips || '<i class="nof">no sounds</i>'}</span>
    <label class="up">＋ sound<input type="file" accept="audio/*" multiple hidden data-label="${esc(label)}"></label></div>`;
}

function imageWidget(label) {
  const f = IMAGES[label];
  const pic = f
    ? `<span class="fchip big"><img src="images/${encodeURIComponent(f)}" alt="">${esc(f)}<button class="fx" data-del="images" data-name="${esc(f)}" data-label="${esc(label)}" title="remove photo">✕</button></span>`
    : '<i class="nof">no photo</i>';
  return `<div class="snd"><span class="sndlabel">photo</span><span class="fchips">${pic}</span>
    <label class="up">＋ photo<input type="file" accept="image/*" hidden data-imglabel="${esc(label)}"></label></div>`;
}

/* ---------- rows ---------- */
function tileRow(t) {
  const cur = (CONTENT.tiles[t.label] && CONTENT.tiles[t.label].n) || t.n;
  const band = t.g ? G[t.g] : '#5d6b70';
  const photoable = ['p', 'rail', 'util', 'chance', 'chest'].includes(t.t);
  return `<div class="arow">
    <div class="aleft"><span class="hband" style="background:${band}"></span>
      <input class="ain" data-tile="${esc(t.label)}" value="${esc(cur)}" aria-label="name">
      <code class="alabel">${esc(t.label)}</code></div>
    ${refLine(t.ref)}
    ${photoable ? imageWidget(t.label) : ''}
    ${soundWidget(t.label)}</div>`;
}

function cardRow(c, deck, i) {
  const key = deck + ':' + i;
  const cur = (CONTENT.cards[key] && CONTENT.cards[key].t) || c.t;
  return `<div class="arow">
    <div class="aleft"><input class="ain wide" data-card="${esc(key)}" value="${esc(cur)}" aria-label="card text">
      <code class="alabel">${esc(c.id)}</code></div>
    ${refLine(c.ref)}
    ${soundWidget(c.id)}</div>`;
}

/* ---------- page ---------- */
function render() {
  const board = B.board.map(t => ({ ...t }));
  assignLabels(board);
  const groups = {};
  board.forEach(t => { if (t.t === 'p') (groups[t.g] = groups[t.g] || []).push(t); });
  const others = board.filter(t => t.t === 'rail' || t.t === 'util');
  const specials = board.filter(t => !['p', 'rail', 'util'].includes(t.t));

  let h = '';
  for (const g of Object.keys(groups)) {
    h += `<section><h2><span class="gdot" style="background:${G[g]}"></span>${esc(GROUP_NAMES[g])}</h2>
      ${groups[g].map(tileRow).join('')}</section>`;
  }
  h += `<section><h2>Hubs &amp; bills</h2>${others.map(tileRow).join('')}</section>`;
  h += `<section><h2>Special tiles</h2>${specials.map(tileRow).join('')}</section>`;
  h += `<section><h2>Chance deck</h2>${B.chance.map((c, i) => cardRow(c, 'chance', i)).join('')}</section>`;
  h += `<section><h2>CDA deck (Community Chest)</h2>${B.chest.map((c, i) => cardRow(c, 'chest', i)).join('')}</section>`;
  h += `<section><h2>Tokens</h2>${TOKENS.map(([, name, slug]) => `
    <div class="arow"><div class="aleft"><span class="atok">${name}</span></div>
      ${soundWidget('token-' + slug + '-move')}${soundWidget('token-' + slug + '-stop')}</div>`).join('')}</section>`;
  $('#admin-main').innerHTML = h;
}

function setDirty(on) {
  dirty = on;
  $('#savebar').hidden = !on;
}

/* ---------- events (delegated) ---------- */
$('#admin-main').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.tile != null) {
    const o = CONTENT.tiles[t.dataset.tile] = CONTENT.tiles[t.dataset.tile] || {};
    o.n = t.value;
  } else if (t.dataset.card != null) {
    const o = CONTENT.cards[t.dataset.card] = CONTENT.cards[t.dataset.card] || {};
    o.t = t.value;
  } else return;
  setDirty(true);
});

$('#admin-main').addEventListener('change', async e => {
  const inp = e.target;
  if (inp.type !== 'file') return;
  if (inp.dataset.imglabel != null) {
    const f = inp.files[0];
    if (f && await upload('images', f)) {
      IMAGES[inp.dataset.imglabel] = f.name;
      await postJSON('images.json', IMAGES);
      render();
    }
    return;
  }
  const label = inp.dataset.label;
  let added = false;
  for (const f of inp.files) {
    if (await upload('audio', f)) {
      (MANIFEST[label] = MANIFEST[label] || []).includes(f.name) || MANIFEST[label].push(f.name);
      added = true;
    }
  }
  if (added) { await postJSON('audio/manifest.json', MANIFEST); render(); }
});

$('#admin-main').addEventListener('click', async e => {
  const btn = e.target.closest('[data-del]');
  if (!btn) return;
  const { del, name, label } = btn.dataset;
  if (!confirm(`Delete ${name}?`)) return;
  await removeFile(del, name);
  if (del === 'audio') {
    MANIFEST[label] = (MANIFEST[label] || []).filter(f => f !== name);
    await postJSON('audio/manifest.json', MANIFEST);
  } else {
    delete IMAGES[label];
    await postJSON('images.json', IMAGES);
  }
  render();
});

$('#btn-save').onclick = async () => {
  const ok = await postJSON('content.json', CONTENT);
  $('#savemsg').textContent = ok ? 'Saved. Refresh the game to see it.' : 'Save failed — is save.py running?';
  if (ok) setDirty(false);
};
$('#btn-discard').onclick = () => location.reload();

/* ---------- boot ---------- */
(async () => {
  [CONTENT, IMAGES, MANIFEST] = await Promise.all([
    getJSON('content.json', null), getJSON('images.json', null), getJSON('audio/manifest.json', null),
  ]);
  CONTENT = CONTENT && typeof CONTENT === 'object' ? { tiles: CONTENT.tiles || {}, cards: CONTENT.cards || {} } : { tiles: {}, cards: {} };
  IMAGES = IMAGES && typeof IMAGES === 'object' ? IMAGES : {};
  MANIFEST = MANIFEST && typeof MANIFEST === 'object' ? MANIFEST : {};
  render();
})();
