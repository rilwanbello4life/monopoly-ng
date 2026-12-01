/* view.js — the presentation layer. No DOM, no engine imports.

   The problem this solves: engine.js mutates its state and emits its events
   synchronously, inside one call stack. A roll fires dice → move → rent →
   state before a single pixel has changed. If the UI renders from the live
   Game, the balance has already dropped, the tile has already changed hands
   and the houses have already appeared while the piece is still walking —
   the player sees the result and never sees the deal.

   So the UI never reads the live Game for anything it displays. It reads a
   SNAPSHOT, and snapshots are applied by a TIMELINE of beats. A beat owns one
   animation and, optionally, the snapshot that becomes true when that
   animation finishes. Beats play strictly one at a time, in the order the
   engine emitted them, so the screen always tells the story in order:
   dice settle → piece walks → tile shakes → coin flies → balance drops.

   Nothing is ever shown before its animation; nothing is ever animated after
   its state has already been shown. */

/* ---------- snapshot ----------
   Everything about the game that can CHANGE. The static half of a tile —
   its name, colour group, price, rent ladder — never changes during a game
   and is read straight off the board, so a snapshot only carries the
   mutable fields plus the rent each tile charges right now. */
export function snapshot(g) {
  return {
    cur: g.cur,
    phase: g.phase,
    winner: g.winner,
    turns: g.turns,
    houses: g.houses,
    hotels: g.hotels,
    jailName: g.jailName,
    lastRoll: g.lastRoll,
    auctionTile: g.auction ? g.auction.tile : null,
    players: g.players.map(p => ({
      name: p.name, token: p.token, ai: !!p.ai,
      money: p.money, pos: p.pos,
      inJail: !!p.inJail, jailCards: p.jailCards | 0, dead: !!p.dead,
    })),
    board: g.board.map((b, i) => ({
      o: b.o, h: b.h | 0, mortgaged: !!b.mortgaged, rent: g.rentFor(i),
    })),
  };
}

/* ---------- beat durations ----------
   How long the timeline waits for each kind of animation. A visual may
   outlive its beat (a banner lingers while the coin is already flying);
   these are the waits that order the story, not CSS durations. */
export const BEAT = {
  dice: 1500,     // cube spin (950ms) plus a beat to read the faces
  step: 330,      // one tile of the walk
  land: 240,      // the piece settling on its tile
  jump: 760,      // a traffic-jam trip: blink across, no walk
  glow: 820,      // Start salary glow
  shake: 700,     // a tile being charged
  flash: 820,     // a tile changing hands
  banner: 760,    // the action feed headline
  coin: 900,      // a labelled coin crossing the board
  coinChain: 420, // each further coin in a burst (pay-each, a build spree)
  card: 0,        // the drawn card waits for the player, not for a timer
  sfx: 0,
  commit: 0,      // a pure state commit with no animation of its own
};

/* ---------- timeline ----------
   A queue of beats played one at a time. push() during playback appends —
   the engine can emit a dozen events in one stack and they still play in
   order. onCommit(snapshot) is called when a beat carrying one finishes;
   onIdle() when the queue drains, which is the only moment the game is
   allowed to ask the player (or the AI) for the next decision. */
export class Timeline {
  constructor(opts = {}) {
    this.q = [];
    this.running = false;
    this.settling = false; // drained, but onIdle has not run yet
    this.timer = null;
    this.endsAt = 0;
    this.tailTag = null;   // tag of the last beat queued — lets a burst shorten itself
    this.onCommit = opts.onCommit || (() => {});
    this.onIdle = opts.onIdle || (() => {});
    this.onBusy = opts.onBusy || (() => {}); // first beat of a run is starting
    this.rate = opts.rate || (() => 1); // animation speed knob
  }

  /* beat: { tag, ms | () => ms, play?, commit? } */
  push(beat) {
    const wasIdle = this.idle();
    this.q.push(beat);
    this.tailTag = beat.tag || null;
    if (wasIdle) { this.settling = false; try { this.onBusy(); } catch (e) { console.error('onBusy', e); } }
    if (!this.running) this._next();
    return this;
  }

  /* Idle means "the screen has caught up AND has been told so". It stays
     false through the tick between the last beat ending and onIdle running,
     so nothing can slip a decision into that gap. */
  idle() { return !this.running && this.q.length === 0 && !this.settling; }
  busyUntil() { return this.running ? this.endsAt : Date.now(); }

  clear() {
    clearTimeout(this.timer);
    this.q.length = 0;
    this.running = false;
    this.settling = false;
    this.timer = null;
    this.endsAt = 0;
    this.tailTag = null;
  }

  _next() {
    if (!this.q.length) {
      this.running = false;
      this.endsAt = 0;
      this.tailTag = null;
      this.settling = true;
      /* deferred by a tick so an onIdle handler that pushes more beats does
         not recurse into a beat that is still finishing */
      clearTimeout(this.timer);
      this.timer = setTimeout(() => {
        if (this.running || this.q.length) return; // something queued in the gap
        this.settling = false;
        this.onIdle();
      }, 0);
      return;
    }
    this.running = true;
    const b = this.q.shift();
    /* ms may be a function so a beat can measure the world at the moment it
       starts — the walk only knows its length once the piece before it has
       arrived */
    const raw = typeof b.ms === 'function' ? b.ms() : (b.ms || 0);
    const ms = Math.max(0, Math.round(raw * this.rate()));
    this.endsAt = Date.now() + ms;
    if (b.play) { try { b.play(); } catch (e) { console.error('beat.play', b.tag, e); } }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (b.commit !== undefined && b.commit !== null) {
        try { this.onCommit(b.commit); } catch (e) { console.error('beat.commit', b.tag, e); }
      }
      this._next();
    }, ms);
  }
}
