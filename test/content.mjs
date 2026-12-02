/* Tier-merge tests: keying, precedence, pool fallback, path shapes.
   No network, no DOM — tiers are injected with setContentData.
   Run: node test/content.mjs */
import { BOARDS } from '../boards/index.js';
import { setContentData, patchFor, applyContent, applyMeta, metaFor, tokenName, resolvePool, drawLine, assertUniqueCardIds } from '../content.js';
import { contentUrl, audioManifestUrl, audioFileUrl, imagesUrl, imageFileUrl, uploadDir } from '../paths.js';

let failures = 0;
function check(name, cond) {
  if (cond) console.log('  ok  ' + name);
  else { failures++; console.error('FAIL  ' + name); }
}

/* ---------- keying ---------- */
for (const [id, b] of Object.entries(BOARDS)) {
  check(`card ids unique in ${id}`, assertUniqueCardIds(b).length === 0);
}

/* ---------- deck shape: 16/16/16 per boards/CARDS-REFERENCE.md ---------- */
for (const [id, b] of Object.entries(BOARDS)) {
  check(`${id}: 16 Chance cards`, b.chance.length === 16);
  check(`${id}: 16 CDA cards (2021+ default)`, b.chest.length === 16);
  check(`${id}: 16 CDA classic cards (2008–2021)`, (b.chestClassic || []).length === 16);
  check(`${id}: cards carry no original text (lives in boards/CARDS-REFERENCE.md)`,
    [...b.chance, ...b.chest, ...(b.chestClassic || [])].every(c => !c.ref));
  check(`${id}: every card has an id and an action`,
    [...b.chance, ...b.chest, ...(b.chestClassic || [])].every(c => c.id && c.a && c.a.k));
}

/* ---------- paths ---------- */
check('shared content path', contentUrl('shared') === 'content/shared.json');
check('state content path', contentUrl('lagos') === 'content/states/lagos.json');
check('shared manifest path', audioManifestUrl('shared') === 'audio/shared/manifest.json');
check('state manifest path', audioManifestUrl('lagos') === 'audio/states/lagos/manifest.json');
check('audio file url', audioFileUrl('lagos', 'a b.mp3') === 'audio/states/lagos/a%20b.mp3');
check('images manifest path', imagesUrl('lagos') === 'images/states/lagos.json');
check('image file url', imageFileUrl('lagos', 'x.png') === 'images/states/lagos/x.png');
check('upload dir shared audio', uploadDir('audio', 'shared') === 'audio/shared');
check('upload dir state images', uploadDir('images', 'lagos') === 'images/states/lagos');

/* ---------- tier precedence ---------- */
setContentData('shared', {
  tiles: { 'property-pink-1': { n: 'Shared Name' } },
  cards: { 'chance-go': { t: 'Shared card' }, 'chest-tax-refund': { t: 'Shared classic card' } },
  pools: { 'event.buy': ['shared line 1', 'shared line 2'], 'card.chance.flavor': ['shared flavor'] },
  tokens: { okokari: { n: 'Okada' } },
});
setContentData('lagos', {
  tiles: { 'property-pink-1': { n: 'Lagos Name' } },
  pools: { 'event.buy': ['lagos line'] },
  meta: { name: 'Lagos State' },
});

const p = patchFor('lagos', 'tiles', 'property-pink-1');
check('state overrides shared', p && p.value.n === 'Lagos Name' && p.from.n === 'state');
const pc = patchFor('lagos', 'cards', 'chance-go');
check('shared applies when state silent', pc && pc.value.t === 'Shared card' && pc.from.t === 'shared');
check('unknown key has no patch', patchFor('lagos', 'tiles', 'property-blue-9') === null);
check('shared scope reads only shared', patchFor('shared', 'tiles', 'property-pink-1').value.n === 'Shared Name');

/* ---------- board identity + token names ---------- */
const meta = metaFor('lagos');
check('board name override with provenance', meta.value.name === 'Lagos State' && meta.from.name === 'state');
const am = applyMeta(BOARDS.lagos, 'lagos');
check('applyMeta layers the override over board defaults', am.name === 'Lagos State');
check('applyMeta keeps board-file fields the tier never set', am.sub === BOARDS.lagos.sub);
check('applyMeta falls back to the board file entirely', applyMeta(BOARDS.lagos, 'abuja-not-loaded').name === BOARDS.lagos.name);
check('token name override resolves', tokenName('okokari') === 'Okada');
check('unknown token slug has no override', tokenName('nope') === null);

const merged = applyContent(BOARDS.lagos, 'lagos');
const pink1 = merged.board.find(t => t.label === 'property-pink-1');
check('applyContent layers merged patch', pink1.n === 'Lagos Name');
check('applyContent keeps untouched tiles as defaults', merged.board.find(t => t.label === 'property-pink-2').n === BOARDS.lagos.board.filter(t => t.t === 'p' && t.g === 'pink')[1].n);
check('applyContent applies shared card patch', merged.chance.find(c => c.id === 'chance-go').t === 'Shared card');
check('applyContent returns and patches chestClassic',
  merged.chestClassic.length === 16 && merged.chestClassic.find(c => c.id === 'chest-tax-refund').t === 'Shared classic card');
/* the original board tiles carry no labels until assignLabels runs on them —
   find the first pink tile by board order instead */
