import type { TNullable } from "@eoussama/core";
import type { IRectangle, ITextLayout } from "@satd/layout";
import type { IRect } from "@satd/viewport";



/**
 * @description
 * What a text takes on a screen, by what is drawn of it
 */
export interface ITextExtent {

  /**
   * @description
   * The rectangle around its box, its letters with their shadow or outline, and its buttons, in world units.
   * It is null when the game draws nothing of it.
   */
  readonly bounds: TNullable<IRect>;

  /**
   * @description
   * The rectangle around the letters and the buttons of each line, without their shadow or outline, from the top line down.
   * It is null for a line the game draws nothing of.
   */
  readonly lines: ReadonlyArray<TNullable<IRect>>;
}

/**
 * @description
 * What each text was found to take, kept for as long as its layout is: it is asked for with every move of the pointer
 */
const extents = new WeakMap<ITextLayout, ITextExtent>();

/**
 * @description
 * Tell a rectangle of the layout that is the right way around as a corner and a size
 *
 * @param rectangle - The rectangle, by its four edges, in pixels of the screen, or null when there is none
 * @returns The same place, from its top left corner, in world units, or null when there is none or it lies past what a number holds
 */
function toExtentRect(rectangle: TNullable<IRectangle>): TNullable<IRect> {
  if (rectangle === null || rectangle.left === Infinity) {
    return null;
  }

  const { left, top, right, bottom } = rectangle;

  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * @description
 * Tell what a text takes on a screen, all of it and line by line, as the layout package works it out:
 * a letter counts as wide as it is, and not as wide as the cell it is cut from
 *
 * @param layout - Where the game puts the text
 * @returns What the text takes
 */
export function getTextExtent(layout: ITextLayout): ITextExtent {
  const known = extents.get(layout);

  if (known !== undefined) {
    return known;
  }

  const { bounds, lines } = layout.extent;
  const extent = { bounds: toExtentRect(bounds), lines: lines.map(toExtentRect) };

  extents.set(layout, extent);

  return extent;
}
