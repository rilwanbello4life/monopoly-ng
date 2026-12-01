/* money.js — the one place the naira is defined.

   Every price, rent, fine, salary and card amount in this game is a ratio of
   the money you collect for passing Start. The classic board's table is kept
   exactly as printed, in UNITS, and a unit is worth STEP naira. Nothing in
   the rules ever sees naira: the engine adds and subtracts units, and only
   the screen multiplies.

   The anchor is the Start salary:

       GO_UNITS (200, the printed figure)  ×  STEP  =  GO_NAIRA

   Pick GO_NAIRA = ₦10,000,000 and STEP falls out at ₦50,000 — which is also
   the rounding step the whole table is meant to land on. Because STEP is
   itself ₦50,000, every whole-unit amount on the board is already an exact
   multiple of ₦50,000 with nothing to round. That is the point of choosing
   ₦10m: the ratios to the Start salary stay exactly the ones on the printed
   board, and no figure drifts.

   Move GO_NAIRA and the whole economy moves with it, in proportion. Keep it
   a multiple of GO_UNITS × 50,000 (that is, of ₦10,000,000) and the ₦50,000
   step survives; test/money.mjs enforces that. */

export const GO_UNITS = 200;                      // the printed Start salary
export const GO_NAIRA = 10_000_000;               // what it is worth here
export const STEP = GO_NAIRA / GO_UNITS;          // ₦50,000 — one unit, and the rounding step
export const SCALE = STEP;                        // naira per unit, under the engine's old name

/* Turn a figure quoted in classic board money into units. Use this when
   adding a new card or tile from a printed source: `units(100)` is the "pay
   $100" card, whatever GO_NAIRA happens to be. */
export const units = classic => classic;

/* Naira for a unit amount, snapped to the ₦50,000 step. Whole-unit amounts
   pass through untouched; the rounding only ever catches a derived figure
   such as half a house price. */
export function naira(u) {
  return Math.round((u * STEP) / 50_000) * 50_000;
}

/* How a figure reads against the Start salary — "a third of a pay packet".
   Used by the docs and the money test, not by the game. */
export const ratioToGo = u => u / GO_UNITS;

/* Short naira, the way a Nigerian price is actually said: ₦12.5m, ₦750k.
   Below a million it reads in thousands; at or above, in millions with at
   most two decimals and no trailing zeros. */
export function fmt(amountInNaira) {
  const s = amountInNaira < 0 ? '-' : '';
  const v = Math.abs(amountInNaira);
  if (v >= 1e6) return s + '₦' + +(v / 1e6).toFixed(2) + 'm';
  return s + '₦' + Math.round(v / 1e3) + 'k';
}

/* The same, straight from units — the form most call sites want. */
export const money = u => fmt(naira(u));
