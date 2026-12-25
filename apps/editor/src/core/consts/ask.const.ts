import type { TAsk } from "../enums/ask.enum.ts";
import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";

import { EAsk } from "../enums/ask.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";



/**
 * @description
 * What the content of a TextDraw of each kind is changed with: what makes one what it is, and what is changed of it the most
 */
export const ASKS: Readonly<Record<TTextDrawKind, TAsk>> = {
  [ETextDrawKind.TEXT]: EAsk.TEXT,
  [ETextDrawKind.BOX]: EAsk.BOX_COLOR,
  [ETextDrawKind.SPRITE]: EAsk.SPRITE,
  [ETextDrawKind.PREVIEW]: EAsk.MODEL,
};

/**
 * @description
 * What a menu calls changing the content of a TextDraw of each kind
 */
export const ASK_TITLES: Readonly<Record<TTextDrawKind, string>> = {
  [ETextDrawKind.TEXT]: "Edit text",
  [ETextDrawKind.BOX]: "Change box color",
  [ETextDrawKind.SPRITE]: "Change sprite",
  [ETextDrawKind.PREVIEW]: "Change model",
};
