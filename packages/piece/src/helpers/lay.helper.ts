import type { IPieceShape, ITextDraw, IVector2, TPieceKind } from "@satd/model";

import type { IRecipe, TPieceLetters } from "../types/index.ts";

import { createPieceValues, EPieceKind, PIECE_VERSION, toFloat32 } from "@satd/model";
import { FIRST_RECIPE } from "./first.helper.ts";



/**
 * @description
 * The recipes of every version there ever was, the first one first. Each is used for as long as something is there that was made with it.
 */
const RECIPES: ReadonlyArray<IRecipe> = [FIRST_RECIPE];

/**
 * @description
 * How large each kind is that is put on a screen without being drawn, in canvas units. A ring is as high as this says, and as wide as that looks.
 */
const USUAL_SIZES: Readonly<Record<TPieceKind, IVector2>> = {
  [EPieceKind.PANEL]: { x: 160, y: 100 },
  [EPieceKind.BUTTON]: { x: 80, y: 24 },
  [EPieceKind.FRAME]: { x: 120, y: 80 },
  [EPieceKind.GRADIENT]: { x: 120, y: 80 },
  [EPieceKind.BAR]: { x: 120, y: 10 },
  [EPieceKind.RADIAL]: { x: 640, y: 64 },
  [EPieceKind.WINDOW]: { x: 200, y: 140 },
};

/**
 * @description
 * Find the recipe something was made with
 *
 * @param shape - What it is laid out from
 * @returns The recipe of that version, or the newest where there is no such version
 */
function findRecipe(shape: Pick<IPieceShape, "version">): IRecipe {
  return RECIPES[shape.version - 1] ?? RECIPES.at(-1) ?? FIRST_RECIPE;
}

/**
 * @description
 * Lay something ready-made out
 *
 * @param shape - What it is laid out from
 * @param letters - How the letters of its text look, where those were changed: their middle is where it was, however large they are
 * @returns Its TextDraws, in the order they are drawn. Each has the part it is as its id and as its name, and is in no group.
 */
export function layPiece(shape: IPieceShape, letters?: Partial<TPieceLetters>): ReadonlyArray<ITextDraw> {
  return findRecipe(shape).lay(shape, letters);
}

/**
 * @description
 * Give something ready-made the frame that shows: what cannot be of every shape takes as much of the one it has as fits, in the middle
 *
 * @param shape - What it is laid out from
 * @returns The same with that frame, which is the very one that was given where nothing changes
 */
export function fitPiece<T extends IPieceShape>(shape: T): T {
  const { place, size } = findRecipe(shape).fit(shape);

  return place === shape.place && size === shape.size ? shape : { ...shape, place, size };
}

/**
 * @description
 * Tell how large something ready-made is that is put on a screen without being drawn
 *
 * @param kind - What it is
 * @param screen - The screen it is made for, in pixels
 * @returns Its size, in canvas units
 */
export function getUsualSize(kind: TPieceKind, screen: IPieceShape["screen"]): IVector2 {
  const size = USUAL_SIZES[kind];

  return fitPiece({ kind, version: PIECE_VERSION, place: { x: 0, y: 0 }, size, screen, values: {} }).size;
}

/**
 * @description
 * Make something ready-made as it starts
 *
 * @param kind - What it is
 * @param place - Where its frame starts, in canvas units
 * @param size - How large its frame is, in canvas units
 * @param screen - The screen it is made for, in pixels
 * @returns What it is laid out from
 */
export function createPiece(kind: TPieceKind, place: IVector2, size: IVector2, screen: IPieceShape["screen"]): IPieceShape {
  const hold = ({ x, y }: IVector2): IVector2 => ({ x: toFloat32(x), y: toFloat32(y) });

  return fitPiece({ kind, version: PIECE_VERSION, place: hold(place), size: hold(size), screen: { width: screen.width, height: screen.height }, values: createPieceValues(kind) });
}
