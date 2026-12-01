/* engine.js — rules only. No DOM, no globals: the UI creates a Game and subscribes
   to events (log, dice, card, move, state, over). Boards are pure data modules.

   Money is kept in units where GO salary = 200 units = ₦10m; 1 unit = SCALE = ₦50,000.
   Multiply by SCALE only when displaying.

   RULES THAT LOOK LIKE GAPS AND ARE NOT. These follow the published Monopoly
   rules rather than the house rules most people grew up with:
     • Free Parking pays nothing. There is no pot: fines and taxes go to the
       bank and stay there. The tile is a rest stop, and that is all.
     • Income tax is the flat amount printed on the tile. The "10% of
       everything you own" option is a variant, and taking it would make the
       naira figures stop being clean multiples of the Start salary.
     • You may build, sell, mortgage and trade while in jail. Jail stops your
       piece, not your business.
     • Rent is not collected on a mortgaged area, and doubling the base rent
       for a complete colour group only applies while every area in it is
       unmortgaged and undeveloped.
     • Doubles rolled to get OUT of jail move you but earn no second roll,
       and do not count toward the three-doubles trip back in.
     • The bank's 32 houses and 12 hotels are finite. When they run out,
       building waits, and a hotel only breaks back down into houses if the
       bank has four houses to hand over. */

/* the naira itself lives in money.js — the anchor, the ₦50,000 step and the
   formatter. Re-exported here so nothing that already imports the engine has
   to learn a second module. */
import { SCALE, GO_UNITS, fmt } from './money.js';
export { SCALE, fmt };
export const GO_SALARY = GO_UNITS; // units collected at Start = ₦10m
export const JAIL_TILE = 10;
export const JAIL_PAY = 50;     // units = ₦2.5m
export const START_CASH = 1500; // units = ₦75m
export const HOUSE_MAX = 5;     // 1-4 houses, 5 = hotel

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* One fair die, drawn independently per call — the two dice in roll() are two
   separate draws, so one result never influences the other. Backed by the
   platform CSPRNG (crypto) when present, with rejection sampling so no face
   is favored: a byte is 0–255 and 256 is not a multiple of 6, so 252–255 are
   rejected and redrawn (≈1.6% of draws) to keep every face exactly 1/6.
   Math.random is only a fallback for environments without crypto. */
export function rollDie() {
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function') {
    const b = new Uint8Array(1);
    for (;;) {
      c.getRandomValues(b);
      if (b[0] < 252) return 1 + (b[0] % 6);
    }
  }
  return 1 + Math.floor(Math.random() * 6);
}

/* Standardized labels for every tile — the keys the audio banter manifest and
   any per-tile content hang off. Properties are numbered within their colour
   group in board order (property-brown-1 … property-blue-3), hubs and bills
   in board order, specials by kind. */
export function assignLabels(board) {
  const seen = {};
  let hub = 0, util = 0, tax = 0;
  board.forEach(b => {
    if (b.t === 'p') { seen[b.g] = (seen[b.g] || 0) + 1; b.label = `property-${b.g}-${seen[b.g]}`; }
    else if (b.t === 'rail') b.label = `hub-${++hub}`;
    else if (b.t === 'util') b.label = `utility-${++util}`;
    else if (b.t === 'tax') b.label = ++tax === 1 ? 'tile-tax-income' : 'tile-tax-luxury';
    else b.label = { go: 'tile-go', jail: 'tile-jail', tojail: 'tile-tojail', park: 'tile-park', chance: 'tile-chance', chest: 'tile-chest' }[b.t];
  });
  return board;
}

export class Game {
  /* players: [{name, token, ai}] — ai:true means a driver plays itself (see ai.js). */
  constructor({ board, chance, chest, players, suddenDeath = 1200, jailName = 'jail' }) {
    this.jailName = jailName; // each board names its own prison/police station
    this.board = board.map(t => ({ ...t, o: null, h: 0, mortgaged: false }));
    assignLabels(this.board); // standardized audio/content keys: property-pink-1, hub-2, tile-go…
    this.auction = null;      // live auction after a declined property, or null
    this.bankQueue = [];      // areas a bankruptcy left the bank, waiting to be auctioned
    this.endAfterAuctions = false; // those auctions are holding a finished turn open
    this.pendingCard = null;  // drawn card awaiting the player's acknowledgement
    this.chance = shuffle(chance.slice());
    this.chest = shuffle(chest.slice());
    this.houses = 32;          // the bank's building supply — real Monopoly
    this.hotels = 12;          // runs short sometimes; that shortage is the rule
    this.players = players.map(p => ({
      ...p, pos: 0, money: START_CASH,
      inJail: false, jailTries: 0, doubles: 0, dead: false,
      jailCards: 0,            // Get Out of Jail Free cards kept until needed
    }));
    this.suddenDeath = suddenDeath;
    this.cur = 0;
    this.phase = 'roll';      // 'roll' | 'act' | 'over'
    this.extraRoll = false;   // doubles: must roll again before ending
    this.turns = 0;
    this.winner = null;
    this.lastRoll = 0;
    this.dblRent = false;     // set by "double rent" cards for the landing they cause
    this.tradedThisTurn = false; // AI caps at one trade per turn so drivers cannot ping-pong forever
    this._ls = {};
  }

