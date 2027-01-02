import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TTextFont } from "@satd/model";
import type { IPart, IReadPicture } from "@satd/picture";

import type { IArea, ICompared, IComparison, IGameSource, ILights, IReadScreen, ISize, IView, TThing } from "../../types/index.ts";
import type { TFindFont } from "./thing.helper.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH, createDocument } from "@satd/model";
import { ALIKE, CLEARLY } from "../../consts/index.ts";
import { paintScreen } from "../paint.helper.ts";
import { drawFrame, layTogether, makeSmaller } from "../picture.helper.ts";
import { placeAll, toSpot } from "../place.helper.ts";
import { cutLights, layLights, toLights } from "./lights.helper.ts";
import { lookAround } from "./seek.helper.ts";
import { compareFigure, comparePlain, compareText, listThings } from "./thing.helper.ts";



/*
 * How a screen is held against a picture of one.
 *
 * Only what the TextDraws cover counts, and not the world behind them. What a see-through panel looks like depends on that world, so the screen is painted twice:
 * over black and over white. Whatever lies behind, a pixel of the game is somewhere between the two, and where both are the same it is known for certain.
 * A pixel of the picture that is between them is right, and one that is not is off by how far it is from the nearer.
 *
 * A rectangle of one color is found by its four edges. Anything else on the screen is looked for around its place by the pattern of light and dark it makes there, which is what a text, an edge or an icon is seen by,
 * however light or dark the picture is as a whole. Where it is found a little beside, that is how far it has to be moved.
 */

/**
 * @description
 * How many pixels wide the pictures are at most while they are held against one another. A unit of the canvas is two of them then.
 */
const WIDTH = 1280;

/**
 * @description
 * How many texts may not be found in any size or font before no more are looked for so: the picture is of something else then
 */
const MOST_MISSED = 4;

/**
 * @description
 * What lies behind the screen where it is painted to be held against the picture: nothing but black, and nothing but white
 */
const BLACK: IReadPicture = { width: 1, height: 1, pixels: Uint8Array.of(0, 0, 0, 255) };
const WHITE: IReadPicture = { width: 1, height: 1, pixels: Uint8Array.of(255, 255, 255, 255) };

/**
 * @description
 * How the picture a screen is held against was taken
 */
interface IShot {

  /**
   * @description
   * How large the whole screen is the picture is of, in its pixels
   */
  readonly size: ISize;

  /**
   * @description
   * Which pixels of that screen are in the picture
   */
  readonly part: IPart;

  /**
   * @description
   * How many of them become one while the two are held against one another
   */
  readonly factor: number;
}

/**
 * @description
 * Tell which thing each pixel of a picture is of: the one that was drawn there last
 *
 * @param things - The things, in the order of drawing
 * @param shown - What of the canvas the picture is of
 * @param picture - How large it is
 * @returns Where the thing stands among them, for each pixel, and -1 where there is none
 */
function markOwners(things: ReadonlyArray<TThing>, shown: IArea, picture: ISize): Int32Array {
  const owners = new Int32Array(picture.width * picture.height).fill(-1);

  for (const [index, { area }] of things.entries()) {
    const { height, width, x, y } = toSpot(area, shown, picture, 0, 1) ?? { height: 0, width: 0, x: 0, y: 0 };

    for (let row = y; row < y + height; row++) {
      owners.fill(index, row * picture.width + x, row * picture.width + x + width);
    }
  }

  return owners;
}

/**
 * @description
 * Find another font a text is more like the picture in, than it is in its own
 *
 * @param view - The screen and the picture
 * @param shot - How the picture was taken
 * @param game - What the server draws with
 * @param textdraw - The text
 * @param spot - Where it is
 * @param best - How much like the picture it is in its own font
 * @returns A promise that settles with the font, or null where it is none
 */
async function findFont(view: IView, shot: IShot, game: IGameSource, textdraw: ITextDraw, spot: IPart, best: number): Promise<TNullable<TTextFont>> {
  const { factor, part, size } = shot;
  let [like, other]: [number, TNullable<TTextFont>] = [Math.max(best, ALIKE) + CLEARLY, null];

  for (const font of ([0, 1, 2, 3] as const).filter(one => one !== textdraw.font)) {
    const lone = createDocument({ name: "font", textdraws: [{ ...textdraw, font }] });
    const [placed] = placeAll(lone, game, size);
    const wide = (placed?.letters ? toSpot(placed.letters, view.shown, view.other, 2) : null) ?? spot;
    // No more is painted than what is looked at.
    const own = { x: part.x + wide.x * factor, y: part.y + wide.y * factor, width: wide.width * factor, height: wide.height * factor };
    const look = async (behind: IReadPicture): Promise<ILights> => toLights(makeSmaller(await paintScreen(lone, game, { ...size, behind, part: own }), factor));
    const [dark, light] = await Promise.all([look(BLACK), look(WHITE)]);
    const found = lookAround(layLights(dark, light, cutLights(view.lights.other, wide)), wide, view.lights.other);

    if (found !== null && found.best > like) {
      [like, other] = [found.best, font];
    }
  }

  return other;
}

