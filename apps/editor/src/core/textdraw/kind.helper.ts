import type { ITextDraw } from "@satd/model";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { isPreviewFont, isSpriteFont, isTextFont } from "@satd/model";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { toSentText } from "./sent.helper.ts";



/**
 * @description
 * Check if a text draws nothing but blanks: underscores, on one line or on several, which is how a script asks
 * for a box alone (docs/rendering/box.md). A text that is empty or has nothing but spaces is one too, since it is written as an underscore.
 *
 * @param text - The text, as it was typed
 * @returns True if what is written of the text has an underscore and nothing else but underscores and new lines, false otherwise
 */
export function isBlankText(text: string): boolean {
  const sent = toSentText(text);

  return sent.includes("_") && /^(?:_|~n~)+$/.test(sent);
}

/**
 * @description
 * Check if a text shows nothing to read: it has nothing but blanks, or its letters have no width.
 * Scripts write a box alone both ways, the second with any word in it and a letter size of 0 across.
 *
 * @param textdraw - The text
 * @returns True if the game draws no letter of it that shows, whatever its text says, false otherwise
 */
export function hasNothingToRead(textdraw: ITextDraw): boolean {
  return textdraw.letterSize.x === 0 || isBlankText(textdraw.text);
}

/**
 * @description
 * Check if a text says something and shows none of it: its letters have no width. A box has such letters, and shows nothing of what is typed into it.
 *
 * @param textdraw - The TextDraw
 * @returns True if it is a text with something to read and nothing of that shows, false otherwise
 */
export function hasUnseenText(textdraw: ITextDraw): boolean {
  return isTextFont(textdraw.font) && textdraw.letterSize.x === 0 && !isBlankText(textdraw.text);
}

/**
 * @description
 * Tell the kind of a TextDraw, as a scripter thinks of it. The font tells a sprite and a model preview from text,
 * and text is a box when its box is on and it has nothing to read.
 *
 * @param textdraw - The TextDraw
 * @returns Its kind
 */
export function getTextDrawKind(textdraw: ITextDraw): TTextDrawKind {
  if (isSpriteFont(textdraw.font)) {
    return ETextDrawKind.SPRITE;
  }

  if (isPreviewFont(textdraw.font)) {
    return ETextDrawKind.PREVIEW;
  }

  return textdraw.useBox && hasNothingToRead(textdraw) ? ETextDrawKind.BOX : ETextDrawKind.TEXT;
}
