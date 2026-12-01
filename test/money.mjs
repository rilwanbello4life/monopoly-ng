/* Every figure in the game is a ratio of the Start salary, and every figure
   on screen is an exact ₦50,000 step. This suite proves both, for every
   board, every tile and every card — and freezes the ratios against the
   printed table so a localization can never quietly re-price the board.
   Run: node test/money.mjs */
import { GO_UNITS, GO_NAIRA, STEP, SCALE, naira, ratioToGo, fmt, money } from '../money.js';
import { BOARDS } from '../boards/index.js';
import { Game, GO_SALARY, JAIL_PAY, START_CASH } from '../engine.js';

let fails = 0;
const ok = (cond, what) => {
  console.log(`  ${cond ? 'ok ' : 'FAIL'}  ${what}`);
  if (!cond) fails++;
};
const eq = (got, want, what) => ok(got === want, `${what}${got === want ? '' : ` — got ${got}, want ${want}`}`);

/* ---- the anchor ---- */
console.log('\nthe anchor');
eq(GO_UNITS, 200, 'the Start salary is the printed 200 units');
eq(GO_NAIRA, 10_000_000, 'and is worth ₦10m here');
eq(STEP, 50_000, 'so one unit is ₦50,000 — which is also the rounding step');
eq(SCALE, STEP, 'SCALE and STEP are the same number under two names');
eq(GO_SALARY * SCALE, GO_NAIRA, 'the engine pays exactly the anchor at Start');
ok(GO_NAIRA % (GO_UNITS * 50_000) === 0,
  'the anchor is a multiple of ₦10m, so moving it keeps the ₦50,000 step intact');

console.log('\nreading the naira');
eq(naira(1), 50_000, 'one unit is ₦50,000');
eq(naira(0.5), 50_000, 'a half unit rounds up to the step, never to ₦25,000');
eq(naira(2.4), 100_000, 'and a derived figure snaps to the nearest step');
eq(fmt(10_000_000), '₦10m', '₦10m reads short');
eq(fmt(750_000), '₦750k', 'under a million reads in thousands');
eq(fmt(12_500_000), '₦12.5m', 'and a half million above reads with one decimal');
eq(money(GO_UNITS), '₦10m', 'the Start salary reads as ₦10m');
eq(ratioToGo(JAIL_PAY), 0.25, 'the jail fine is a quarter of a pay packet');
eq(ratioToGo(START_CASH), 7.5, 'you start with seven and a half pay packets');

/* ---- the printed table, frozen ----
   name, price, house cost, [rent, 1h, 2h, 3h, 4h, hotel] in board order.
   Taken from the standard US title deeds; every city board must match it
   tile for tile, because the whole point is a one-to-one localization. */
const DEEDS = [
  ['Mediterranean Avenue',   60,  50, [2, 10, 30, 90, 160, 250]],
  ['Baltic Avenue',          60,  50, [4, 20, 60, 180, 320, 450]],
  ['Oriental Avenue',       100,  50, [6, 30, 90, 270, 400, 550]],
  ['Vermont Avenue',        100,  50, [6, 30, 90, 270, 400, 550]],
  ['Connecticut Avenue',    120,  50, [8, 40, 100, 300, 450, 600]],
  ['St. Charles Place',     140, 100, [10, 50, 150, 450, 625, 750]],
  ['States Avenue',         140, 100, [10, 50, 150, 450, 625, 750]],
  ['Virginia Avenue',       160, 100, [12, 60, 180, 500, 700, 900]],
  ['St. James Place',       180, 100, [14, 70, 200, 550, 750, 950]],
  ['Tennessee Avenue',      180, 100, [14, 70, 200, 550, 750, 950]],
  ['New York Avenue',       200, 100, [16, 80, 220, 600, 800, 1000]],
  ['Kentucky Avenue',       220, 150, [18, 90, 250, 700, 875, 1050]],
  ['Indiana Avenue',        220, 150, [18, 90, 250, 700, 875, 1050]],
  ['Illinois Avenue',       240, 150, [20, 100, 300, 750, 925, 1100]],
  ['Atlantic Avenue',       260, 150, [22, 110, 330, 800, 975, 1150]],
  ['Ventnor Avenue',        260, 150, [22, 110, 330, 800, 975, 1150]],
  ['Marvin Gardens',        280, 150, [24, 120, 360, 850, 1025, 1200]],
  ['Pacific Avenue',        300, 200, [26, 130, 390, 900, 1100, 1275]],
  ['North Carolina Avenue', 300, 200, [26, 130, 390, 900, 1100, 1275]],
  ['Pennsylvania Avenue',   320, 200, [28, 150, 450, 1000, 1200, 1400]],
  ['Park Place',            350, 200, [35, 175, 500, 1100, 1300, 1500]],
  ['Boardwalk',             400, 200, [50, 200, 600, 1400, 1700, 2000]],
];
const FIXED = { rail: 200, util: 150, incomeTax: 200, luxuryTax: 100 };

