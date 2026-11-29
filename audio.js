/* audio.js — localized banter player.
   Every game moment carries a standardized label (see audio/README.md and
   engine.js assignLabels). audio/manifest.json maps each label to a list of
   audio file names in this folder; one is picked at random and played.
   Missing files or a missing manifest are silent — the game never breaks
   because audio is absent. */

let manifest = null;
let muted = false;
try { muted = localStorage.getItem('ng-muted') === '1'; } catch (e) {}

export async function loadAudio() {
  try {
    const r = await fetch('audio/manifest.json', { cache: 'no-store' });
    manifest = r.ok ? await r.json() : {};
  } catch (e) { manifest = {}; }
}

export function play(label) {
  if (muted || !manifest) return;
  const files = manifest[label];
  if (!files || !files.length) return;
  const f = files[Math.floor(Math.random() * files.length)];
  try {
    const a = new Audio('audio/' + f);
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
