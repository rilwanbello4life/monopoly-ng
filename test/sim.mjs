/* Headless simulation: runs full games (AI vs AI) and checks invariants.
   Run: node test/sim.mjs [gamesPerSize] */
import { Game, START_CASH } from '../engine.js';
import { BOARDS } from '../boards/index.js';
import { aiStep } from '../ai.js';

const GAMES = +(process.argv[2] || 120);
const b = BOARDS.lagos;
let failures = 0, wins = 0, sudden = 0, totalTurns = 0;

function run(nPlayers, chest) {
  const players = Array.from({ length: nPlayers }, (_, i) => ({ name: 'D' + i, token: 'x', ai: true }));
  const g = new Game({ board: b.board, chance: b.chance, chest, players });
  let steps = 0;
  while (g.winner == null && steps++ < 20000) {
    if (!aiStep(g)) throw new Error('AI stalled: ' + JSON.stringify({ phase: g.phase, cur: g.cur }));
  }
  if (g.winner == null) throw new Error('game never finished');
  // invariants
  for (const p of g.players) {
    if (!Number.isFinite(p.money)) throw new Error('money NaN: ' + p.name);
  }
  g.board.forEach(t => {
    if (t.o != null && g.players[t.o].dead && t.o !== g.winner) {
      // dead players' tiles must have transferred (creditor) or gone to bank
      if (g.players[t.o].dead && t.o !== g.winner) throw new Error('dead player still owns ' + t.n);
    }
    if (t.h > 0 && t.mortgaged) throw new Error('mortgaged tile with houses: ' + t.n);
    if (t.h > 0 && t.o == null) throw new Error('orphan houses on ' + t.n);
    if (t.t === 'p' && t.h > 0) {
      const grp = g.groupOf(t);
      if (Math.max(...grp.map(q => q.h || 0)) - Math.min(...grp.map(q => q.h || 0)) > 1)
        throw new Error('uneven build in group ' + t.n);
    }
  });
  /* building supply is conserved: bank + board = 32 houses, 12 hotels, always */
  const hOn = g.board.reduce((s, t) => s + (t.h >= 1 && t.h <= 4 ? t.h : 0), 0);
  const h5 = g.board.filter(t => t.h === 5).length;
  if (g.houses < 0 || g.hotels < 0) throw new Error('negative building supply');
  if (g.houses + hOn !== 32) throw new Error('house supply leak: ' + (g.houses + hOn));
  if (g.hotels + h5 !== 12) throw new Error('hotel supply leak: ' + (g.hotels + h5));
  return g;
}

/* alternate the two CDA editions so both decks get simulated */
for (const n of [2, 3, 4]) {
  for (let i = 0; i < GAMES; i++) {
    try {
      const g = run(n, i % 2 ? b.chestClassic : b.chest);
      wins++;
      totalTurns += g.turns;
      if (g.turns >= g.suddenDeath) sudden++;
    } catch (e) {
      failures++;
      if (failures <= 5) console.error(`FAIL ${n}p game ${i}:`, e.message);
    }
  }
}
console.log(`games ok: ${wins - failures}/${wins + 0} attempted per size ×3 sizes`);
console.log(`failures: ${failures}`);
console.log(`avg turns to finish: ${Math.round(totalTurns / Math.max(1, wins))}`);
console.log(`ended by sudden death: ${sudden} (${Math.round(sudden / Math.max(1, wins) * 100)}%)`);
process.exit(failures ? 1 : 0);
