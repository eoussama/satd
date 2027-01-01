import type { ITextDraw, IVector2 } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";

import { t } from "@satd/language";
import { isTextFont } from "@satd/model";
import { getTextSizeMeaning } from "../properties/meaning.helper.ts";
import { formatNumber, formatSize } from "../properties/number.helper.ts";
import { hasRoom } from "../resize/frame.helper.ts";
import { describeSize } from "../view/size.helper.ts";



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
 * Tell where something is
 *
 * @param place - The place, in canvas units
 * @returns What to say of it
 */
export function describePlace(place: IVector2): string {
  return `X ${formatNumber(place.x)}  Y ${formatNumber(place.y)}`;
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
    ? describePlace(lead.position)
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
    letterSize.x !== before.letterSize.x || letterSize.y !== before.letterSize.y ? t("tool.readout.lettersXY", { x: formatNumber(letterSize.x), y: formatNumber(letterSize.y) }) : "",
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

/**
 * @description
 * Tell how large what is drawn is: a text by how wide its lines may be, since its letters say how high it is, and anything else by what is seen of it
 *
 * @param textdraw - The TextDraw, as it is drawn now
 * @param layout - The layout of the document on the target screen
 * @returns What to say of it, in canvas units, or an empty text for a text whose lines have no limit
 */
export function describeDrawn(textdraw: ITextDraw, layout: IScreenLayout): string {
  if (!isTextFont(textdraw.font) || textdraw.useBox) {
    return describeSize([textdraw], layout)?.units ?? "";
  }

  return hasRoom(textdraw) ? t("tool.sizeWide", { size: formatNumber(textdraw.textSize.x - textdraw.position.x) }) : "";
}
