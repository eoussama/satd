import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw, TTextFont } from "@satd/model";
import type { IPart } from "@satd/picture";

import type { IArea, ICompared, IFound, ILights, IPlaced, IView, TThing } from "../../types/index.ts";

import { isTextFont, toChannels } from "@satd/model";
import { ALIKE, ALIKE_ROUGH, CLEARLY, EXACT, ROUGH } from "../../consts/index.ts";
import { listSurfaces, shareArea } from "../place.helper.ts";
import { compareColors, isOffColor } from "./colors.helper.ts";
import { findEdges } from "./edge.helper.ts";
import { describeColor, describeEdges, describeInk, describeMove, describeSize } from "./hint.helper.ts";
import { cutView } from "./lights.helper.ts";
import { findFactors, lookAround } from "./seek.helper.ts";



/**
 * @description
 * How much more alike something has to be elsewhere for it to be said that it is there
 */
const BETTER = 0.04;

/**
 * @description
 * What share of the colors of something has to be right for it to count as the same, whatever is around it
 */
const SAME = 0.93;

/**
 * @description
 * How much alike a text and the picture are for nobody to doubt that it is the same, and how much for its color to be worth telling
 */
const SURE = 0.8;
const LIKELY = 0.7;

/**
 * @description
 * How far a pixel may be from the color of a text, of 255, to be one of its letters whole
 */
const WHOLE = 40;

/**
 * @description
 * What share of the colors of a rectangle is right at least where the picture has it, though nothing tells how it is off
 */
const HALF = 0.5;

/**
 * @description
 * What is said of something the picture does not have where it is
 */
const ELSEWHERE = "The picture shows something else there, or it is farther away than it was looked for.";

/**
 * @description
 * How close something is to what the picture has in its place, and what to change
 */
type TJudged = Pick<ICompared, "hints" | "score">;

/**
 * @description
 * Gets another font a text is more like the picture in, than it is in its own
 */
export type TFindFont = (textdraw: ITextDraw, spot: IPart, best: number) => Promise<TNullable<TTextFont>>;

/**
 * @description
 * List what is looked at by itself on a screen: what things are laid on, the texts, and the pictures
 *
 * @param document - The screen
 * @param placed - Its TextDraws with their places
 * @returns All of that, in the order of drawing. What comes ready-made is one thing, with its text another.
 */
export function listThings(document: IDocument, placed: ReadonlyArray<IPlaced>): ReadonlyArray<TThing> {
  const surfaces = listSurfaces(document, placed);
  const laid = new Set(surfaces.flatMap(({ parts }) => [...parts]));
  const plain = surfaces.map(({ area, name, order }) => [order, { kind: "plain", name, area }] as const);
  const others = placed.flatMap(({ bounds, letters, surface, textdraw }, order): Array<readonly [order: number, thing: TThing]> => {
    const { font, id, name } = textdraw;

    // A text is drawn after the box it has itself.
    if (letters !== null && isTextFont(font)) {
      return [[order + 0.5, { kind: "text", name, area: letters, text: textdraw }]];
    }

    // A bar, a frame or a gradient is nothing that other things are laid on. Each rectangle of it is looked at by itself.
    return bounds === null || laid.has(id) ? [] : [[order, { kind: surface === null ? "figure" : "plain", name, area: surface ?? bounds }]];
  });

  return [...plain, ...others].toSorted(([first], [second]) => first - second).map(([, thing]) => thing);
}

/**
 * @description
 * Hold a rectangle of one color against the picture: where its edges are, and which color it has
 *
 * @param view - The screen and the picture
 * @param area - Where the rectangle is, in units of the canvas
 * @param spot - The same in pixels
 * @param isOwn - Tells of a pixel whether nothing lies over the rectangle there
 * @returns How close it is, and what to change
 */
export function comparePlain(view: IView, area: IArea, spot: IPart, isOwn: (pixel: number) => boolean): TJudged {
  const { most, share: seen } = compareColors(view, spot, { x: 0, y: 0 }, isOwn);
  // Nothing is wrong with what lies whole under something else.
  const share = seen ?? 1;

  // An edge is known by how light the rectangle is beside it, so one of another color has none to go by.
  if (isOffColor(most)) {
    return { score: share, hints: [describeColor(most)] };
  }

  const edges = findEdges(view, area);
  const told = Object.values(edges).filter(by => by !== null);
  const pattern = told.length === 0 ? share : told.filter(by => Math.abs(by) < EXACT).length / told.length;

  const moved = describeEdges(area, edges);

  // One that is too thin to have a pixel of its color alone has no color to tell.
  return { score: pattern * 0.35 + share * 0.65, hints: moved.length === 0 && share < HALF ? [ELSEWHERE] : moved };
}

/**
 * @description
 * Tell how far something has to be moved to where it was found
 *
 * @param view - The screen and the picture
 * @param found - Where it was found
 * @param least - How little of it is not worth telling, in units of the canvas
 * @returns The sentence, or none
 */
function tellMove(view: IView, found: IFound, least: number): ReadonlyArray<string> {
  return describeMove(found.exactX / view.perUnit.x, found.exactY / view.perUnit.y, least);
}

/**
 * @description
 * Tell how much the pattern of something counts as right
 *
 * @param found - Where it was found, or null where it has no pattern
 * @param share - What share of its colors is right
 * @param isRight - Whether it is the same, and in its place
 * @returns From 0 to 1
 */