  /* ---------- events ---------- */
  on(ev, fn) { (this._ls[ev] = this._ls[ev] || []).push(fn); return this; }
  emit(ev, data) { (this._ls[ev] || []).forEach(fn => fn(data)); }
  log(msg, kind = 'info') { this.emit('log', { msg, kind }); }
  /* Structured cue for the UI's action feed: who did what, and which tile(s)
     should react. `text` is the short banner headline (no actor name — the UI
     prints it beside their token); the log keeps the full sentence. `tiles`
     lists areas changing hands at once (bankruptcy). */
  act(kind, pi, text, tile = null, tile2 = null, tiles = null) { this.emit('action', { kind, pi, text, tile, tile2, tiles }); }
  /* Every money movement in the game, so the UI can fly a labelled coin:
     token → token between drivers (rent, pay-each), or token ↔ tile for
     dealings with the bank anchored to a place — paying tax or buying/building
     at an area (coin flies to it), salary from Start, selling or mortgaging
     (coin flies from it). A null side is the bank; its leg rides on the tile,
     or — with no tile, as for card money — on the deck at the board's centre,
     where the card was just shown. */
  transfer(from, to, amount, fromTile = null, toTile = null) { this.emit('transfer', { from, to, amount, fromTile, toTile }); }
  sfx(label) { this.emit('sfx', label); } // audio banter key — see audio/README.md
  get P() { return this.players[this.cur]; }

  /* ---------- board helpers ---------- */
  priceOf(b) { return b.p || (b.t === 'rail' ? 200 : 150); }
  houseCost(b) { return b.hc || this.priceOf(b) / 2; } // standard per-group house cost
  mortgageValue(b) { return this.priceOf(b) / 2; }
  groupOf(b) { return this.board.filter(q => q.g === b.g); }
  ownedCount(o, type) { return this.board.filter(b => b.t === type && b.o === o).length; }
  groupComplete(b, o) { return this.groupOf(b).every(q => q.o === o); }
  groupUnmortgaged(b, o) { return this.groupOf(b).every(q => q.o === o && !q.mortgaged); }
  /* 10% of what the bank lent on an area. It is charged twice over an area's
     mortgaged life: once if it changes hands while still mortgaged, and
     again when its owner lifts the mortgage. Rounded to a whole unit so
     every figure on screen stays an exact ₦50,000 step. */
  interestOn(b) { return Math.round(this.mortgageValue(b) * 0.1); }

  /* A mortgaged area carries its debt to whoever receives it — in a trade or
     out of a bankruptcy — and the 10% falls due there and then. */
  payMortgageInterest(i, pi) {
    if (pi == null) return;
    const b = this.board[i];
    if (!b.mortgaged) return;
    const fee = this.interestOn(b);
    if (fee <= 0) return;
    const p = this.players[pi];
    this.sfx('interest');
    this.transfer(pi, null, fee, null, i);
    this.act('interest', pi, `owes ${fmt(fee * SCALE)} interest on ${b.n}`, i);
    this.charge(p, fee, null, `${p.name} pays the bank ${fmt(fee * SCALE)} interest on the mortgage at ${b.n}.`);
  }

  rentFor(i) {
    const b = this.board[i], o = b.o;
    if (o == null || b.mortgaged) return 0;
    if (b.t === 'rail') return [25, 50, 100, 200][this.ownedCount(o, 'rail') - 1];
    if (b.t === 'util') return (this.ownedCount(o, 'util') === 2 ? 10 : 4) * this.lastRoll;
    const base = b.r[b.h || 0];
    return (b.h || 0) === 0 && this.groupUnmortgaged(b, o) ? base * 2 : base;
  }

  totalAssets(pi) {
    let v = this.players[pi].money;
    this.board.forEach(b => {
      if (b.o === pi) v += this.priceOf(b) + (b.h || 0) * this.houseCost(b) - (b.mortgaged ? this.mortgageValue(b) : 0);
    });
    return v;
  }

  /* ---------- movement ---------- */
  salary() {
    this.P.money += GO_SALARY;
    this.log(`${this.P.name} collects ${fmt(GO_SALARY * SCALE)} salary at Start.`, 'gain');
    this.act('gain', this.cur, `collects ${fmt(GO_SALARY * SCALE)} salary`, 0);
    this.transfer(null, this.cur, GO_SALARY, 0);
    this.emit('glow', 0);
    this.sfx('pass-go');
  }

  /* The move event comes FIRST and the salary after it: the UI plays events
     in the order they arrive, so a salary emitted before the move would
     glow Start and pay out before the piece had taken a step. */
  advance(n) {
    const p = this.P, from = p.pos;
    p.pos = ((from + n) % 40 + 40) % 40;
    this.emit('move', { pi: this.cur, to: p.pos });
    if (n > 0 && from + n >= 40) this.salary();
    this.land();
  }

  advanceTo(i) { // forward card move; collects salary when passing Start
    const p = this.P;
    const passed = i < p.pos;
    p.pos = i;
    this.emit('move', { pi: this.cur, to: i });
    if (passed) this.salary();
    this.land();
  }

  goJail() {
    const p = this.P;
    p.pos = JAIL_TILE; p.inJail = true; p.jailTries = 0; p.doubles = 0;
    this.emit('move', { pi: this.cur, to: JAIL_TILE, jump: true });
    this.log(`${p.name} is stuck in ${this.jailName}.`, 'bad');
    this.act('jail', this.cur, `rides to ${this.jailName}`, JAIL_TILE);
    this.sfx('go-jail');
  }

