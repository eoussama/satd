import type { IPiece } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";
import type { ISize } from "@satd/viewport";

import { EPieceKind, EPieceSetting, toChannels } from "@satd/model";
import { fitPiece } from "@satd/piece";
import { isPiece } from "@satd/prefab";
import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";



/**
 * @description
 * How far the shapes of two screens can be apart for nobody to see it on a round corner, as a part of them
 */
const SAME_SHAPE = 0.02;

/**
 * @description
 * What the step is called that makes something ready-made for the target screen
 */
const FIT_LABEL = "Fit to the screen";

/**
 * @description
 * Tell how round the corners are of something ready-made
 *
 * @param piece - What its group says
 * @returns How high they are, or 0 where it has none
 */
function getCorner(piece: IPiece): number {
  return Number(piece.values[EPieceSetting.CORNER] ?? 0);
}

/**
 * @description
 * Check if something of what is ready-made is made for a screen: round corners, dots, or lines that are as thick on every side
 *
 * @param piece - What its group says
 * @returns Whether it looks otherwise on a screen of another shape than it was made for
 */
function goesByScreen(piece: IPiece): boolean {
  switch (piece.kind) {
    case EPieceKind.FRAME:

    case EPieceKind.RADIAL:
      return true;

    case EPieceKind.BAR:
      return Number(piece.values[EPieceSetting.BORDER]) > 0;

    default:
      return getCorner(piece) > 0;
  }
}

/**
 * @description
 * List what is made for a screen of another shape than the target screen has
 *
 * @param pieces - The groups of what is ready-made
 * @param screen - The target screen
 * @returns Those whose corners are not round there, or whose lines are not as thick on every side
 */
export function listUnfit(pieces: ReadonlyArray<TPieceGroup>, screen: ISize): ReadonlyArray<TPieceGroup> {
  const shape = screen.width / screen.height;

  return pieces.filter(({ piece }) => goesByScreen(piece) && Math.abs(piece.screen.width / piece.screen.height / shape - 1) > SAME_SHAPE);
}

/**
 * @description
 * Make all that is ready-made and selected for the target screen, as one step: its corners are round there, and its lines as thick on every side
 */
export function fitSelected(): void {
  const { change, selectedGroups } = useDocumentStore.getState();
  const { screen: { height, width } } = useViewStore.getState();
  const meant = new Set(selectedGroups);

  change(FIT_LABEL, document => ({
    ...document,
    groups: document.groups.map(group => isPiece(group) && meant.has(group.id) ? { ...group, piece: fitPiece({ ...group.piece, screen: { width, height } }) } : group),
  }));
}

/**
 * @description
 * Check if a color can be seen through and can be seen
 *
 * @param piece - What the group of something ready-made says
 * @param key - The setting that is the color
 * @returns Whether what lies over one another in it shows
 */
function isClear(piece: IPiece, key: keyof IPiece["values"]): boolean {
  const { alpha } = toChannels(Number(piece.values[key] ?? 0));

  return alpha > 0 && alpha < 255;
}

/**
 * @description
 * Tell what a color that can be seen through does to things that are ready-made: a round corner is a whole disc, and so is every step of a smooth ring.
 *
 * @param pieces - Their groups
 * @returns What to say of it, or null where nothing of them lies over anything of the same color
 */
export function explainClear(pieces: ReadonlyArray<TPieceGroup>): string | null {
  if (pieces.some(({ piece }) => getCorner(piece) > 0 && (isClear(piece, EPieceSetting.COLOR) || isClear(piece, EPieceSetting.BAR_COLOR)))) {
    return "See-through, its parts show where they lie over each other. With corner 0 none do.";
  }

  return pieces.some(({ piece }) => piece.kind === EPieceKind.RADIAL && typeof piece.values[EPieceSetting.DOTS] === "string" && (isClear(piece, EPieceSetting.COLOR) || isClear(piece, EPieceSetting.BACKGROUND)))
    ? "See-through, the steps of a smooth ring show where they lie over each other. With dots none do."
    : null;
}
