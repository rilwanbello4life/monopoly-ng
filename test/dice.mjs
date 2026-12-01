/* Dice fairness: each die is an independent, unbiased draw.
   Statistical bounds are ~7σ wide — a real game never fails them by chance,
   a biased or coupled die always does. Run: node test/dice.mjs */
import { rollDie, Game } from '../engine.js';
import { BOARDS } from '../boards/index.js';

let failures = 0;
function check(name, cond) {
  if (cond) console.log('  ok  ' + name);
  else { failures++; console.error('FAIL  ' + name); }
}

/* globalThis.crypto is a getter in Node — stub it via defineProperty and restore */
function withCrypto(stub, fn) {
  const d = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', { value: stub, configurable: true });
  try { fn(); } finally {
    if (d) Object.defineProperty(globalThis, 'crypto', d);
    else delete globalThis.crypto;
  }
}

/* ---------- deterministic: two separate draws, rejection sampling ---------- */
{
  let feed = [];
  withCrypto({ getRandomValues: b => { b[0] = feed.shift(); return b; } }, () => {
    feed = [10, 200];
    const [a, b] = [rollDie(), rollDie()];
    check('each die is its own draw (10→5, 200→3)', a === 1 + 10 % 6 && b === 1 + 200 % 6);
    feed = [255, 254, 7]; // 252–255 rejected, redrawn
    check('bytes 252–255 are rejected and redrawn (→2)', rollDie() === 1 + 7 % 6);
    feed = [0, 5, 251];
    check('boundary bytes map fairly (0→1, 5→6, 251→6)', rollDie() === 1 && rollDie() === 6 && rollDie() === 6);
  });
}

/* ---------- Game.roll uses the independent dice ---------- */
{
  const b = BOARDS.lagos;
  const g = new Game({ board: b.board, chance: b.chance, chest: b.chest, players: [{ name: 'A', token: 'x' }, { name: 'B', token: 'y' }] });
  let feed = [];
  withCrypto({ getRandomValues: bb => { bb[0] = feed.shift(); return bb; } }, () => {
    feed = [3, 4]; // 3→4, 4→5
    let seen = null;
    g.on('dice', e => { seen = e; });
    g.roll();
    check('Game.roll draws d1 and d2 separately (4+5)', seen && seen.d1 === 4 && seen.d2 === 5);
  });
}

/* ---------- statistical: uniform faces, independent pair, unbiased sum ---------- */
{
  const N = 300000;
  const f1 = Array(7).fill(0), f2 = Array(7).fill(0);
  let doubles = 0, sum = 0, sxy = 0, sx = 0, sy = 0;
  for (let i = 0; i < N; i++) {
    const a = rollDie(), c = rollDie();
    f1[a]++; f2[c]++;
    if (a === c) doubles++;
    sum += a + c; sx += a; sy += c; sxy += a * c;
  }
  const exp = N / 6, band = exp * 0.03; // ~7σ
  check('die 1 uniform across all six faces', [1, 2, 3, 4, 5, 6].every(f => Math.abs(f1[f] - exp) < band));
  check('die 2 uniform across all six faces', [1, 2, 3, 4, 5, 6].every(f => Math.abs(f2[f] - exp) < band));
  check('doubles rate ≈ 1/6 (independent dice)', Math.abs(doubles / N - 1 / 6) < 0.005);
  const mean = sum / (2 * N);
  check('mean face ≈ 3.5', Math.abs(mean - 3.5) < 0.01);
  /* independence: correlation of the two dice ≈ 0. With uniformity already
     proven above, the fair-die variance 35/12 is the right normaliser. */
  const mx = sx / N, my = sy / N;
  const r = (sxy / N - mx * my) / (35 / 12);
  check('no correlation between the two dice', Math.abs(r) < 0.01);
}

console.log(failures ? `\n${failures} FAILED` : '\nall dice tests passed');
process.exit(failures ? 1 : 0);
