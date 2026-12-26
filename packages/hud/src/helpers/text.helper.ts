import type { IFontData } from "@satd/fonts";
import type { IScreen, TCommand } from "@satd/layout";

import type { IHudPlayer, IHudText } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { encodeText } from "@satd/fonts";
import { breakLines, paintPrints, printLine, toFontState } from "@satd/layout";
import { createTextDraw } from "@satd/model";
import { CLOCK_TEXTDRAW, CLOCK_TOP, DARK_STAR_RISE, DARK_STAR_TEXTDRAW, DEBT_COLOR, HUD_TOPS, LIT_STAR_TEXTDRAW, MONEY_TEXTDRAW, STAR_COUNT, STAR_STEP, TEXT_RIGHTS } from "../consts/index.ts";
import { fromRight, toPixelsAcross, toPixelsDown, toRaisedTop } from "./place.helper.ts";



/**
 * @description
 * Write an amount of money the way the game does: with zeros in front of it up to eight digits, or seven and a sign below zero
 *
 * @param amount - The amount
 * @returns What the HUD shows
 */
export function formatMoney(amount: number): string {
  return amount < 0 ? `-$${String(-amount).padStart(7, "0")}` : `$${String(amount).padStart(8, "0")}`;
}

/**
 * @description
 * Tell what the game prints for the money, and where
 *
 * @param screen - The screen
 * @param amount - The amount, which is red below zero
 * @returns The text
 */
export function createMoney(screen: IScreen, amount: number): IHudText {
  return {
    textdraw: createTextDraw({ ...MONEY_TEXTDRAW, text: formatMoney(amount), ...(amount < 0 ? { color: DEBT_COLOR } : {}) }),
    anchor: { x: fromRight(TEXT_RIGHTS.text, screen), y: toRaisedTop(HUD_TOPS.money, screen) },
  };
}

/**
 * @description
 * Tell what the game prints for the clock, and where
 *
 * @param screen - The screen
 * @param clock - The time of day
 * @returns The text
 */
export function createClock(screen: IScreen, clock: IHudPlayer["clock"]): IHudText {
  const text = [clock.hours, clock.minutes].map(value => String(value).padStart(2, "0")).join(":");

  return {
    textdraw: createTextDraw({ ...CLOCK_TEXTDRAW, text }),
    anchor: { x: fromRight(TEXT_RIGHTS.text, screen), y: toPixelsDown(CLOCK_TOP, screen) },
  };
}

/**
 * @description
 * Tell what the game prints for the wanted stars, and where. The lit ones fill from the right, and the dark ones take the places
 * that are left. A player who is not wanted has none, not even dark ones.
 *
 * @param screen - The screen
 * @param lit - How many stars are lit
 * @returns The text of each star, from the right one on
 */
export function createStars(screen: IScreen, lit: number): Array<IHudText> {
  const top = toRaisedTop(HUD_TOPS.stars, screen);

  return Array.from({ length: lit > 0 ? STAR_COUNT : 0 }, (_, index) => {
    const isLit = index < lit;
    const look = isLit ? LIT_STAR_TEXTDRAW : DARK_STAR_TEXTDRAW;

    return {
      textdraw: createTextDraw({ ...look, position: { x: 611 - index * STAR_STEP, y: look.position?.y ?? 0 } }),
      anchor: {
        x: fromRight(TEXT_RIGHTS.star, screen) - index * toPixelsAcross(STAR_STEP, screen),
        y: isLit ? top : top - toPixelsDown(DARK_STAR_RISE, screen),
      },
    };
  });
}

/**
 * @description
 * Lay a text of the HUD out the way the game prints it, glyph by glyph, with its outline.
 * See "The texts" in docs/rendering/hud.md.
 *
 * @param text - The text, with where it is printed
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @returns What the game paints for it, in the order it paints it
 */
export function layoutHudText(text: IHudText, data: IFontData, screen: IScreen): Array<TCommand> {
  const { anchor, textdraw } = text;
  const state = toFontState(textdraw, data, screen);

  if (!isDefined(state)) {
    return [];
  }

  const lines = breakLines(state, encodeText(textdraw.text).bytes, anchor);

  return paintPrints(lines.flatMap((line, index) => printLine(state, line, index)).map(print => ({ textdrawId: textdraw.id, sheet: state.sheet, print })));
}
