/* Rules the board game has and a quick implementation usually misses.
   Each case drives the engine directly — no UI, no AI — and asserts the
   outcome the printed rules call for. Run: node test/rules.mjs */
import { Game, JAIL_PAY, JAIL_TILE } from '../engine.js';
import { BOARDS } from '../boards/index.js';

let fails = 0;
const ok = (cond, what) => {
  console.log(`  ${cond ? 'ok ' : 'FAIL'}  ${what}`);
  if (!cond) fails++;
};

const b = BOARDS.lagos;
function game(n = 3, chance = b.chance) {
  const players = Array.from({ length: n }, (_, i) => ({ name: 'D' + i, token: 'x' }));
  return new Game({ board: b.board, chance, chest: b.chest, players });
}
/* every property index of a given colour group, for building test positions */
const groupTiles = (g, grp) => g.board.map((t, i) => ({ t, i })).filter(x => x.t.g === grp).map(x => x.i);

console.log('\ngo to jail by card');
{
  const g = game(2, [{ id: 'test-jail', t: 'Straight to the station.', a: { k: 'jail' } }]);
  g.phase = 'act';
  g.extraRoll = true;          // the player had just rolled doubles
  g.drawCard(g.chance);
  g.resolveCard();
  ok(g.players[0].inJail, 'the card puts the driver in jail');
  ok(g.extraRoll === false, 'the second roll doubles had earned is cancelled');
  ok(g.cur === 1, 'the turn ends there — the next driver is up');
  ok(g.phase === 'roll', 'and play is back at the roll');
}

console.log('\nbankruptcy to the bank');
{
  const g = game(3);
  const [x, y] = groupTiles(g, 'pink');
  g.board[x].o = 0; g.board[y].o = 0;
  g.board[x].mortgaged = true; g.board[y].mortgaged = true; // nothing left to raise
  g.players[0].money = 10;
  const turnsBefore = g.turns;
  g.charge(g.players[0], 500, null, 'a debt the driver cannot meet');
  ok(g.players[0].dead, 'the driver is out');
  ok(g.board[x].o == null && g.board[y].o == null, 'the areas leave the dead estate');
  ok(g.bankQueue.length === 2, 'both areas are queued for the hammer');

  g.endTurn();
  ok(g.phase === 'auction', 'the turn does not close until they are sold');
  ok(g.turns === turnsBefore, 'and the turn counter waits with it');

  let guard = 0;
  while (g.phase === 'auction' && guard++ < 50) g.auctionPass(); // nobody wants them
  ok(guard < 50, 'the queue drains');
  ok(g.bankQueue.length === 0, 'nothing is left queued');
  ok(g.phase === 'roll' && !g.players[g.cur].dead, 'play resumes with a living driver');
}
{
  /* with one driver left the game is over, and the queue goes with it */
  const g = game(2);
  g.board[1].o = 0; g.board[1].mortgaged = true;
  g.players[0].money = 0;
  g.charge(g.players[0], 500, null, 'the last debt');
  ok(g.winner === 1, 'the survivor wins outright');
  ok(g.bankQueue.length === 0, 'no auction is held after the game ends');
}

console.log('\nmortgages carry their 10%');
{
  const g = game(2);
  const i = g.board.findIndex(t => t.t === 'p');
  const tile = g.board[i];
  const fee = g.interestOn(tile);
  ok(fee === Math.round(g.mortgageValue(tile) * 0.1), 'interest is a tenth of what the bank lent');
  ok(Number.isInteger(fee), 'and a whole unit, so it is an exact ₦50,000 step');

  tile.o = 0; tile.mortgaged = true;
  const j = g.board.findIndex((t, k) => t.t === 'p' && k !== i && t.g !== tile.g);
  g.board[j].o = 1;
  const before = g.players[1].money;
  g.payMortgageInterest(i, 1);
  ok(before - g.players[1].money === fee, 'whoever takes a mortgaged area pays it at once');

  tile.o = 0; g.cur = 0; g.phase = 'act';
  const cash = g.players[0].money;
  g.unmortgage(i);
  ok(!tile.mortgaged, 'lifting the mortgage clears it');
  ok(cash - g.players[0].money === g.mortgageValue(tile) + fee, 'and costs the loan plus its 10%');
}
{
  /* a bankruptcy to a creditor hands over mortgaged paper, debt included */
  const g = game(3);
  const i = g.board.findIndex(t => t.t === 'p');
  g.board[i].o = 0; g.board[i].mortgaged = true;
  g.players[0].money = 0;
  const before = g.players[1].money;
  g.charge(g.players[0], 400, 1, 'rent the driver cannot meet');
  ok(g.board[i].o === 1, 'the creditor takes the area');
  ok(before - g.players[1].money === g.interestOn(g.board[i]), 'and settles the bank’s 10% on it');
}

