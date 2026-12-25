import type { TAlignment, TFont } from "@satd/model";

import { isTextSizePlace } from "@satd/model";



/**
 * @description
 * Check if the game reads the x of a text size as a place on the canvas, and not as a size.
 * It does for text that is aligned to the left, where lines wrap and the box ends at it, and for text that is
 * aligned to the right, where the click area is as wide as it is far from the position. For centered text,
 * for a sprite and for a model preview it is a size. A place moves with what it belongs to, and a size does not:
 * the origin of a group is added to the one and never to the other.
 * The rule is the model's, which tells it of any TextDraw. A sheet goes by it for its groups.
 * See "The three meanings of the text size" in docs/rendering/layout.md and "The rectangle" in
 * docs/rendering/selection.md.
 *
 * @param font - The font of the TextDraw
 * @param alignment - The side its text is aligned to
 * @returns True if the x of its text size is a place, false if it is a size
 */
export function isPlaceTextSize(font: TFont, alignment: TAlignment): boolean {
  return isTextSizePlace(font, alignment);
}