  freeJail() {
    const p = this.P;
    if (p.inJail) { p.inJail = false; p.jailTries = 0; this.act('free', this.cur, `walks out of ${this.jailName}`, JAIL_TILE); this.log(`${p.name} walks out of ${this.jailName}.`, 'gain'); this.sfx('jail-out'); }
  }

  useJailCard() { // play a kept Get Out of Jail Free card instead of paying
    const p = this.P;
    if (!p.inJail || !p.jailCards || (this.phase !== 'roll' && this.phase !== 'act')) return;
    p.jailCards--;
    this.log(`${p.name} plays a Get Out of Jail Free card.`, 'gain');
    this.freeJail();
    this.emit('state');
  }

  payJail() { // only before rolling, only from jail
    const p = this.P;
    if (this.phase !== 'roll' || !p.inJail) return;
    this.charge(p, JAIL_PAY, null, `${p.name} pays ${fmt(JAIL_PAY * SCALE)} and walks out.`);
    if (p.dead) { this.extraRoll = false; this.endTurn(); return; } // broke by the fine
    p.inJail = false; p.jailTries = 0;
    this.transfer(this.cur, null, JAIL_PAY, null, JAIL_TILE);
    this.act('free', this.cur, `pays the way out of ${this.jailName}`, JAIL_TILE);
    this.sfx('jail-out');
    this.emit('state');
  }

  /* ---------- landing ---------- */
  land() {
    const p = this.P, b = this.board[p.pos];
    this.dblRent = this.pendingDbl || false; this.pendingDbl = false;
    const tenX = this.pendingTenX && b.t === 'util'; this.pendingTenX = false;
    if (b.t === 'go') { this.log(`${p.name} lands on Start.`); this.sfx('land-go'); }
    else if (b.t === 'tax') {
      this.sfx('tax');
      this.act('tax', this.cur, `pays ${fmt(b.p * SCALE)} to ${b.n}`, p.pos);
      this.transfer(this.cur, null, b.p, null, p.pos);
      this.charge(p, b.p, null, `${p.name} pays ${fmt(b.p * SCALE)} to ${b.n}.`);
    }
    else if (b.t === 'chance') this.drawCard(this.chance);
    else if (b.t === 'chest') this.drawCard(this.chest);
    else if (b.t === 'tojail') this.goJail();
    else if (b.t === 'jail' || b.t === 'park') { this.log(`${p.name} rests at ${b.n}.`); this.sfx(b.t === 'jail' ? 'jail-visit' : 'park'); }
    else if (b.o == null) { this.log(`${b.n} is unowned — you may buy it.`); this.sfx(b.label + '-arrive'); }
    else if (b.o !== this.cur) {
      let r = tenX ? 10 * this.lastRoll : this.rentFor(p.pos);
      if (this.dblRent) r *= 2;
      if (r > 0) {
        this.emit('shake', p.pos);
        this.act('rent', this.cur, `pays ${fmt(r * SCALE)} rent → ${this.players[b.o].name}`, p.pos);
        this.sfx(b.label + '-rent');
        this.charge(p, r, b.o, `${p.name} pays ${fmt(r * SCALE)} rent at ${b.n} — ${this.players[b.o].name} keeps the state.`);
      }
    }
    this.dblRent = false;
  }

  /* ---------- cards ---------- */
  /* Drawing a card PAUSES the game in phase 'card': the UI shows the card
     after the piece lands and keeps it up until the player acknowledges —
     then resolveCard() applies the effect. */
  drawCard(deck) {
    const c = deck.shift(); deck.push(c);
    this.pendingCard = { c, deck: deck === this.chance ? 'chance' : 'cargo' };
    this.phase = 'card';
    this.emit('card', { text: c.t, deck: this.pendingCard.deck, id: c.id });
    if (c.id) this.sfx(c.id);
    this.log(c.t, 'card');
    this.emit('state');
  }
  resolveCard() {
    if (this.phase !== 'card' || !this.pendingCard) return;
    const { c } = this.pendingCard;
    this.pendingCard = null;
    this.phase = 'act';
    const p = this.P, wasJailed = p.inJail;
    this.applyCard(c.a); // may move (another land, maybe another card) or jail/end the turn
    this.emit('state');
    /* "Go to jail" ends the turn wherever it comes from, and cancels the
       second roll that doubles would otherwise have earned — so does going
       broke to the card. A card that landed you on another card holds the
       turn open instead, until that one is acknowledged too. */
    if (this.pendingCard || this.winner != null) return;
    if ((p.inJail && !wasJailed) || p.dead) { this.extraRoll = false; this.endTurn(); }
  }

