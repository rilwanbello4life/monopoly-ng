/* The presentation layer: nothing is ever shown before its animation.

   The whole point of view.js is that the screen can never run ahead of the
   board. These checks prove it mechanically: beats play one at a time in the
   order they were queued, a commit lands only at the END of the beat that
   carries it, and a real Game's events — which all fire inside a single
   synchronous stack — come out the other side as an ordered story.

   Run: node test/timeline.mjs */
import { Timeline, snapshot, BEAT } from '../view.js';
import { Game } from '../engine.js';
import { BOARDS } from '../boards/index.js';

let failures = 0;
function check(name, cond) {
  if (cond) console.log('  ok  ' + name);
  else { failures++; console.error('FAIL  ' + name); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- beats play one at a time, in order ---------- */
{
  const seen = [];
  const tl = new Timeline({ onCommit: v => seen.push('commit:' + v) });
  tl.push({ tag: 'a', ms: 30, play: () => seen.push('play:a'), commit: 'A' });
  tl.push({ tag: 'b', ms: 30, play: () => seen.push('play:b'), commit: 'B' });
  tl.push({ tag: 'c', ms: 0, play: () => seen.push('play:c') });
  check('push during playback appends, nothing runs early', seen.join(',') === 'play:a');
  await sleep(160);
  check('beats play in queue order, each commit after its own play',
    seen.join(',') === 'play:a,commit:A,play:b,commit:B,play:c');
}

/* ---------- a commit never lands before its beat ends ---------- */
{
  const marks = [];
  const t0 = Date.now();
  const tl = new Timeline({ onCommit: v => marks.push({ v, at: Date.now() - t0 }) });
  tl.push({ tag: 'walk', ms: 120, commit: 'walked' });
  tl.push({ tag: 'coin', ms: 120, commit: 'paid' });
  await sleep(420);
  check('first commit waits out its animation', marks[0] && marks[0].at >= 110);
  check('second commit waits out both', marks[1] && marks[1].at >= 230);
}

/* ---------- ms may be measured at the moment the beat starts ---------- */
{
  let len = 0, ended = 0;
  const t0 = Date.now();
  const tl = new Timeline({ onCommit: () => { ended = Date.now() - t0; } });
  tl.push({ tag: 'a', ms: 40, play: () => { len = 90; } }); // the walk's length is only known now
  tl.push({ tag: 'b', ms: () => len, commit: 'done' });
  await sleep(320);
  check('a beat can measure its own length when it starts', ended >= 120);
}

/* ---------- onIdle fires once, only when the queue has drained ---------- */
{
  let idles = 0;
  const tl = new Timeline({ onIdle: () => idles++ });
  tl.push({ tag: 'a', ms: 20 });
  tl.push({ tag: 'b', ms: 20 });
  await sleep(30);
  check('no idle while beats remain', idles === 0);
  await sleep(140);
  check('idle fires exactly once when the queue drains', idles === 1);
  check('idle() reports an empty timeline', tl.idle());
}

/* ---------- the speed knob scales every beat ---------- */
{
  let rate = 1;
  const t0 = Date.now();
  let at = 0;
  const tl = new Timeline({ rate: () => rate, onCommit: () => { at = Date.now() - t0; } });
  rate = 0.25;
  tl.push({ tag: 'fast', ms: 400, commit: 'x' });
  await sleep(300);
  check('a quarter-speed beat finishes in roughly a quarter of the time', at > 0 && at < 250);
}

/* ---------- a real turn comes out as an ordered story ---------- */
{
  const b = BOARDS.lagos;
  const g = new Game({
    board: b.board, chance: b.chance, chest: b.chest, jailName: b.jailName,
    players: [{ name: 'A', token: '🛵' }, { name: 'B', token: '🚁' }],
  });
  const order = [];
  ['dice', 'move', 'glow', 'shake', 'flash', 'action', 'transfer', 'state', 'card']
    .forEach(ev => g.on(ev, () => order.push(ev)));

  /* a plain move onto an unowned area */
  g.players[0].pos = 0;
  g.advance(3);
  check('the move is announced before anything that happens on the tile',
    order.indexOf('move') === 0);

  /* passing Start: the salary must come AFTER the walk, never before it */
  order.length = 0;
  g.players[0].pos = 38;
  g.advance(4);
  check('the Start salary is emitted after the move, not before',
    order.indexOf('move') < order.indexOf('glow') && order.indexOf('glow') > -1);
  check('the salary coin also follows the move',
    order.indexOf('move') < order.indexOf('transfer'));

  /* buying: money crosses, then the tile bursts, then the state commits */
  order.length = 0;
  g.players[0].pos = 1; g.phase = 'act'; g.players[0].money = 2000;
  g.buy();
  const iCoin = order.indexOf('transfer'), iFlash = order.indexOf('flash'), iState = order.lastIndexOf('state');
  check('a purchase pays before it celebrates', iCoin < iFlash);
  check('a purchase commits its new owner last', iFlash < iState);
}

/* ---------- a snapshot is a copy, not a window onto the live game ---------- */
{
  const b = BOARDS.lagos;
  const g = new Game({
    board: b.board, chance: b.chance, chest: b.chest, jailName: b.jailName,
    players: [{ name: 'A', token: '🛵' }, { name: 'B', token: '🚁' }],
  });
  const before = snapshot(g);
  g.players[0].money -= 500;
  g.board[1].o = 0;
  g.board[1].h = 3;
  g.houses -= 3;
  const after = snapshot(g);
  check('the old snapshot keeps the old balance', before.players[0].money === 1500);
  check('the old snapshot keeps the old owner', before.board[1].o === null);
  check('the old snapshot keeps the old building supply', before.houses === 32);
  check('a fresh snapshot sees the change', after.players[0].money === 1000 && after.board[1].h === 3);
  check('a snapshot carries the rent each area charges right now',
    after.board[1].rent === g.rentFor(1));
  check('mutating a snapshot cannot reach the game',
    (() => { after.board[1].o = 9; return g.board[1].o === 0; })());
}

/* ---------- the beat table is sane ---------- */
check('every beat duration is a non-negative number',
  Object.values(BEAT).every(v => typeof v === 'number' && v >= 0));
check('a walk step is shorter than the dice settle', BEAT.step < BEAT.dice);

console.log(failures ? `\n${failures} FAILED` : '\nall green');
process.exit(failures ? 1 : 0);
