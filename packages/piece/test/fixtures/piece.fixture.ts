import type { IPieceShape, ITextDraw, TPieceKind, TPieceValues } from "@satd/model";

import { toSpriteRectangle } from "@satd/layout";
import { isSpriteFont } from "@satd/model";
import { getPixelSpan } from "@satd/raster";

import { createPiece, DISC_SPRITE, FLAT_SPRITE, getUsualSize, layPiece } from "../../src/index.ts";



/**
 * @description
 * The screens everything is held to: the smallest there is, the usual shapes, one that is very wide and one that is very fine
 */
export const SCREENS: ReadonlyArray<IPieceShape["screen"]> = [
  { width: 640, height: 480 },
  { width: 1280, height: 720 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1080 },
  { width: 3840, height: 2160 },
];

/**
 * @description
 * The screen most is made for
 */
export const SCREEN = { width: 1920, height: 1080 };

/**
 * @description
 * What to make something ready-made with
 */
interface IPieceInit {

  /**
   * @description
   * What of its settings is not as it starts
   */
  readonly values?: TPieceValues;

  /**
   * @description
   * Where its frame starts, at 100, 103 unless given
   */
  readonly at?: readonly [x: number, y: number];

  /**
   * @description
   * How large its frame is, as large as it is put without being drawn unless given
   */
  readonly size?: readonly [width: number, height: number];

  /**
   * @description
   * The screen it is made for, 1920 by 1080 unless given
   */
  readonly screen?: IPieceShape["screen"];
}

/**
 * @description
 * Make something ready-made
 *
 * @param kind - What it is
 * @param init - How it is made
 * @returns What it is laid out from
 */
export function toShape(kind: TPieceKind, init: IPieceInit = {}): IPieceShape {
  const { at: [x, y] = [100, 103], screen = SCREEN, values = {} } = init;
  const usual = getUsualSize(kind, screen);
  const [width, height] = init.size ?? [usual.x, usual.y];
  const shape = createPiece(kind, { x, y }, { x: width, y: height }, screen);

  return { ...shape, values: { ...shape.values, ...values } };
}

/**
 * @description
 * Lay something ready-made out
 *
 * @param kind - What it is
 * @param init - How it is made
 * @returns Its TextDraws
 */
export function lay(kind: TPieceKind, init: IPieceInit = {}): ReadonlyArray<ITextDraw> {
  return layPiece(toShape(kind, init));
}

/**
 * @description
 * Find a part
 *
 * @param parts - The TextDraws of something ready-made
 * @param name - Which part
 * @returns The TextDraw
 */
export function find(parts: ReadonlyArray<ITextDraw>, name: string): ITextDraw {
  const part = parts.find(({ id }) => id === name);

  if (part === undefined) {
    throw new Error(`There is no ${name} among ${parts.map(({ id }) => id).join(", ")}`);
  }

  return part;
}

/**
 * @description
 * Which pixels of a screen a rectangle fills
 */
export interface IPixels {

  /**
   * @description
   * The first column it fills, and the first one after
   */
  readonly columns: Readonly<Record<"end" | "start", number>>;

  /**
   * @description
   * The first row it fills, and the first one after
   */
  readonly rows: Readonly<Record<"end" | "start", number>>;
}

/**
 * @description
 * Tell which pixels a plain rectangle fills, by the rules of the game
 *
 * @param textdraw - The rectangle
 * @param screen - The screen
 * @returns The pixels
 */
export function toPixels(textdraw: ITextDraw, screen: IPieceShape["screen"]): IPixels {
  const { bottom, left, right, top } = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);

  return { columns: getPixelSpan(left, right, screen.width), rows: getPixelSpan(top, bottom, screen.height) };
}

/**
 * @description
 * How opaque a texel of a made-up disc is. It has the measures of the game's: 64 texels, the middle at 31.95, and an edge that goes
 * from solid to nothing between 20.7 and 21.9 texels from there.
 *
 * @param column - The column of the texel
 * @param row - Its row
 * @returns From 0 to 1
 */
function readTexel(column: number, row: number): number {
  const way = Math.hypot(column + 0.5 - 31.95, row + 0.5 - 31.95);

  return column < 0 || row < 0 || column > 63 || row > 63 ? 0 : Math.max(0, Math.min(1, (21.9 - way) / 1.2));
}

/**
 * @description
 * Tell how opaque a sprite is at a pixel, by the rules of the game
 *
 * @param textdraw - A plain rectangle or a disc
 * @param screen - The screen
 * @param column - The column of the pixel
 * @param row - Its row
 * @returns From 0 to 1, with the alpha of its color left out
 */
function readSprite(textdraw: ITextDraw, screen: IPieceShape["screen"], column: number, row: number): number {
  const { columns, rows } = toPixels(textdraw, screen);

  if (column < columns.start || column >= columns.end || row < rows.start || row >= rows.end) {
    return 0;
  }

  if (textdraw.text === FLAT_SPRITE) {
    return 1;
  }

  const { bottom, left, right, top } = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);
  const [x, y] = [(column - left) / (right - left) * 64 - 0.5, (row - top) / (bottom - top) * 64 - 0.5];
  const [first, second] = [Math.floor(x), Math.floor(y)];
  const [across, down] = [x - first, y - second];
  const mix = (at: number): number => readTexel(first, at) * (1 - across) + readTexel(first + 1, at) * across;

  return mix(second) * (1 - down) + mix(second + 1) * down;
}

/**
 * @description
 * Tell how much of a pixel is covered by the rectangles and the discs of something, drawn over one another
 *
 * @param parts - Its TextDraws
 * @param screen - The screen
 * @param column - The column of the pixel
 * @param row - Its row
 * @returns From 0 to 1
 */
export function readCover(parts: ReadonlyArray<ITextDraw>, screen: IPieceShape["screen"], column: number, row: number): number {
  return 1 - parts.filter(({ font }) => isSpriteFont(font)).reduce((left, part) => left * (1 - readSprite(part, screen, column, row)), 1);
}

/**
 * @description
 * Tell where what shows of a rectangle or a disc is, in canvas units
 *
 * @param textdraw - The rectangle or the disc
 * @returns Its edges
 */
export function toEdges(textdraw: ITextDraw): Readonly<Record<"bottom" | "left" | "right" | "top", number>> {
  const { position, text, textSize } = textdraw;
  const rim = text === DISC_SPRITE ? 1 / 6 : 0;

  return {
    left: position.x + textSize.x * rim,
    top: position.y + textSize.y * rim,
    right: position.x + textSize.x * (1 - rim),
    bottom: position.y + textSize.y * (1 - rim),
  };
}