  applyCard(a) {
    const p = this.P;
    switch (a.k) {
      case 'advanceTo': this.advanceTo(a.tile); break;
      case 'advance': this.advance(a.n); break;
      case 'jail': this.goJail(); break;
      case 'freeJail': {
        /* the real card is KEPT until needed — drawn outside the jam it waits
           in your pocket (jailCards) instead of going to waste */
        if (p.inJail) this.freeJail();
        else {
          p.jailCards++;
          this.sfx('jail-card');
          this.act('jailcard', this.cur, 'keeps a Get Out of Jail Free card', JAIL_TILE);
          this.log(`${p.name} keeps a Get Out of Jail Free card until needed.`, 'gain');
        }
        break;
      }
      case 'gain': p.money += a.n; this.transfer(null, this.cur, a.n); this.log(`${p.name} takes ${fmt(a.n * SCALE)}.`, 'gain'); break;
      case 'pay': this.transfer(this.cur, null, a.n); this.charge(p, a.n, null, `${p.name} pays ${fmt(a.n * SCALE)}.`); break;
      case 'payEach': {
        const alive = this.players.filter(q => q !== p && !q.dead).length;
        this.charge(p, a.n * alive, null, `${p.name} pays ${fmt(a.n * SCALE)} to every other driver.`);
        if (!p.dead) this.players.forEach(q => {
          if (q !== p && !q.dead) {
            q.money += a.n;
            this.transfer(this.cur, this.players.indexOf(q), a.n);
            this.checkBust(q, this.cur);
          }
        });
        break;
      }
      case 'receiveEach': {
        let got = 0;
        this.players.forEach(q => {
          if (q !== p && !q.dead) {
            q.money -= a.n; got += a.n;
            this.transfer(this.players.indexOf(q), this.cur, a.n);
            this.log(`${q.name} pays ${fmt(a.n * SCALE)} to ${p.name}.`, 'loss');
            this.checkBust(q, this.cur);
          }
        });
        p.money += got;
        break;
      }
      case 'payHouses': case 'gainHouses': {
        let h = 0, t = 0;
        this.board.forEach(b => { if (b.o === this.cur) { if (b.h >= 1 && b.h <= 4) h += b.h; if (b.h === 5) t++; } });
        const amt = (a.house * h + a.hotel * t);
        if (a.k === 'payHouses') { if (amt) this.transfer(this.cur, null, amt); this.charge(p, amt, null, `${p.name} pays ${fmt(amt * SCALE)} for houses and hotels.`); }
        else if (amt) { this.transfer(null, this.cur, amt); p.money += amt; this.log(`${p.name} sells stock for ${fmt(amt * SCALE)}.`, 'gain'); }
        break;
      }
      case 'payPerOwned': {
        const amt = a.each * this.ownedCount(this.cur, a.type);
        if (amt) { this.transfer(this.cur, null, amt); this.charge(p, amt, null, `${p.name} pays ${fmt(amt * SCALE)} (${a.each > 0 ? fmt(a.each * SCALE) + ' each' : ''}).`); }
        break;
      }
      case 'nearest': {
        this.pendingDbl = !!a.dbl;
        this.pendingTenX = !!a.tenX;
        const find = pred => { for (let k = 1; k < 40; k++) { const i = (p.pos + k) % 40; if (pred(this.board[i])) return i; } return -1; };
        let i = -1;
        if (a.type === 'rail' || a.type === 'util') i = find(b => b.t === a.type);
        else if (a.unownedFirst) {
          i = find(b => b.t === 'p' && b.o == null);
          if (i < 0 && !a.noFallback) i = find(b => b.t === 'p');
          if (i < 0) { this.pendingDbl = false; this.pendingTenX = false; return; } // nothing on the board
        }
        if (i >= 0) this.advanceTo(i);
        break;
      }
    }
  }

  /* ---------- money, liquidation, bankruptcy ---------- */
  charge(p, amount, creditor, msg) {
    if (amount <= 0) return;
    if (p.money < amount) this.liquidate(p, amount);
    if (p.money >= amount) {
      p.money -= amount;
      if (creditor != null) {
        this.players[creditor].money += amount;
        this.transfer(this.players.indexOf(p), creditor, amount);
      }
      if (msg) this.log(msg, 'loss');
    } else {
      if (msg) this.log(msg, 'loss');
      this.bankrupt(p, creditor);
    }
    this.emit('state');
  }

  checkBust(p, creditor) {
    if (p.money < 0) {
      this.liquidate(p, -p.money);
      if (p.money < 0) this.bankrupt(p, creditor);
    }
  }

  /* Sell buildings (even, from the richest group) then mortgage until `need`
     is covered. A hotel only breaks down when the bank has 4 houses to take
     its place; if nothing can be sold, the caller goes bankrupt. Every sale
     flies a coin so the raise-funds scramble is watchable, not just readable. */
  liquidate(p, need) {
    const pi = this.players.indexOf(p);
    while (p.money < need) {
      const withHouses = this.board
        .map((b, i) => ({ b, i }))
        .filter(x => x.b.o === pi && x.b.h > 0)
        .sort((x, y) => y.b.h - x.b.h || y.b.p - x.b.p);
      const sel = withHouses.find(x => x.b.h < 5 || this.houses >= 4);
      if (sel) {
        const { b, i } = sel;
        if (b.h === 5) { this.hotels++; this.houses -= 4; } else this.houses++;
        b.h--; p.money += this.houseCost(b) / 2;
        this.sfx('forced-sell');
        this.transfer(null, p, this.houseCost(b) / 2, i);
        this.act('sell', pi, `must sell a house at ${b.n}`, i);
        this.log(`${p.name} sells a house at ${b.n} for ${fmt(this.houseCost(b) / 2 * SCALE)}.`, 'loss');
        this.emit('state'); // each forced sale lands on screen before the next
        continue;
      }
      const unmortgaged = this.board.filter(b => this.canMortgageAt(this.board.indexOf(b), pi));
      if (!unmortgaged.length) break;
      const b = unmortgaged.sort((x, y) => x.p - y.p)[0];
      b.mortgaged = true; p.money += this.mortgageValue(b);
      this.sfx('forced-mortgage');
      this.transfer(null, p, this.mortgageValue(b), this.board.indexOf(b));
      this.act('mortgage', pi, `must mortgage ${b.n}`, this.board.indexOf(b));
      this.log(`${p.name} mortgages ${b.n} for ${fmt(this.mortgageValue(b) * SCALE)}.`, 'loss');
      this.emit('state');
    }
  }

