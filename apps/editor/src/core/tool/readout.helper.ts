import type { ITextDraw, IVector2 } from "@satd/model";
import type { ISize } from "@satd/viewport";

import { isTextFont } from "@satd/model";
import { getTextSizeMeaning } from "../properties/meaning.helper.ts";
import { formatNumber, formatSize } from "../properties/number.helper.ts";



/**
 * @description
 * What stands between two numbers of a readout that are not about the same thing
 */
const APART = "   ";

/**
 * @description
 * How many decimals a size in canvas units is worth telling
 */
const SIZE_DECIMALS = 2;

/**
 * @description
 * Write a distance with its sign, so that it reads as one and not as a place
 *
 * @param value - The distance, in canvas units
 * @returns The distance, such as "+12" or "-3.5"
 */
function formatDistance(value: number): string {
  return value > 0 ? `+${formatNumber(value)}` : formatNumber(value);
}

/**
 * @description
 * Tell where a move takes what it moves: the position of the one TextDraw, or how far several of them went
 *
 * @param lead - The TextDraw the pointer took hold of, where it is now
 * @param offset - How far everything went, in canvas units
 * @param count - How many TextDraws are moved
 * @returns What to say of it
 */
export function describeMove(lead: ITextDraw, offset: IVector2, count: number): string {
  return count === 1
    ? `X ${formatNumber(lead.position.x)}  Y ${formatNumber(lead.position.y)}`
    : `X ${formatDistance(offset.x)}  Y ${formatDistance(offset.y)}`;
}

/**
 * @description
 * Tell the numbers a resize changes, each under the name the properties have for it: the width and the height of a picture,
 * and of a text the letter size and where its lines wrap. A position that moves along with an edge is told in the properties alone.
 *
 * @param before - The TextDraw, as it was before the drag
 * @param after - The TextDraw as it is now
 * @returns What to say of it, or an empty text when none of them changed
 */
export function describeResize(before: ITextDraw, after: ITextDraw): string {
  const { letterSize, textSize } = after;

  if (!isTextFont(after.font)) {
    return `${formatNumber(textSize.x)} × ${formatNumber(textSize.y)}`;
  }

  const meaning = getTextSizeMeaning(after);
  const parts = [
    letterSize.x !== before.letterSize.x || letterSize.y !== before.letterSize.y ? `Letters ${formatNumber(letterSize.x)} × ${formatNumber(letterSize.y)}` : "",
    textSize.x === before.textSize.x ? "" : `${meaning.x.label} ${formatNumber(textSize.x)}`,
    textSize.y === before.textSize.y ? "" : `${meaning.y.label} ${formatNumber(textSize.y)}`,
  ];

  return parts.filter(part => part !== "").join(APART) || `X ${formatNumber(after.position.x)}  Y ${formatNumber(after.position.y)}`;
}

/**
 * @description
 * Tell how large several TextDraws are together as they are scaled: the rectangle around what the game draws of them
 *
 * @param rect - The rectangle, in canvas units
 * @returns What to say of it, as the status bar says it
 */
export function describeScale(rect: ISize): string {
  return formatSize(rect.width, rect.height, SIZE_DECIMALS);
}
