import type { ITextDraw } from "@satd/model";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { isPreviewFont, isSpriteFont } from "@satd/model";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";



/**
 * @description
 * Check if a text draws nothing but blanks: underscores, on one line or on several, which is how a script asks
 * for a box alone (docs/rendering/box.md). An empty text is not one: the game draws nothing of it, the box included.
 *
 * @param text - The text, as a script passes it
 * @returns True if the text has an underscore and nothing else but underscores and new lines, false otherwise
 */
export function isBlankText(text: string): boolean {
  return text.includes("_") && /^(?:_|~n~)+$/.test(text);
}

/**
 * @description
 * Tell the kind of a TextDraw, as a scripter thinks of it. The font tells a sprite and a model preview from text,
 * and text is a box when its box is on and it has nothing but blanks to show.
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

  return textdraw.useBox && isBlankText(textdraw.text) ? ETextDrawKind.BOX : ETextDrawKind.TEXT;
}