  bankrupt(p, creditor) {
    if (p.dead) return;
    p.dead = true;
    const pi = this.players.indexOf(p);
    const taken = [];  // areas passing to a creditor — the UI pulses each one
    const toBank = []; // areas the bank must put back under the hammer
    this.board.forEach((b, i) => {
      if (b.o !== pi) return;
      if (b.h === 5) this.hotels++; else if (b.h > 0) this.houses += b.h; // buildings back to the bank
      b.h = 0;
      if (creditor != null) { b.o = creditor; taken.push(i); }
      else { b.o = null; b.mortgaged = false; toBank.push(i); }
    });
    /* the whole estate goes, cash and jail cards included */
    if (creditor != null) { this.players[creditor].money += Math.max(0, p.money); this.players[creditor].jailCards += p.jailCards; }
    p.money = 0; p.jailCards = 0;
    this.sfx('bust');
    this.act('bust', pi, creditor != null
      ? `is bankrupt — ${this.players[creditor].name} takes the areas`
      : 'is bankrupt — the bank puts the areas back under the hammer', null, null, taken);
    this.log(`${p.name} is bankrupt — ${creditor != null ? this.players[creditor].name + ' takes the areas.' : 'the bank auctions the areas.'}`, 'bad');
    const alive = this.players.filter(q => !q.dead);
    if (alive.length <= 1) { this.finish(alive[0] ? this.players.indexOf(alive[0]) : null, 'bankruptcy'); return; }
    /* the mortgages come with the paper: the creditor owes the bank its 10%
       on every mortgaged area it has just inherited */
    if (creditor != null) taken.forEach(i => this.payMortgageInterest(i, creditor));
    /* the bank never keeps what it takes — every area goes to auction before
       play moves on (real rule). endTurn() runs them, one at a time. */
    if (toBank.length) { this.bankQueue.push(...toBank); this.extraRoll = false; }
  }

  /* ---------- turn actions ---------- */
  canBuy() {
    const b = this.board[this.P.pos];
    if (this.declinedAt === this.P.pos && this.declinedBy === this.cur) return false; // already passed on it this turn
    return this.phase === 'act' && (b.t === 'p' || b.t === 'rail' || b.t === 'util') && b.o == null;
  }
  buy() {
    if (!this.canBuy()) return;
    const b = this.board[this.P.pos], c = this.priceOf(b);
    if (this.P.money < c) { this.log(`${this.P.name} cannot afford ${b.n}.`, 'bad'); return; }
    b.o = this.cur; this.P.money -= c;
    /* money first, celebration last: the coin crosses the board, then the
       tile bursts, and only then does the state commit show the new owner */
    this.transfer(this.cur, null, c, null, this.P.pos);
    this.act('buy', this.cur, `buys ${b.n} · ${fmt(c * SCALE)}`, this.P.pos);
    this.sfx('buy');
    this.log(`${this.P.name} buys ${b.n} for ${fmt(c * SCALE)}.`, 'gain');
    this.emit('flash', this.P.pos);
    this.emit('state');
  }

  /* ---------- auction: decline a property and the block bids on it ---------- */
  decline() {
    if (!this.canBuy()) return;
    const b = this.board[this.P.pos];
    /* bidding opens at the player NEXT TO the one who passed (real rule) */
    const live = this.players.map((q, i) => i).filter(i => !this.players[i].dead);
    const start = live.indexOf(this.cur);
    this.auction = {
      tile: this.P.pos, high: 0, highBy: null, passed: new Set(),
      order: [...live.slice(start + 1), ...live.slice(0, start)], idx: 0,
    };
    this.phase = 'auction';
    this.declinedAt = this.P.pos; this.declinedBy = this.cur; // no re-declining after a no-bid
    this.act('auction', this.cur, `sends ${b.n} to auction`, this.P.pos);
    this.sfx('auction');
    this.log(`${this.P.name} passes on ${b.n} — it goes to auction.`, 'info');
    this.emit('state');
  }
  /* The bank does not keep what a bankruptcy hands it. Each area goes back
     under the hammer, one at a time, before the next driver rolls — bidding
     opens with whoever is still standing nearest the turn. */
  startBankAuction() {
    const live = this.players.map((q, i) => i).filter(i => !this.players[i].dead);
    if (!this.bankQueue.length || !live.length || this.winner != null) { this.bankQueue.length = 0; return false; }
    const tile = this.bankQueue.shift(), b = this.board[tile];
    const start = Math.max(0, live.indexOf(this.cur));
    this.auction = {
      tile, high: 0, highBy: null, passed: new Set(), fromBank: true,
      order: [...live.slice(start), ...live.slice(0, start)], idx: 0,
    };
    this.phase = 'auction';
    this.act('auction', null, `${b.n} goes back under the hammer`, tile);
    this.sfx('bank-auction');
    this.log(`${b.n} returns to auction — the bank keeps nothing.`, 'info');
    this.emit('state');
    return true;
  }
  auctionBidder() { return this.auction ? this.auction.order[this.auction.idx] : null; }
  minBid() {
    const price = this.priceOf(this.board[this.auction.tile]);
    return this.auction.high === 0
      ? Math.max(1, Math.round(price / 2))
      : this.auction.high + Math.max(1, Math.round(price / 10));
  }
  auctionBid() {
    const au = this.auction; if (!au) return;
    const pi = this.auctionBidder(), bid = this.minBid();
    if (this.players[pi].money < bid) { this.auctionPass(); return; }
    au.high = bid; au.highBy = pi;
    this.sfx('bid');
    this.act('bid', pi, `bids ${fmt(bid * SCALE)} for ${this.board[au.tile].n}`, au.tile);
    this.log(`${this.players[pi].name} bids ${fmt(bid * SCALE)} for ${this.board[au.tile].n}.`, 'info');
    this.auctionNext();
  }
  auctionPass() {
    const au = this.auction; if (!au) return;
    this.sfx('bid-pass');
    this.act('pass', this.auctionBidder(), `passes on ${this.board[au.tile].n}`, au.tile);
    au.passed.add(this.auctionBidder());
    this.auctionNext();
  }
  auctionNext() {
    const au = this.auction;
    const live = au.order.filter(i => !au.passed.has(i));
    if (!live.length || (live.length === 1 && live[0] === au.highBy)) return this.auctionEnd();
    do { au.idx = (au.idx + 1) % au.order.length; } while (au.passed.has(au.order[au.idx]));
    this.emit('state');
  }
  auctionEnd() {
    const au = this.auction, b = this.board[au.tile];
    this.phase = 'act';
    this.auction = null;
    if (au.highBy != null) {
      b.o = au.highBy;
      this.players[au.highBy].money -= au.high;
      this.transfer(au.highBy, null, au.high, null, au.tile);
      this.act('sold', au.highBy, `wins ${b.n} at auction · ${fmt(au.high * SCALE)}`, au.tile);
      this.sfx('sold');
      this.log(`${this.players[au.highBy].name} wins ${b.n} at auction for ${fmt(au.high * SCALE)}.`, 'gain');
      this.emit('flash', au.tile);
    } else {
      this.sfx('nobid');
      this.act('nobid', null, `No bids for ${b.n} — it stays with the bank`);
      this.log(`No bids on ${b.n} — it stays with the bank.`, 'info');
    }
    this.emit('state');
    /* a bankruptcy can leave a whole estate for the bank to sell; the queue
       runs to the end before the turn that triggered it is allowed to close */
    if (this.bankQueue.length && this.startBankAuction()) return;
    if (this.endAfterAuctions) { this.endAfterAuctions = false; this.endTurn(); }
  }

