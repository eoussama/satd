import type { TPieceKind } from "@satd/model";

import { EPieceKind } from "@satd/model";



/**
 * @description
 * What each kind is called that comes ready-made. A group of one is called that as it is put there, and the steps that change it have it in lower case.
 */
export const PIECE_TITLES: Readonly<Record<TPieceKind, string>> = {
  [EPieceKind.PANEL]: "Rounded rectangle",
  [EPieceKind.BUTTON]: "Rounded button",
  [EPieceKind.FRAME]: "Frame",
  [EPieceKind.GRADIENT]: "Gradient",
  [EPieceKind.BAR]: "Progress bar",
  [EPieceKind.RADIAL]: "Radial progress",
  [EPieceKind.WINDOW]: "Window",
};

/**
 * @description
 * What else each is found by in the command menu
 */
export const PIECE_WORDS: Readonly<Record<TPieceKind, string>> = {
  [EPieceKind.PANEL]: "shape, panel, card, round corners",
  [EPieceKind.BUTTON]: "shape, round corners, click",
  [EPieceKind.FRAME]: "shape, border, outline",
  [EPieceKind.GRADIENT]: "shape, fade, blend",
  [EPieceKind.BAR]: "health, loading, meter, percent",
  [EPieceKind.RADIAL]: "health, loading, meter, percent, ring, circle, dots",
  [EPieceKind.WINDOW]: "panel, card, dialog, header, title, round corners",
};

/**
 * @description
 * All that comes ready-made, in the order it is offered
 */
export const PIECE_KINDS: ReadonlyArray<TPieceKind> = Object.values(EPieceKind);