/* every amount that can ever reach the screen, from one board */
function amountsOf(b) {
  const out = [];
  const push = (v, where) => out.push({ v, where });
  b.board.forEach(t => {
    if (t.p != null) push(t.p, `${t.n} price`);
    if (t.hc != null) push(t.hc, `${t.n} house cost`);
    (t.r || []).forEach((r, k) => push(r, `${t.n} rent[${k}]`));
  });
  [b.chance, b.chest, b.chestClassic].forEach((deck, d) => (deck || []).forEach(c => {
    const a = c.a || {};
    ['n', 'house', 'hotel', 'each'].forEach(k => { if (typeof a[k] === 'number') push(Math.abs(a[k]), `deck${d} ${c.id}.${k}`); });
  }));
  [FIXED.rail, FIXED.util, GO_UNITS, JAIL_PAY, START_CASH].forEach((v, k) => push(v, `fixed[${k}]`));
  return out;
}

for (const [id, b] of Object.entries(BOARDS)) {
  console.log(`\n${id}: the printed table`);
  const deeds = b.board.filter(t => t.t === 'p');
  eq(deeds.length, DEEDS.length, 'the board has all 22 properties');
  let priced = 0, rented = 0, housed = 0;
  deeds.forEach((t, k) => {
    const [orig, price, hc, rents] = DEEDS[k] || [];
    if (!orig) return;
    if (t.p === price) priced++; else ok(false, `${t.n} (${orig}) price is ${t.p}, printed ${price}`);
    if (t.hc === hc) housed++; else ok(false, `${t.n} (${orig}) house cost is ${t.hc}, printed ${hc}`);
    if (JSON.stringify(t.r) === JSON.stringify(rents)) rented++;
    else ok(false, `${t.n} (${orig}) rents are ${JSON.stringify(t.r)}, printed ${JSON.stringify(rents)}`);
    if (t.ref && t.ref.name !== orig) ok(false, `${t.n} says it maps to ${t.ref.name}, but sits in ${orig}'s slot`);
  });
  eq(priced, DEEDS.length, 'every price matches the printed deed');
  eq(housed, DEEDS.length, 'every house cost matches');
  eq(rented, DEEDS.length, 'every rent step matches, unimproved through hotel');

  const taxes = b.board.filter(t => t.t === 'tax').map(t => t.p);
  ok(taxes.includes(FIXED.incomeTax) && taxes.includes(FIXED.luxuryTax), 'the two taxes are the printed 200 and 100');

  console.log(`${id}: every amount lands on the ₦50,000 step`);
  const amts = amountsOf(b);
  const offStep = amts.filter(a => !Number.isInteger(a.v) || naira(a.v) !== a.v * STEP);
  eq(offStep.length, 0, `all ${amts.length} amounts are exact ₦50,000 multiples${offStep.length ? ' — ' + offStep.slice(0, 4).map(a => a.where).join(', ') : ''}`);

  console.log(`${id}: everything is a ratio of the Start salary`);
  const odd = amts.filter(a => !Number.isFinite(ratioToGo(a.v)));
  eq(odd.length, 0, 'every amount expresses as a ratio of ₦10m');
  eq(ratioToGo(400), 2, 'the crown area costs two pay packets');
  eq(ratioToGo(60), 0.3, 'the cheapest costs three tenths of one');
  eq(ratioToGo(FIXED.incomeTax), 1, 'income tax takes exactly one');

  console.log(`${id}: derived figures stay on the step`);
  const players = [{ name: 'A', token: 'x' }, { name: 'B', token: 'x' }];
  const g = new Game({ board: b.board, chance: b.chance, chest: b.chest, players });
  const bad = [];
  g.board.forEach((t, i) => {
    if (!(t.t === 'p' || t.t === 'rail' || t.t === 'util')) return;
    const checks = {
      mortgage: g.mortgageValue(t),
      interest: g.interestOn(t),
      redeem: g.mortgageValue(t) + g.interestOn(t),
      halfHouse: t.t === 'p' ? g.houseCost(t) / 2 : 0,
      openingBid: Math.max(1, Math.round(g.priceOf(t) / 2)),
      bidStep: Math.max(1, Math.round(g.priceOf(t) / 10)),
    };
    Object.entries(checks).forEach(([k, v]) => { if (!Number.isInteger(v)) bad.push(`${t.n} ${k} = ${v}`); });
  });
  eq(bad.length, 0, `mortgage, interest, redemption, half-house and bid steps are all whole units${bad.length ? ' — ' + bad.slice(0, 4).join(', ') : ''}`);
}

console.log(fails ? `\n${fails} failed` : '\nall money checks passed');
process.exit(fails ? 1 : 0);