console.log('\ntrades');
{
  /* j should take a swap that completes its own group */
  const g = game(2);
  const pink = groupTiles(g, 'pink');
  const [p1, p2, p3] = pink;
  g.board[p1].o = 1; g.board[p2].o = 1; g.board[p3].o = 0; // D1 needs p3 to finish pink
  const orange = groupTiles(g, 'orange');
  g.board[orange[0]].o = 1;
  const res = g.proposeTrade(0, 1, p3, orange[0]);
  ok(res.ok, 'a swap that completes the other driver’s group is taken');
  ok(g.board[p3].o === 1 && g.board[orange[0]].o === 0, 'and both areas change hands');
}
{
  /* and refuse one that strips it of a group it is about to finish */
  const g = game(2);
  const pink = groupTiles(g, 'pink'), orange = groupTiles(g, 'orange');
  g.board[pink[0]].o = 1; g.board[pink[1]].o = 1; // D1 is one away from pink
  g.board[orange[0]].o = 0;
  const res = g.proposeTrade(0, 1, orange[0], pink[0]);
  ok(!res.ok, 'a swap that breaks up the other driver’s near-group is refused');
  ok(g.board[pink[0]].o === 1, 'and nothing moves');
}
{
  /* cash closes the gap the areas leave */
  const g = game(2);
  const pink = groupTiles(g, 'pink'), brown = groupTiles(g, 'brown');
  g.board[pink[0]].o = 1;  // worth more
  g.board[brown[0]].o = 0; // worth less
  const gap = Math.ceil(g.tradeValue(1, pink[0]) - g.tradeValue(1, brown[0]));
  ok(gap > 0, 'the plain swap is short');
  ok(!g.proposeTrade(0, 1, brown[0], pink[0]).ok, 'so it is refused on its own');

  const g2 = game(2);
  g2.board[pink[0]].o = 1; g2.board[brown[0]].o = 0;
  const mine = g2.players[0].money, theirs = g2.players[1].money;
  const res = g2.proposeTrade(0, 1, brown[0], pink[0], { cash: gap });
  ok(res.ok, 'with the gap in cash, it is taken');
  ok(mine - g2.players[0].money === gap, 'the cash leaves the offering driver');
  ok(g2.players[1].money - theirs === gap, 'and reaches the other one');
}
{
  /* Get Out of Jail Free cards are property too */
  const g = game(2);
  const pink = groupTiles(g, 'pink'), brown = groupTiles(g, 'brown');
  g.board[pink[0]].o = 1; g.board[brown[0]].o = 0;
  g.players[0].jailCards = 1;
  const need = Math.ceil(g.tradeValue(1, pink[0]) - g.tradeValue(1, brown[0]));
  const res = g.proposeTrade(0, 1, brown[0], pink[0], { cards: 1, cash: Math.max(0, need - g.cardValue()) });
  ok(res.ok, 'a jail card counts toward the balance');
  ok(g.players[0].jailCards === 0 && g.players[1].jailCards === 1, 'and the card changes hands');
  ok(g.cardValue() === JAIL_PAY, 'a card is valued at the fine it saves');
}
{
  /* you cannot offer what you do not have */
  const g = game(2);
  const pink = groupTiles(g, 'pink'), brown = groupTiles(g, 'brown');
  g.board[pink[0]].o = 1; g.board[brown[0]].o = 0;
  ok(!g.proposeTrade(0, 1, brown[0], pink[0], { cards: 1 }).ok, 'a jail card you do not hold is refused');
  ok(!g.proposeTrade(0, 1, brown[0], pink[0], { cash: 99999 }).ok, 'cash you do not have is refused');
}

console.log('\njail does not stop your business');
{
  const g = game(2);
  const pink = groupTiles(g, 'pink');
  pink.forEach(i => { g.board[i].o = 0; });
  g.players[0].inJail = true; g.players[0].pos = JAIL_TILE;
  g.phase = 'roll';
  const a = g.legalActions();
  ok(a.build.length === pink.length, 'you can still build from inside');
  ok(a.mortgage.length > 0, 'and still raise money');
  ok(a.payJail === true, 'and still buy your way out');
}

console.log(fails ? `\n${fails} failed` : '\nall rules hold');
process.exit(fails ? 1 : 0);
