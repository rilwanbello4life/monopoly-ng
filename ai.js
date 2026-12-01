/* ai.js — the drivers that play themselves. ONE decision per call: the UI
   pumps us again only after the previous action's animation has fully played
   (dice settle, piece walk, banner, coin), so every buy, build, bid and trade
   is watchable as it happens — never taken before the cue finishes.
   Strategy: buy what it can afford with a cash buffer, build evenly once it owns
   a full group, play a kept Get Out Free card, else pay on the third try. */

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
    if (p.inJail && p.jailCards) g.useJailCard(); // a kept card beats paying
    else if (p.inJail && p.jailTries >= 2 && p.money >= 50) g.payJail();
    else g.roll();
    return true;
  }

  if (g.phase !== 'act') return false;

  // Buy: take it if it completes a group, is cheap, or leaves a buffer —
  // but only when the cash is really there (buy() no-ops when short, and one
  // action per call means a no-op would spin forever).
  if (a.buy) {
    const b = g.board[p.pos];
    const completes = b.t === 'p' &&
      g.groupOf(b).filter(q => q.o === g.cur || q === b).length === g.groupOf(b).length;
    const price = g.priceOf(b);
    if (p.money >= price && (completes || p.money - price >= 40)) g.buy(); // development wins, hoarding loses
    else g.decline(); // can't afford it — pass and let the block auction it
    return true;
  }

  // Trade: complete a group — one trade per turn, or drivers ping-pong forever.
  if (a.trade && !g.tradedThisTurn && tryTrade(g)) return true;

  // Build: cheapest buildable first, keep a buffer — ONE build per call, so
  // each house going up gets its own banner, pop and coin before the next.
  if (a.build.length) {
    const i = a.build.sort((x, y) => g.houseCost(g.board[x]) - g.houseCost(g.board[y]) || x - y)[0];
    if (p.money - g.houseCost(g.board[i]) >= BUFFER / 2) { g.build(i); return true; } // build harder than it buys
  }

  if (a.extraRoll) g.roll();
  else g.endTurn();
  return true;
}

/* Find a property that finishes one of my groups, and sweeten with something
   the owner would accept (the engine applies the same value test as for
   humans). Where the areas alone do not balance, the gap is closed with
   cash — never dipping past the reserve, and never bidding against itself:
   the shortfall is worked out first and the offer made once. */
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
    const gap = Math.ceil(g.tradeValue(j, y) - g.tradeValue(j, offer.i));
    const cash = Math.max(0, gap);
    if (cash > me.money - BUFFER) continue; // the reserve is not for sweetening
    const res = g.proposeTrade(pi, j, offer.i, y, cash ? { cash } : null);
    if (res.ok) return true;
  }
  return false;
}
