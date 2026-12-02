/* content.js — the two-tier content layer, DOM-free so node tests can import it.

   Two tiers: `shared` (applies to every board — pidgin pools, generic text)
   and one per state board. Precedence everywhere: state > shared > the board
   file's own defaults. Tiles are keyed by their assignLabels label (unique
   within a board, stable because boards/REFERENCE.md freezes the 40-tile
   structure); cards are keyed by their unique `id`; token (piece) names are
   keyed by slug in the shared tier; `meta` carries board-level text (name,
   blurb) for one state.

   Pools are lists of slang/joke/banter lines keyed by the same label
   namespace the audio uses (event.<sfx-label>, card.<deck>.flavor,
   toast.<name>). The game draws state pool first, falls back to shared,
   then to nothing — a missing or malformed pool never breaks a turn.

   The admin fetches the tier files itself and injects them with
   setContentData, then uses patchFor/resolvePool for its override badges —
   the same functions the game uses, so admin and game can never disagree. */

import { assignLabels } from './engine.js';
import { contentUrl, imagesUrl, imageFileUrl } from './paths.js';

const EMPTY = () => ({ tiles: {}, cards: {}, pools: {}, meta: {}, tokens: {} });
const shared = EMPTY();
const states = new Map();      // boardId -> {tiles, cards, pools}
const imageManifests = new Map(); // boardId -> {label: filename}

async function getJSON(url) {
  try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : null; }
  catch (e) { return null; }
}

function normalize(d) {
  if (!d || typeof d !== 'object') return EMPTY();
  const out = EMPTY();
  for (const kind of ['tiles', 'cards', 'tokens']) {
    if (d[kind] && typeof d[kind] === 'object') {
      for (const [k, v] of Object.entries(d[kind])) if (v && typeof v === 'object') out[kind][k] = v;
    }
  }
  if (d.meta && typeof d.meta === 'object') {
    for (const [k, v] of Object.entries(d.meta)) if (typeof v === 'string' && v.trim()) out.meta[k] = v;
  }
  if (d.pools && typeof d.pools === 'object') {
    for (const [k, v] of Object.entries(d.pools)) if (Array.isArray(v)) out.pools[k] = v.filter(x => typeof x === 'string');
  }
  return out;
}

/* ---------- loading ---------- */

export async function loadShared() {
  Object.assign(shared, normalize(await getJSON(contentUrl('shared'))));
}

export async function loadState(boardId) {
  if (!states.has(boardId)) states.set(boardId, normalize(await getJSON(contentUrl(boardId))));
  return states.get(boardId);
}

export async function loadImageManifest(boardId) {
  if (!imageManifests.has(boardId)) {
    const d = await getJSON(imagesUrl(boardId));
    imageManifests.set(boardId, d && typeof d === 'object' ? d : {});
  }
  return imageManifests.get(boardId);
}

/* test/admin injection: skip the fetch for one scope */
export function setContentData(scope, data) {
  const n = normalize(data);
  if (scope === 'shared') Object.assign(shared, n);
  else states.set(scope, n);
}

const stateOf = b => states.get(b) || EMPTY();

/* ---------- merged reads ---------- */

/* the merged override for one tile/card key, with per-field provenance:
   { value: {...fields}, from: { n: 'state', t: 'shared' } } — or null */
export function patchFor(boardId, kind, key) {
  const s = shared[kind][key], t = stateOf(boardId)[kind][key];
  if (!s && !t) return null;
  const value = Object.assign({}, s, t);
  const from = {};
  if (s) for (const k in s) from[k] = 'shared';
  if (t) for (const k in t) from[k] = 'state';
  return { value, from };
}

/* board-level text (name, blurb) — merged across tiers with provenance,
   same shape as patchFor. The board file's own name/sub stay the fallback. */
export function metaFor(boardId) {
  const st = stateOf(boardId).meta;
  const value = Object.assign({}, shared.meta, st);
  const from = {};
  for (const k in shared.meta) from[k] = 'shared';
  for (const k in st) from[k] = 'state';
  return { value, from };
}

/* the board's display identity as the game should show it: board defaults
   with both content tiers layered over — the text counterpart of applyContent */
export function applyMeta(b, boardId) {
  return Object.assign({ name: b.name, sub: b.sub }, metaFor(boardId).value);
}

/* a token's (playable object's) display name override, or null. Tokens are
   shared-tier only — the emoji stays the identity (players store it, slugOf
   maps it), only the name shown beside it is editable. */
export function tokenName(slug) {
  const p = patchFor('shared', 'tokens', slug);
  return (p && p.value.n) || null;
}

/* clone the board data and layer both tiers over it — the board files stay
   the untouched reference and every game starts from the merged view */
export function applyContent(b, boardId) {
  const board = b.board.map(t => ({ ...t }));
  const chance = b.chance.map(c => ({ ...c }));
  const chest = b.chest.map(c => ({ ...c }));
  const chestClassic = (b.chestClassic || []).map(c => ({ ...c }));
  assignLabels(board);
  const patchDeck = deck => deck.forEach(c => { const p = patchFor(boardId, 'cards', c.id); if (p) Object.assign(c, p.value); });
  patchDeck(chance); patchDeck(chest); patchDeck(chestClassic);
  board.forEach(t => { const p = patchFor(boardId, 'tiles', t.label); if (p) Object.assign(t, p.value); });
  return { board, chance, chest, chestClassic };
}

/* ---------- phrase pools ---------- */

/* state pool wins outright when it has lines; otherwise shared; otherwise
   the caller's built-in default. tier tells the admin where a line came from. */
export function resolvePool(boardId, poolKey) {
  try {
    const t = stateOf(boardId).pools[poolKey];
    if (Array.isArray(t) && t.length) return { lines: t, tier: 'state' };
    const s = shared.pools[poolKey];
    if (Array.isArray(s) && s.length) return { lines: s, tier: 'shared' };
  } catch (e) {}
  return { lines: [], tier: 'default' };
}

/* a random line from the resolved pool, or null — never throws */
export function drawLine(boardId, poolKey) {
  const { lines, tier } = resolvePool(boardId, poolKey);
  if (!lines.length) return null;
  return { text: lines[Math.floor(Math.random() * lines.length)], tier };
}

/* ---------- images ---------- */

export function imageUrl(boardId, label) {
  const m = imageManifests.get(boardId);
  const f = m && m[label];
  return f ? imageFileUrl(boardId, f) : null;
}

/* ---------- admin-side checks ---------- */

/* every card id in a board must be unique across ALL its decks — ids key the
   content and audio tiers, which are one flat namespace per scope */
export function assertUniqueCardIds(b) {
  const bad = [];
  const seen = new Set();
  for (const deck of ['chance', 'chest', 'chestClassic']) {
    (b[deck] || []).forEach(c => { if (seen.has(c.id)) bad.push(c.id); seen.add(c.id); });
  }
  return bad;
}
