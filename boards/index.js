/* Board registry: a new city is one data file like lagos.js, imported and
   registered here. Nothing else changes — the engine and UI are board-agnostic.
   A new board MUST follow boards/REFERENCE.md: the original 40-tile structure
   (positions, counts, prices) with the city's own areas grouped by real axis.
   Every board file exports G (colour bands) and GROUP_NAMES by convention;
   register them in BOARD_META so the UI and admin never import a board file
   directly — they resolve everything from the board id. */
import { LAGOS, G as LAGOS_G, GROUP_NAMES as LAGOS_GROUPS } from './lagos.js';

export const BOARDS = { lagos: LAGOS };

export const BOARD_META = { lagos: { G: LAGOS_G, GROUP_NAMES: LAGOS_GROUPS } };
