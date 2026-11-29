/* paths.js — the single owner of every content/asset URL in the game.
   Reads are plain static GETs under one predictable tree, so the whole
   content/ + audio/ + images/ tree can be uploaded to an object store
   verbatim: set window.__ASSET_BASE__ = 'https://bucket…/' in the HTML
   before the modules load, and every fetch and <img>/<Audio> src follows.
   Writes (the admin's saves) stay server-side — the bucket is read-only.

   Tree (scope is 'shared' or a board id like 'lagos'):
     content/shared.json                  shared tier: pools, text for all boards
     content/states/<id>.json             state tier: overrides + state pools
     audio/shared/manifest.json           game-event + token sounds (all boards)
     audio/states/<id>/manifest.json      tile + card sounds for one board
     images/states/<id>.json              tile photos for one board
   Files uploaded through the admin land beside their manifest, in the same
   scope directory. scores.json / pool.json are game state, not assets —
   they stay at root and are never part of the bucket. */

let BASE = globalThis.__ASSET_BASE__
  ? String(globalThis.__ASSET_BASE__).replace(/\/+$/, '') + '/' : '';

export function setBase(u) {
  BASE = String(u).replace(/\/+$/, '') + '/';
}

const u = p => BASE + p;

export const scopeDir = s => s === 'shared' ? 'shared' : 'states/' + s;

export const contentUrl = s => u(`content/${scopeDir(s)}.json`);
export const audioManifestUrl = s => u(`audio/${scopeDir(s)}/manifest.json`);
export const audioFileUrl = (s, f) => u(`audio/${scopeDir(s)}/${encodeURIComponent(f)}`);
export const imagesUrl = b => u(`images/states/${b}.json`);
export const imageFileUrl = (b, f) => u(`images/states/${b}/${encodeURIComponent(f)}`);

/* the dir= value the admin sends to /file and /api/delete for a kind+scope */
export const uploadDir = (kind, s) => `${kind}/${scopeDir(s)}`;
