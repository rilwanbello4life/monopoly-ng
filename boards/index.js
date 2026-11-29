/* Board registry: a new city is one data file like lagos.js, imported and
   registered here. Nothing else changes — the engine and UI are board-agnostic.
   A new board MUST follow boards/REFERENCE.md: the original 40-tile structure
   (positions, counts, prices) with the city's own areas grouped by real axis. */
import { LAGOS } from './lagos.js';

export const BOARDS = { lagos: LAGOS };
