/* ai.js — the drivers that play themselves. One decision per call; the UI keeps
   calling aiStep while it is an AI's turn, with a small delay so you can watch.
   Strategy: buy what it can afford with a cash buffer, build evenly once it owns
   a full group, pay its way out of the traffic jam on the third try. */

const BUFFER = 80; // units kept in reserve after buying/building (₦4m)

export function aiStep(game) {
  const g = game, p = g.P, a = g.legalActions();
  if (g.winner != null) return false;

  // A drawn card waits for the piece to land (the UI pumps us once it has).
  if (g.phase === 'card') {
    if (!p.ai) return false;
    g.resolveCard();
    return true;
  }

  // Auction: the actor is the current bidder, not the turn player.
  if (g.phase === 'auction') {
    const au = a.auction, bidder = g.players[au.bidder];
    if (!bidder.ai) return false;
    const b = g.board[au.tile];
    const price = g.priceOf(b);
    const completes = b.t === 'p' && g.groupOf(b).some(q => q.o === au.bidder);
    const cap = Math.round(price * (completes ? 0.85 : 0.6)); // never chase past a fair share
    if (au.bid <= cap && bidder.money >= au.bid) g.auctionBid(); else g.auctionPass();
    return true;
  }

  if (!p.ai) return false;

  if (g.phase === 'roll') {
    if (p.inJail && p.jailTries >= 2 && p.money >= 50) g.payJail();
    else g.roll();
    return true;
  }

  if (g.phase !== 'act') return false;

  // Buy: take it if it completes a group, is cheap, or leaves a buffer.
  if (a.buy) {
    const b = g.board[p.pos];
    const completes = b.t === 'p' &&
      g.groupOf(b).filter(q => q.o === g.cur || q === b).length === g.groupOf(b).length;
    const price = g.priceOf(b);
    if (completes || p.money - price >= 40) g.buy(); // buy nearly everything — development wins, hoarding loses
    else { g.decline(); return true; } // can't afford it — pass and let the block auction it
  }

  // Trade: complete a group — one trade per turn, or drivers ping-pong forever.
  if (a.trade && !g.tradedThisTurn && tryTrade(g)) return true;

  // Build: cheapest buildable first, keep a buffer.
  let guard = 40;
  while (a.build.length && guard--) {
    const i = a.build.sort((x, y) => g.houseCost(g.board[x]) - g.houseCost(g.board[y]) || x - y)[0];
    const cost = g.houseCost(g.board[i]);
    if (p.money - cost < BUFFER / 2) break; // build harder than it buys — development wins games
    g.build(i);
    a.build = a.build.filter(j => g.canBuildAt(j));
  }

  if (a.extraRoll) g.roll();
  else g.endTurn();
  return true;
}

/* Find a property that finishes one of my groups, and sweeten with something
   the owner would accept (the engine applies the same value test as for humans). */
function tryTrade(g) {
  const pi = g.cur, me = g.P;
  const wants = [];
  g.board.forEach((b, y) => {
    if (b.t !== 'p' || b.o == null || b.o === pi) return;
    const grp = g.groupOf(b);
    if (grp.filter(q => q.o === pi).length === grp.length - 1) wants.push(y);
  });
  if (!wants.length) return false;
  const mine = g.board.map((b, i) => ({ b, i })).filter(x => x.b.o === pi && !x.b.h);
  for (const y of wants) {
    const j = g.board[y].o;
    // best sweetener: something that completes j's group, else the priciest I own
    const completesJ = mine.find(x => {
      const grp = g.groupOf(x.b);
      return grp.filter(q => q.o === j).length === grp.length - 1 && x.i !== y;
    });
    const offer = completesJ || mine.sort((a, b) => g.priceOf(b.b) - g.priceOf(a.b))[0];
    if (!offer || offer.i === y) continue;
    const res = g.proposeTrade(pi, j, offer.i, y);
    if (res.ok) return true;
  }
  return false;
}