/**
 * @description
 * Hold a screen against a picture of one, such as a screenshot it is to be rebuilt from. Only what its TextDraws cover counts.
 *
 * @param screen - The screen
 * @param reference - The picture
 * @param game - What the server draws with
 * @param shown - What of the canvas the picture is of, all of it unless given
 * @returns A promise that settles with how close the two are, what to change, and both beside one another
 */
export async function compareScreen(screen: IReadScreen, reference: IReadPicture, game: IGameSource, shown: IArea = { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT }): Promise<IComparison> {
  const { document } = screen;

  if (shown.x < 0 || shown.y < 0 || shown.x + shown.width > CANVAS_WIDTH || shown.y + shown.height > CANVAS_HEIGHT) {
    throw new Error(`The area goes past the screen, which is ${CANVAS_WIDTH} wide and ${CANVAS_HEIGHT} high whatever the size of the picture. Leave it out for a picture of the whole screen.`);
  }

  const factor = Math.max(1, Math.ceil(reference.width / WIDTH));
  const size = { width: Math.round(reference.width * CANVAS_WIDTH / shown.width), height: Math.round(reference.height * CANVAS_HEIGHT / shown.height) };
  const part = {
    x: Math.min(Math.round(shown.x * size.width / CANVAS_WIDTH), size.width - reference.width),
    y: Math.min(Math.round(shown.y * size.height / CANVAS_HEIGHT), size.height - reference.height),
    width: reference.width,
    height: reference.height,
  };
  const paint = async (behind?: IReadPicture): Promise<IReadPicture> => makeSmaller(await paintScreen(document, game, { ...size, behind, part }), factor);
  const [dark, light, other] = [await paint(BLACK), await paint(WHITE), makeSmaller(reference, factor)];
  const view: IView = {
    dark,
    light,
    other,
    lights: { dark: toLights(dark), light: toLights(light), other: toLights(other) },
    shown,
    perUnit: { x: other.width / shown.width, y: other.height / shown.height },
    isReal: game.folder !== null,
  };
  const things = listThings(document, placeAll(document, game, size));
  const owners = markOwners(things, shown, other);
  const compared: Array<ICompared> = [];
  let missed = 0;

  for (const [index, thing] of things.entries()) {
    const { area, name } = thing;
    const spot = toSpot(area, shown, other, thing.kind === "text" ? 2 : 4);
    const isOwn = (pixel: number): boolean => owners[pixel] === index;

    if (spot === null) {
      continue;
    }

    if (thing.kind === "text") {
      const search: TFindFont = async (...given) => findFont(view, { size, part, factor }, game, ...given);
      const { isMissed, ...judged } = await compareText(view, area, thing.text, spot, missed < MOST_MISSED ? search : null);

      missed += isMissed ? 1 : 0;
      compared.push({ name, area, ...judged });
    }
    else {
      compared.push({ name, area, ...thing.kind === "plain" ? comparePlain(view, area, spot, isOwn) : compareFigure(view, spot, isOwn) });
    }
  }

  // Of two things that are as far off the larger one counts more, and not as much more as it is larger.
  const weights = compared.map(({ area }) => Math.sqrt(Math.max(1, area.width * area.height)));
  const score = Math.round(100 * compared.reduce((sum, one, index) => sum + one.score * (weights[index] ?? 0), 0) / Math.max(1, weights.reduce((sum, weight) => sum + weight, 0)));
  const isStacked = other.width > other.height * 1.1;
  const own = await paint();
  const marked = { ...own, pixels: own.pixels.slice() };

  for (const { area, hints, score: one } of compared) {
    const spot = hints.length === 0 ? null : toSpot(area, shown, other, 3);

    if (spot !== null) {
      drawFrame(marked, spot, one < 0.5 ? [255, 60, 60] : [255, 190, 40]);
    }
  }

  return { score, compared: compared.toSorted((first, second) => first.score - second.score), picture: layTogether(other, marked, isStacked), isStacked };
}
