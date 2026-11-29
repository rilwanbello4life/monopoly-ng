/* audio.js — localized banter player, two tiers.
   Every game moment carries a standardized label (see audio/README.md and
   engine.js assignLabels). Two manifests map labels to audio files:
   audio/shared/manifest.json (game events, tokens — every board) and
   audio/states/<board>/manifest.json (that board's tiles and cards).
   play() checks the current board's manifest first, then shared, then stays
   silent. Missing files or manifests never break the game. Paths come from
   paths.js, so the whole tree can live in an object store. */

import { audioManifestUrl, audioFileUrl } from './paths.js';

const manifests = {}; // scope -> {label: [files]}
let boardId = null;
let muted = false;
try { muted = localStorage.getItem('ng-muted') === '1'; } catch (e) {}

async function getJSON(url) {
  try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : {}; }
  catch (e) { return {}; }
}

async function loadScope(scope) {
  if (!manifests[scope]) {
    const m = await getJSON(audioManifestUrl(scope));
    manifests[scope] = m && typeof m === 'object' ? m : {};
  }
  return manifests[scope];
}

export async function loadAudio() { await loadScope('shared'); }

/* called when the player picks a state — that board's sounds join the shared ones */
export async function setAudioBoard(id) {
  boardId = id;
  await loadScope(id);
}

export function play(label) {
  if (muted) return;
  let scope = 'shared', files = manifests.shared && manifests.shared[label];
  if (boardId && manifests[boardId] && manifests[boardId][label]) {
    scope = boardId; files = manifests[boardId][label]; // the board's own banter wins
  }
  if (!files || !files.length) return;
  const f = files[Math.floor(Math.random() * files.length)];
  try {
    const a = new Audio(audioFileUrl(scope, f));
    a.volume = 0.85;
    a.play().catch(() => {}); // autoplay policy or missing file — stay silent
  } catch (e) {}
}

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('ng-muted', muted ? '1' : '0'); } catch (e) {}
  return muted;
}
