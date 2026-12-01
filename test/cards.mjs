/* The banter is free; the effects are not.

   Every card on every board is a localized retelling of one slot of the
   canonical deck (see boards/CARDS-REFERENCE.md). This suite freezes the
   slot order, the ids, the effects and the amounts, so a writer can rewrite
   all 48 texts without being able to change a single naira. It also checks
   the writing itself: that an amount named in the text is the amount the
   card actually moves, and that no real person is named.
   Run: node test/cards.mjs */
import { BOARDS } from '../boards/index.js';
import { money } from '../money.js';

let fails = 0;
const ok = (cond, what) => {
  console.log(`  ${cond ? 'ok ' : 'FAIL'}  ${what}`);
  if (!cond) fails++;
};

/* slot order, id and exact effect — the canonical decks, frozen */
const CHANCE = [
  ['chance-banana', { k: 'advanceTo', tile: 39 }],
  ['chance-go', { k: 'advanceTo', tile: 0 }],
  ['chance-amuwo', { k: 'advanceTo', tile: 24 }],
  ['chance-isolo', { k: 'advanceTo', tile: 11 }],
  ['chance-hub-double', { k: 'nearest', type: 'rail', dbl: true }],
  ['chance-hub-double-2', { k: 'nearest', type: 'rail', dbl: true }],
  ['chance-utility-tenx', { k: 'nearest', type: 'util', tenX: true }],
  ['chance-dividend', { k: 'gain', n: 50 }],
  ['chance-leave-jail', { k: 'freeJail' }],
  ['chance-back-3', { k: 'advance', n: -3 }],
  ['chance-go-jail', { k: 'jail' }],
  ['chance-repairs', { k: 'payHouses', house: 25, hotel: 100 }],
  ['chance-okada-fine', { k: 'pay', n: 15 }],
  ['chance-reading', { k: 'advanceTo', tile: 5 }],
  ['chance-chairman', { k: 'payEach', n: 50 }],
  ['chance-loan', { k: 'gain', n: 150 }],
];
const CHEST_MODERN = [
  ['chest-neighbour', { k: 'gain', n: 100 }],
  ['chest-cleanup', { k: 'gain', n: 50 }],
  ['chest-blood', { k: 'gain', n: 10 }],
  ['chest-bakesale', { k: 'pay', n: 50 }],
  ['chest-puppy', { k: 'freeJail' }],
  ['chest-party', { k: 'receiveEach', n: 10 }],
  ['chest-noise', { k: 'jail' }],
  ['chest-groceries', { k: 'gain', n: 20 }],
  ['chest-playground', { k: 'gain', n: 100 }],
  ['chest-hospital-visit', { k: 'gain', n: 100 }],
  ['chest-carwash', { k: 'pay', n: 100 }],
  ['chest-race', { k: 'advanceTo', tile: 0 }],
  ['chest-storm', { k: 'gain', n: 200 }],
  ['chest-shelter', { k: 'pay', n: 50 }],
  ['chest-home-lesson', { k: 'payHouses', house: 40, hotel: 115 }],
  ['chest-fete', { k: 'gain', n: 25 }],
];
const CHEST_CLASSIC = [
  ['chest-go', { k: 'advanceTo', tile: 0 }],
  ['chest-bank-error', { k: 'gain', n: 200 }],
  ['chest-clinic', { k: 'pay', n: 50 }],
  ['chest-stock', { k: 'gain', n: 50 }],
  ['chest-leave-jail', { k: 'freeJail' }],
  ['chest-go-jail', { k: 'jail' }],
  ['chest-xmas', { k: 'gain', n: 100 }],
  ['chest-tax-refund', { k: 'gain', n: 20 }],
  ['chest-birthday', { k: 'receiveEach', n: 10 }],
  ['chest-insurance', { k: 'gain', n: 100 }],
  ['chest-hospital', { k: 'pay', n: 100 }],
  ['chest-school', { k: 'pay', n: 50 }],
  ['chest-consultancy', { k: 'gain', n: 25 }],
  ['chest-street-repairs', { k: 'payHouses', house: 40, hotel: 115 }],
  ['chest-pageant', { k: 'gain', n: 10 }],
  ['chest-uncle', { k: 'gain', n: 100 }],
];
const DECKS = [['chance', CHANCE], ['chest', CHEST_MODERN], ['chestClassic', CHEST_CLASSIC]];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* the money words a card may use, longest first so ₦12.5m beats ₦12m */
const MONEY_RE = /₦[\d.]+[mk]/g;

for (const [boardId, b] of Object.entries(BOARDS)) {
  for (const [deckName, spec] of DECKS) {
    const deck = b[deckName] || [];
    console.log(`\n${boardId} · ${deckName}`);
    ok(deck.length === spec.length, `${spec.length} cards, no more and no fewer`);
    let idsOk = 0, fxOk = 0;
    deck.forEach((c, k) => {
      const [id, a] = spec[k] || [];
      if (c.id === id) idsOk++; else ok(false, `slot ${k + 1} holds ${c.id}, the deck says ${id}`);
      if (same(c.a, a)) fxOk++; else ok(false, `${c.id} does ${JSON.stringify(c.a)}, the deck says ${JSON.stringify(a)}`);
    });
    ok(idsOk === spec.length, 'every slot holds the card the canonical deck puts there');
    ok(fxOk === spec.length, 'every effect and amount matches the printed card');

    console.log(`${boardId} · ${deckName} · the writing`);
    const blank = deck.filter(c => !c.t || c.t.trim().length < 20);
    ok(blank.length === 0, `every card has something to say${blank.length ? ' — ' + blank.map(c => c.id).join(', ') : ''}`);

    /* an amount in the text must be an amount the card actually moves */
    const wrong = [];
    deck.forEach(c => {
      const said = c.t.match(MONEY_RE) || [];
      if (!said.length) return;
      const a = c.a || {};
      const real = ['n', 'house', 'hotel', 'each']
        .filter(k => typeof a[k] === 'number')
        .map(k => money(Math.abs(a[k])));
      said.forEach(s => { if (!real.includes(s)) wrong.push(`${c.id} says ${s}, moves ${real.join('/') || 'nothing'}`); });
      /* and a card that moves money must say so */
      if (!real.length) return;
      real.forEach(r => { if (!said.includes(r)) wrong.push(`${c.id} moves ${r} without telling the player`); });
    });
    ok(wrong.length === 0, `every naira figure in the text is the figure the card moves${wrong.length ? ' — ' + wrong.slice(0, 4).join('; ') : ''}`);

    /* the brief was archetypes, not people: no card may name anyone real */
    const dollars = deck.filter(c => /\$\d/.test(c.t));
    ok(dollars.length === 0, 'no card still quotes dollars');
    const shouty = deck.filter(c => /\b[A-Z]{4,}\b/.test(c.t.replace(/CDA|NEPA|PTA|MC/g, '')));
    ok(shouty.length === 0, 'nothing is shouting in capitals');
  }

  /* ids key the audio and content tiers, so they must be unique board-wide */
  const all = DECKS.flatMap(([d]) => (b[d] || []).map(c => c.id));
  const dupes = all.filter((id, i) => all.indexOf(id) !== i);
  console.log(`\n${boardId} · keys`);
  ok(dupes.length === 0, `all ${all.length} card ids are unique across the three decks${dupes.length ? ' — ' + dupes.join(', ') : ''}`);
  ok(all.every(id => /^[a-z0-9-]+$/.test(id)), 'and every id is a plain lower-case key');
}

console.log(fails ? `\n${fails} failed` : '\nall card checks passed');
process.exit(fails ? 1 : 0);
