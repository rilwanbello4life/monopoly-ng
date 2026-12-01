/* The audio manifests are the recording checklist: one entry per moment the
   game can narrate. This suite reads the labels the code actually emits and
   checks the manifests declare exactly those — no missing moment (which
   would be silent for ever, because nobody knew to record it) and no stale
   label (which would be a file nobody will hear).

   Run `node test/manifests.mjs --write` to rewrite the manifests from the
   code, keeping every file list already recorded. Run it with no arguments
   to check them, which is what the suite does. */
import fs from 'node:fs';
import url from 'node:url';
import path from 'node:path';
import { assignLabels } from '../engine.js';
import { BOARDS } from '../boards/index.js';
import { TOKENS, slugOf } from '../tokens.js';

const WRITE = process.argv.includes('--write');
const root = path.dirname(url.fileURLToPath(new URL('../x', import.meta.url)));
const at = p => path.join(root, p);

let fails = 0;
const ok = (cond, what) => {
  console.log(`  ${cond ? 'ok ' : 'FAIL'}  ${what}`);
  if (!cond) fails++;
};

/* ---- what the code emits ----
   Every cue in the engine is `this.sfx('literal')` or a ternary between two
   literals; the only computed ones are the tile labels and card ids, which
   are generated below from the board data itself. */
function engineEvents() {
  const src = fs.readFileSync(at('engine.js'), 'utf8');
  const plain = [...src.matchAll(/\bsfx\('([a-z0-9-]+)'\)/g)].map(m => m[1]);
  const either = [...src.matchAll(/\bsfx\([^)]*\?\s*'([a-z0-9-]+)'\s*:\s*'([a-z0-9-]+)'\)/g)].flatMap(m => [m[1], m[2]]);
  return [...new Set([...plain, ...either])].sort();
}
/* 'default' is the slug a token falls back to when its piece has none */
const tokenCues = () => [...TOKENS.map(t => slugOf(t[0])), 'default']
  .flatMap(s => [`token-${s}-move`, `token-${s}-stop`]);

function sharedLabels() {
  const out = {};
  [...engineEvents(), ...tokenCues()].forEach(l => { out[l] = []; });
  return out;
}
function stateLabels(boardId) {
  const b = BOARDS[boardId];
  const board = b.board.map(t => ({ ...t }));
  assignLabels(board);
  const out = {};
  board.forEach(t => {
    if (t.t === 'p' || t.t === 'rail' || t.t === 'util') { out[`${t.label}-arrive`] = []; out[`${t.label}-rent`] = []; }
  });
  ['chance', 'chest', 'chestClassic'].forEach(d => (b[d] || []).forEach(c => { out[c.id] = []; }));
  return out;
}

function readManifest(p) {
  try { return JSON.parse(fs.readFileSync(at(p), 'utf8')); } catch (e) { return {}; }
}
function checkOrWrite(p, wanted, title) {
  const have = readManifest(p);
  if (WRITE) {
    for (const k of Object.keys(wanted)) if (Array.isArray(have[k])) wanted[k] = have[k];
    const orphans = Object.keys(have).filter(k => !(k in wanted) && Array.isArray(have[k]) && have[k].length);
    fs.mkdirSync(path.dirname(at(p)), { recursive: true });
    fs.writeFileSync(at(p), JSON.stringify(wanted, null, 2) + '\n');
    console.log(`  wrote ${p} — ${Object.keys(wanted).length} labels` +
      (orphans.length ? `\n  ! dropped labels that still had files: ${orphans.join(', ')}` : ''));
    return;
  }
  console.log(`\n${title} (${p})`);
  const missing = Object.keys(wanted).filter(k => !Array.isArray(have[k]));
  const stale = Object.keys(have).filter(k => !(k in wanted));
  ok(missing.length === 0, `every moment the game can narrate is listed${missing.length ? ` — missing ${missing.slice(0, 6).join(', ')}` : ''}`);
  ok(stale.length === 0, `nothing is listed that the game never plays${stale.length ? ` — stale ${stale.slice(0, 6).join(', ')}` : ''}`);
  const bad = Object.entries(have).filter(([, v]) => !Array.isArray(v) || v.some(f => typeof f !== 'string'));
  ok(bad.length === 0, 'every entry is a list of file names');
  const recorded = Object.values(have).filter(v => Array.isArray(v) && v.length).length;
  console.log(`  — ${recorded}/${Object.keys(wanted).length} labels have audio recorded`);
}

checkOrWrite('audio/shared/manifest.json', sharedLabels(), 'shared tier: events and tokens');
for (const id of Object.keys(BOARDS)) {
  checkOrWrite(`audio/states/${id}/manifest.json`, stateLabels(id), `${id} tier: tiles and cards`);
}

if (!WRITE) {
  /* the engine must not emit a cue the manifest generator cannot see */
  const src = fs.readFileSync(at('engine.js'), 'utf8');
  const computed = [...src.matchAll(/\bsfx\(([^)]*)\)/g)].map(m => m[1].trim())
    .filter(a => !/^'[a-z0-9-]+'$/.test(a) && !/\?/.test(a));
  const expected = ["b.label + '-arrive'", "b.label + '-rent'", 'c.id', 'label'];
  const surprise = computed.filter(a => !expected.includes(a));
  console.log('\ncue shapes');
  ok(surprise.length === 0, `every cue is a literal or a known label expression${surprise.length ? ` — found ${surprise.join(', ')}` : ''}`);
  console.log(fails ? `\n${fails} failed` : '\nall manifest checks passed');
  process.exit(fails ? 1 : 0);
}