  canBuildAt(i) {
    const b = this.board[i];
    if (b.t !== 'p' || b.o !== this.cur || b.mortgaged || (b.h || 0) >= HOUSE_MAX) return false;
    if (!this.groupUnmortgaged(b, this.cur)) return false;
    const minH = Math.min(...this.groupOf(b).map(q => q.h || 0));
    if ((b.h || 0) !== minH || this.P.money < this.houseCost(b)) return false;
    /* the bank's supply is finite: 32 houses, 12 hotels — when they run out,
       you wait for one to come back. A hotel trades four houses for one hotel. */
    return (b.h || 0) === 4 ? this.hotels > 0 : this.houses > 0;
  }
  build(i) {
    if (!this.canBuildAt(i)) return;
    const b = this.board[i], c = this.houseCost(b);
    if (b.h === 4) { this.hotels--; this.houses += 4; } else this.houses--;
    this.P.money -= c; b.h = (b.h || 0) + 1;
    this.transfer(this.cur, null, c, null, i);
    this.act('build', this.cur, `${b.h === HOUSE_MAX ? 'a hotel' : 'a house'} up at ${b.n} · ${fmt(c * SCALE)}`, i);
    this.sfx(b.h === HOUSE_MAX ? 'hotel' : 'build');
    this.log(b.h === HOUSE_MAX ? `Hotel on ${b.n} for ${fmt(c * SCALE)}.` : `House on ${b.n} for ${fmt(c * SCALE)}.`, 'gain');
    this.emit('state');
  }

  canSellAt(i) {
    const b = this.board[i];
    if (b.t !== 'p' || b.o !== this.cur || !(b.h > 0)) return false;
    const maxH = Math.max(...this.groupOf(b).map(q => q.h || 0));
    if ((b.h || 0) !== maxH) return false; // even-sell: only from the most developed
    return b.h < 5 || this.houses >= 4; // a hotel breaks into houses only if the bank has them
  }
  sellHouse(i) {
    if (!this.canSellAt(i)) return;
    const b = this.board[i];
    if (b.h === 5) { this.hotels++; this.houses -= 4; } else this.houses++;
    b.h--; this.P.money += this.houseCost(b) / 2;
    this.sfx('sell');
    this.transfer(null, this.cur, this.houseCost(b) / 2, i);
    this.act('sell', this.cur, `sells a house at ${b.n}`, i);
    this.log(`A house comes back from ${b.n} for ${fmt(this.houseCost(b) / 2 * SCALE)}.`);
    this.emit('state');
  }

