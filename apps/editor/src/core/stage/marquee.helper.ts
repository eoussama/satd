import type { ITextDraw } from "@satd/model";
import type { IPoint, IRect } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";

import { isTouching } from "../move/snapping.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * A TextDraw a marquee can select, and where it is
 */
export interface IMarqueeTarget {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * Its rectangle, in world units
   */
  readonly rect: IRect;
}

/**
 * @description
 * Make the rectangle between two places, whichever way the pointer went from one to the other
 *
 * @param from - Where the pointer went down
 * @param to - Where it is now
 * @returns The rectangle, the right way around
 */
export function toMarquee(from: IPoint, to: IPoint): IRect {
  return { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y) };
}

/**
 * @description
 * List what a marquee can select, once for a whole drag: every TextDraw the pointer finds on the canvas, with its rectangle
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param layout - The layout of the document on the target screen
 * @param isSkipped - Tells of a TextDraw the pointer does not find, by its id, such as one that is hidden or locked
 * @returns The TextDraws, in the order of the document
 */
export function toMarqueeTargets(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout, isSkipped: (id: string) => boolean): Array<IMarqueeTarget> {
  return textdraws.filter(textdraw => !isSkipped(textdraw.id)).map(textdraw => ({ id: textdraw.id, rect: getTextDrawBounds(textdraw, layout) }));
}

/**
 * @description
 * Check if a rectangle lies in another whole, their edges included
 *
 * @param inner - The rectangle that may lie in the other
 * @param outer - The other
 * @returns True if nothing of it sticks out, false otherwise
 */
function isEnclosed(inner: IRect, outer: IRect): boolean {
  return inner.x >= outer.x
    && inner.y >= outer.y
    && inner.x + inner.width <= outer.x + outer.width
    && inner.y + inner.height <= outer.y + outer.height;
}

/**
 * @description
 * Find what a marquee selects: what it touches, or only what it encloses whole when asked
 *
 * @param targets - What it can select
 * @param marquee - Its rectangle, in world units
 * @param encloses - Whether a TextDraw has to lie in it whole
 * @returns The ids of the TextDraws, in the order of the document
 */
export function findInMarquee(targets: ReadonlyArray<IMarqueeTarget>, marquee: IRect, encloses: boolean): Array<string> {
  return targets.filter(({ rect }) => encloses ? isEnclosed(rect, marquee) : isTouching(rect, marquee)).map(target => target.id);
}
