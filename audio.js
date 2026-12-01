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

/* One voice at a time. Banter is spoken, and two people talking over each
   other is noise, so a new cue cuts the one still playing — the newest
   moment is the one being narrated. */
let channel = null;
/* How long each clip runs, learned the first time it plays. The beat
   timeline asks for this before a cue so it can hold the screen until the
   line has finished — see cueLength(). Nothing is known on the first play,
   which is correct: the very first time, the cue rides over the animation. */
const lengths = new Map();

function pick(label) {
  let scope = 'shared', files = manifests.shared && manifests.shared[label];
  if (boardId && manifests[boardId] && manifests[boardId][label]) {
    scope = boardId; files = manifests[boardId][label]; // the board's own banter wins
  }
  if (!files || !files.length) return null;
  return { scope, file: files[Math.floor(Math.random() * files.length)] };
}

export function play(label) {
  if (muted) return 0;
  const hit = pick(label);
  if (!hit) return 0;
  const url = audioFileUrl(hit.scope, hit.file);
  try {
    if (channel) { channel.pause(); channel.currentTime = 0; }
    const a = new Audio(url);
    a.volume = 0.85;
    a.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(a.duration)) lengths.set(url, Math.round(a.duration * 1000));
    });
    a.addEventListener('ended', () => { if (channel === a) channel = null; });
    channel = a;
    a.play().catch(() => {}); // autoplay policy or missing file — stay silent
    return lengths.get(url) || 0;
  } catch (e) { return 0; }
}

/* The longest clip this label might play, in ms, or 0 if nothing is recorded
   for it yet. Used by the beat timeline to decide how long to hold. Capped,
   because a cue should punctuate a moment, not become the moment. */
export function cueLength(label, cap = 2400) {
  if (muted) return 0;
  const hit = pick(label);
  if (!hit) return 0;
  return Math.min(cap, lengths.get(audioFileUrl(hit.scope, hit.file)) || 0);
}

/* true while a cue is still speaking — the UI uses it to avoid stacking */
export function speaking() { return !!channel && !channel.paused && !channel.ended; }

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('ng-muted', muted ? '1' : '0'); } catch (e) {}
  return muted;
}