  canMortgageAt(i, owner = this.cur) {
    const b = this.board[i];
    return b.o === owner && !b.mortgaged && !(b.h > 0) && !this.groupOf(b).some(q => q.h > 0);
  }
  mortgage(i) {
    if (!this.canMortgageAt(i)) return;
    const b = this.board[i];
    b.mortgaged = true; this.P.money += this.mortgageValue(b);
    this.sfx('mortgage');
    this.transfer(null, this.cur, this.mortgageValue(b), i);
    this.act('mortgage', this.cur, `mortgages ${b.n} · ${fmt(this.mortgageValue(b) * SCALE)}`, i);
    this.log(`${this.P.name} mortgages ${b.n} for ${fmt(this.mortgageValue(b) * SCALE)}.`, 'loss');
    this.emit('state');
  }
  canUnmortgageAt(i) {
    const b = this.board[i];
    return b.o === this.cur && b.mortgaged && this.P.money >= this.mortgageValue(b) + this.interestOn(b);
  }
  unmortgage(i) {
    if (!this.canUnmortgageAt(i)) return;
    const b = this.board[i], c = this.mortgageValue(b) + this.interestOn(b);
    this.P.money -= c; b.mortgaged = false;
    this.sfx('redeem');
    this.transfer(this.cur, null, c, null, i);
    this.act('redeem', this.cur, `redeems ${b.n}`, i);
    this.log(`${this.P.name} redeems ${b.n} for ${fmt(c * SCALE)}.`);
    this.emit('state');
  }

  /* ---------- trading ----------
     Driver i offers property x (theirs) for driver j's property y, and may
     sweeten the deal: `cash` above zero is money i adds to the offer, below
     zero is money i asks back; `cards` moves Get Out of Jail Free cards the
     same way. j accepts when what it receives is worth at least what it
     gives up, in j's own terms — group completion makes an area worth half
     again as much to whoever it completes for. Houses on traded areas go
     back to the bank at half price to their builder, and a mortgaged area
     carries its 10% interest to whoever takes it on. */
  tradeValue(i, propIdx) {
    const b = this.board[propIdx];
    let v = this.priceOf(b);
    if (b.t === 'p' && this.groupOf(b).filter(q => q.o === i).length === this.groupOf(b).length - 1) v *= 1.5;
    if (b.mortgaged) v -= this.mortgageValue(b) + this.interestOn(b); // it comes with a debt
    return v;
  }
  cardValue() { return JAIL_PAY; } // a kept jail card is worth the fine it saves

  proposeTrade(i, j, x, y, sweeten = null) {
    const A = this.board[x], B = this.board[y];
    const PI = this.players[i], PJ = this.players[j];
    const cash = Math.round((sweeten && sweeten.cash) || 0);
    const cards = Math.round((sweeten && sweeten.cards) || 0);
    if (A.o !== i || B.o !== j || PI.dead || PJ.dead) return { ok: false, why: 'That trade is not possible.' };
    if (cash > 0 && PI.money < cash) return { ok: false, why: `${PI.name} does not have ${fmt(cash * SCALE)} to add.` };
    if (cash < 0 && PJ.money < -cash) return { ok: false, why: `${PJ.name} does not have ${fmt(-cash * SCALE)} to add.` };
    if (cards > 0 && PI.jailCards < cards) return { ok: false, why: 'You have no Get Out of Jail Free card to give.' };
    if (cards < 0 && PJ.jailCards < -cards) return { ok: false, why: `${PJ.name} has no Get Out of Jail Free card to give.` };
    /* j weighs what lands on its side of the table against what leaves it */
    const gets = this.tradeValue(j, x) + cash + cards * this.cardValue();
    const gives = this.tradeValue(j, y);
    if (gets < gives) {
      /* the offer and its refusal are a visible step, not a silent one */
      this.act('offer', i, `offers ${A.n} for ${B.n} — ${PJ.name} declines`, x, y);
      this.sfx('trade-decline');
      return { ok: false, why: `${PJ.name} declines: ${B.n} is worth more to them than what you are offering.` };
    }
    if (A.h) { PI.money += this.houseCost(A) / 2; if (A.h === 5) this.hotels++; else this.houses += A.h; A.h = 0; }
    if (B.h) { PJ.money += this.houseCost(B) / 2; if (B.h === 5) this.hotels++; else this.houses += B.h; B.h = 0; }
    if (cash) {
      PI.money -= cash; PJ.money += cash;
      this.transfer(cash > 0 ? i : j, cash > 0 ? j : i, Math.abs(cash));
    }
    if (cards) { PI.jailCards -= cards; PJ.jailCards += cards; }
    A.o = j; B.o = i;
    this.tradedThisTurn = true;
    const extra = [
      cash > 0 ? `and ${fmt(cash * SCALE)}` : cash < 0 ? `and takes ${fmt(-cash * SCALE)} back` : '',
      cards > 0 ? 'and a jail card' : cards < 0 ? 'and takes a jail card' : '',
    ].filter(Boolean).join(' ');
    this.act('trade', i, `trades ${A.n}${extra ? ' ' + extra : ''} for ${B.n}`, x, y);
    this.sfx('trade-accept');
    this.log(`${PI.name} trades ${A.n}${extra ? ' ' + extra : ''} for ${B.n}. ${PJ.name} agrees.`, 'gain');
    this.emit('state');
    /* the debt follows the paper: each side settles the bank's 10% on any
       mortgaged area it has just taken on */
    this.payMortgageInterest(x, j);
    this.payMortgageInterest(y, i);
    this.emit('state');
    return { ok: true };
  }