check('board source stays untouched', BOARDS.lagos.board.filter(t => t.t === 'p' && t.g === 'pink')[0].n === 'Isolo');

/* ---------- pools ---------- */
check('state pool wins', resolvePool('lagos', 'event.buy').tier === 'state');
check('shared pool is the fallback', resolvePool('abuja-not-loaded', 'event.buy').tier === 'shared');
check('missing everywhere → default', resolvePool('lagos', 'event.win').tier === 'default');
check('drawLine returns a state line', ['lagos line'].includes(drawLine('lagos', 'event.buy').text));
check('drawLine falls back to shared', drawLine('nowhere', 'card.chance.flavor').text === 'shared flavor');
check('drawLine on empty pool is null', drawLine('lagos', 'event.win') === null);

/* ---------- the shipped tier files ----------
   The banter is only banter if it is actually there. These read the real
   JSON off disk and check that every moment the game can narrate has lines
   behind it, and that nothing in them points at a key the game never asks
   for (a typo in a pool key is silent at runtime — it just never fires). */
{
  const fs = await import('node:fs');
  const url = await import('node:url');
  const here = p => url.fileURLToPath(new URL('../' + p, import.meta.url));
  const read = p => JSON.parse(fs.readFileSync(here(p), 'utf8'));
  const sharedFile = read('content/shared.json');
  const lagosFile = read('content/states/lagos.json');

  const poolOk = (o, k) => Array.isArray(o.pools[k]) && o.pools[k].length >= 2 && o.pools[k].every(s => typeof s === 'string' && s.trim());

  /* shared tier: the moments every city shares */
  const SHARED_KEYS = [
    'event.pass-go', 'event.go-jail', 'event.jail-out', 'event.jail-stuck', 'event.tax',
    'event.buy', 'event.build', 'event.hotel', 'event.bust', 'event.win', 'event.doubles',
    'event.trade-accept', 'event.trade-decline', 'event.auction', 'event.bank-auction',
    'event.sold', 'event.nobid', 'event.sell', 'event.forced-sell', 'event.mortgage',
    'event.forced-mortgage', 'event.redeem', 'event.interest', 'event.jail-card',
    'event.jail-visit', 'event.park', 'event.land-go',
    'card.chance.flavor', 'card.cargo.flavor',
  ];
  const missingShared = SHARED_KEYS.filter(k => !poolOk(sharedFile, k));
  check(`shared tier has lines for all ${SHARED_KEYS.length} generic moments` +
    (missingShared.length ? ` — missing ${missingShared.join(', ')}` : ''), missingShared.length === 0);

  /* state tier: arriving at and paying rent on every ownable area */
  const labelled = BOARDS.lagos.board.map(t => ({ ...t }));
  (await import('../engine.js')).assignLabels(labelled);
  const wanted = [];
  labelled.forEach(t => {
    if (t.t === 'p' || t.t === 'rail' || t.t === 'util') wanted.push(`event.${t.label}-arrive`, `event.${t.label}-rent`);
  });
  const missingState = wanted.filter(k => !poolOk(lagosFile, k));
  check(`lagos tier has lines for all ${wanted.length} arrive/rent moments` +
    (missingState.length ? ` — missing ${missingState.slice(0, 5).join(', ')}` : ''), missingState.length === 0);

  const strays = Object.keys(lagosFile.pools).filter(k => !wanted.includes(k) && !SHARED_KEYS.includes(k));
  check(`no lagos pool key the game never asks for` + (strays.length ? ` — ${strays.slice(0, 5).join(', ')}` : ''), strays.length === 0);

  /* text and audio share one namespace: an event pool only ever fires if the
     engine emits that label, and the audio manifest is the list of labels it
     emits (test/manifests.mjs keeps that list honest). */
  const audioLabels = new Set(Object.keys(read('audio/shared/manifest.json')));
  const unreachable = Object.keys(sharedFile.pools)
    .filter(k => k.startsWith('event.') && !audioLabels.has(k.slice(6)));
  check('every shared event pool matches a label the engine emits' +
    (unreachable.length ? ` — ${unreachable.join(', ')}` : ''), unreachable.length === 0);

  /* the pools are read with the real loader too, not just as JSON */
  setContentData('shared', sharedFile);
  setContentData('lagos-real', lagosFile);
  check('a shipped line comes back through drawLine', typeof drawLine('lagos-real', 'event.hub-2-rent').text === 'string');
  check('and falls back to the shared tier when the state is silent', drawLine('lagos-real', 'event.win').tier === 'shared');
}

/* ---------- malformed tiers never throw ---------- */
setContentData('bad', {
  pools: { 'event.buy': 'not an array' }, tiles: { 'x': 'no' },
  meta: { name: 42, sub: '  ' }, tokens: { x: 'no' },
});
check('malformed pool ignored', resolvePool('bad', 'event.buy').tier === 'shared'); // falls through to shared
check('malformed tile patch dropped', patchFor('bad', 'tiles', 'x') === null);
check('non-string / blank meta dropped', metaFor('bad').value.name === undefined && metaFor('bad').value.sub === undefined);
check('malformed token patch dropped', patchFor('bad', 'tokens', 'x') === null);

console.log(failures ? `\n${failures} FAILED` : '\nall content tests passed');
process.exit(failures ? 1 : 0);