function ratePattern(found: TNullable<IFound>, share: number, isRight: boolean): number {
  return found === null || isRight ? share : Math.max(0, Math.min(1, (found.here - 0.1) / 0.8));
}

/**
 * @description
 * Hold a picture of the game or a model against the picture
 *
 * @param view - The screen and the picture
 * @param spot - Where it is
 * @param isOwn - Tells of a pixel whether nothing lies over it there
 * @returns How close it is, and what to change
 */
export function compareFigure(view: IView, spot: IPart, isOwn: (pixel: number) => boolean): TJudged {
  const found = lookAround(cutView(view, spot), spot, view.lights.other);
  const isThere = found !== null && found.best >= ALIKE;
  const isElsewhere = isThere && found.best > found.here + BETTER;
  const { most, share: seen } = compareColors(view, spot, isElsewhere ? found : { x: 0, y: 0 }, isOwn);
  const share = seen ?? 1;
  // What stands in for a picture of the game has the color of it, and nothing else that is right.
  const isRecolored = isThere && !isElsewhere && share < SAME && (view.isReal || isOffColor(most));

  return {
    score: ratePattern(found, share, isThere && share >= SAME && !isElsewhere) * 0.35 + share * 0.65,
    hints: [
      ...isElsewhere ? tellMove(view, found, EXACT) : [],
      ...!isThere && share < SAME ? [ELSEWHERE] : [],
      ...!isRecolored ? [] : isOffColor(most) ? [describeColor(most)] : ["It is there, but does not look the same: hold what it shows and its color against the picture."],
    ],
  };
}

/**
 * @description
 * Hold a text against the picture: where it is, how large its letters are, in which font and which color
 *
 * @param view - The screen and the picture
 * @param area - Where its letters are, in units of the canvas
 * @param text - The text
 * @param spot - The same in pixels
 * @param findFont - Gets another font it is more like the picture in, or null for it not to be looked for in any other size or font, which takes a while
 * @returns A promise that settles with how close it is, what to change, and whether the picture has nothing like it, in no size and no font
 */
export async function compareText(view: IView, area: IArea, text: ITextDraw, spot: IPart, findFont: TNullable<TFindFont>): Promise<TJudged & { readonly isMissed: boolean }> {
  const { dark, isReal, light, lights } = view;
  const own: ILights = cutView(view, spot);
  const around = lookAround(own, spot, lights.other);
  // Where it is light on dark here and dark on light there the same text is as unlike as can be, in its very place.
  const isTurned = around !== null && around.here <= -ALIKE && -around.here > around.best;
  const found = isTurned ? { here: -around.here, best: -around.here, x: 0, y: 0, exactX: 0, exactY: 0 } : around;
  const best = found?.best ?? 0;
  const isThere = found !== null && best >= (isReal ? ALIKE : ALIKE_ROUGH);
  const isElsewhere = isThere && best > found.here + BETTER;
  const isDoubtful = best < SURE;
  const search = isDoubtful ? findFont : null;
  const factors = search === null ? null : findFactors(own, spot, lights.other, Math.max(best, ALIKE) + CLEARLY);
  const font = search === null || factors !== null || !isReal ? null : await search(text, spot, best);
  const isOther = factors !== null || font !== null;
  const { alpha, blue, green, red } = toChannels(text.color);
  // The pixels count that are whole letters, which have its color, as far as nothing shines through it.
  const inks = [red, green, blue].map(channel => channel * alpha / 255);
  const isLetter = (pixel: number): boolean => inks.every((ink, index) => Math.abs((dark.pixels[pixel * 4 + index] ?? 0) - ink) < WHOLE && Math.abs((light.pixels[pixel * 4 + index] ?? 0) - ink - 255 + alpha) < WHOLE);
  const { most, share: seen } = compareColors(view, spot, isElsewhere ? found : { x: 0, y: 0 }, isLetter);
  // What is left of a text the picture ends in the middle of can be no more than a letter, which looks like nothing.
  const shown = shareArea(area, view.shown);
  const isCut = shown.width * shown.height * 2 < area.width * area.height;
  // Letters that are too thin to have a whole pixel are told by their pattern alone.
  const share = seen ?? (isThere || isCut ? 1 : 0);
  // Over a world with much in it the letters are the same, though what is around them is not.
  const isSame = isThere && share >= SAME;
  const isInked = isReal && best >= LIKELY && isOffColor(most);

  return {
    score: ratePattern(found, share, isSame && !isElsewhere) * 0.65 + share * 0.35,
    hints: [
      ...isElsewhere ? tellMove(view, found, isReal ? EXACT : ROUGH) : [],
      ...isInked ? [describeInk(most, text.color)] : [],
      ...isTurned && !isInked ? ["It is there, in another color: it is lighter than what is around it in one of the two, and darker in the other."] : [],
      ...factors === null ? [] : [describeSize(text.letterSize, factors)],
      ...font === null ? [] : [`It looks more like font: ${font}; in the picture.`],
      // What shines through a text is right in any color between two, which says nothing of whether the text is there.
      ...!isThere && !isOther && !isCut && (most === null || share < SAME) ? ["Nothing like it is there in the picture: another text, another size or another font, or it is farther away than it was looked for."] : [],
      ...isReal && isThere && !isTurned && !isSame && isDoubtful && !isOther ? ["It is there, but does not look the same: hold the words, the letter-size and the font against the picture."] : [],
    ],
    isMissed: !isThere && !isOther,
  };
}