  /* ---------- turn flow ---------- */
  roll() {
    // allowed in 'roll', or in 'act' when doubles oblige a second roll
    if (this.winner != null) return;
    if (this.phase !== 'roll' && !(this.phase === 'act' && this.extraRoll)) return;
    this.extraRoll = false;
    const p = this.P;
    const d1 = rollDie(), d2 = rollDie(); // two independent draws — see rollDie
    const s = d1 + d2;
    this.lastRoll = s;
    this.sfx('dice');
    this.emit('dice', { d1, d2 });
    this.log(`${p.name} rolls ${d1} + ${d2} = ${s}.`);

    const wasInJail = p.inJail;
    if (p.inJail) {
      if (d1 === d2) { p.inJail = false; p.jailTries = 0; this.act('free', this.cur, `rolls out of ${this.jailName}`, JAIL_TILE); this.sfx('jail-out'); this.log(`Doubles — out of ${this.jailName}.`, 'gain'); }
      else {
        p.jailTries++;
        this.sfx('jail-stuck');
        if (p.jailTries >= 3) {
          this.charge(p, JAIL_PAY, null, `Three tries: ${p.name} pays ${fmt(JAIL_PAY * SCALE)} and walks.`);
          if (p.dead) { this.endTurn(); return; }
          p.inJail = false; p.jailTries = 0;
          this.transfer(this.cur, null, JAIL_PAY, null, JAIL_TILE);
          this.act('free', this.cur, `pays the way out of ${this.jailName}`, JAIL_TILE);
        } else {
          this.act('jail', this.cur, `still stuck (${p.jailTries}/3)`, JAIL_TILE);
          this.log(`Still stuck (${p.jailTries}/3).`);
          this.endTurn();
          return;
        }
      }
    }

    /* Doubles that get you OUT of the jam move you but earn no extra roll and
       don't count toward the three-doubles trip to jail (real rule). */
    const dbl = d1 === d2 && !wasInJail;
    if (dbl) {
      p.doubles++;
      if (p.doubles === 3) {
        this.log(`Third double in a row — straight to ${this.jailName}.`, 'bad');
        this.goJail();
        this.extraRoll = false;
        this.endTurn();
        return;
      }
    } else p.doubles = 0;

    this.advance(s);
    if (this.winner != null) { this.emit('state'); return; }
    // bust or sent to the jam mid-move: the turn is over, doubles chain or not
    if (p.dead || p.inJail) { this.extraRoll = false; this.endTurn(); return; }
    // a card drawn on the landing holds the turn in 'card' until acknowledged
    this.phase = this.pendingCard ? 'card' : 'act';
    this.extraRoll = dbl;
    if (dbl) { this.sfx('doubles'); this.log('Doubles — roll again after your business.'); }
    this.emit('state');
  }

  endTurn() {
    if (this.winner != null) return;
    if (this.extraRoll) return; // doubles: you must roll again
    /* anything a bankruptcy left the bank is sold first; the last auction
       calls endTurn() again and the turn closes then */
    if (this.bankQueue.length) { this.endAfterAuctions = true; if (this.startBankAuction()) return; }
    this.endAfterAuctions = false;
    this.turns++;
    if (this.turns >= this.suddenDeath) {
      let best = 0;
      this.players.forEach((q, i) => { if (!q.dead && this.totalAssets(i) > this.totalAssets(best)) best = i; });
      this.finish(best, 'sudden death');
      return;
    }
    this.doNext();
  }

  doNext() {
    if (this.winner != null) return;
    do { this.cur = (this.cur + 1) % this.players.length; } while (this.players[this.cur].dead);
    this.P.doubles = 0;
    this.tradedThisTurn = false;
    this.declinedAt = null; this.declinedBy = null;
    this.phase = 'roll';
    this.extraRoll = false;
    this.emit('turn', { pi: this.cur });
    this.emit('state');
  }

  finish(pi, how) {
    if (this.winner != null) return;
    this.winner = pi;
    this.phase = 'over';
    this.auction = null;
    this.bankQueue.length = 0; this.endAfterAuctions = false;
    if (pi != null) this.sfx('win');
    if (pi != null) this.log(`${this.players[pi].name} owns the board (${how}). Game over.`, 'gain');
    else this.log(`The board ends with no owner (${how}).`, 'bad');
    this.emit('over', { winner: pi, how });
    this.emit('state');
  }

  /* What the current driver may do right now — the UI and the AI both read this. */
  legalActions() {
    const p = this.P, pi = this.cur;
    const a = { roll: false, payJail: false, useJailCard: false, buy: false, end: false, extraRoll: false,
                build: [], sell: [], mortgage: [], unmortgage: [], trade: false };
    if (this.winner != null) return a;
    if (this.phase === 'auction') {
      a.auction = { bidder: this.auctionBidder(), bid: this.minBid(),
                    high: this.auction.high, highBy: this.auction.highBy, tile: this.auction.tile };
      return a;
    }
    if (this.phase === 'card') return a; // the card dialog is the only interaction
    a.extraRoll = this.extraRoll;
    if (this.phase === 'roll') {
      a.roll = true;
      a.payJail = p.inJail && p.money >= JAIL_PAY;
      a.useJailCard = p.inJail && p.jailCards > 0;
    } else if (this.phase === 'act') {
      a.roll = this.extraRoll;
      a.buy = this.canBuy();
      a.end = !this.extraRoll;
    }
    /* Managing holdings and making offers belong to the whole turn, not the
       landing — you can raise money (mortgage/sell) or trade before you roll. */
    if (this.phase === 'roll' || this.phase === 'act') {
      this.board.forEach((b, i) => {
        if (this.canBuildAt(i)) a.build.push(i);
        if (this.canSellAt(i)) a.sell.push(i);
        if (this.canMortgageAt(i)) a.mortgage.push(i);
        if (this.canUnmortgageAt(i)) a.unmortgage.push(i);
      });
      const others = this.players.some((q, j) => j !== pi && !q.dead && this.board.some(b => b.o === j));
      a.trade = this.board.some(b => b.o === pi) && others;
    }
    return a;
  }
}
