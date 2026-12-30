import type { IScreen } from "@satd/layout";

import type { IInterfaceFont, ITextMeasure } from "../types/index.ts";

import { CHAT_FONTS, FONT_UNITS, HINTED_WIDTHS, KILLS_FONTS, LETTER_PAIRS, LETTER_WIDTHS, OTHER_WIDTH } from "../consts/index.ts";



/**
 * @description
 * How far each character moves the pen, in units of the font
 */
const WIDTHS = new Map(LETTER_WIDTHS.flatMap(([units, characters]) => Array.from(characters, character => [character, units] as const)));

/**
 * @description
 * How much nearer two letters stand, in units of the font, for the pairs that do
 */
const PAIRS = new Map(LETTER_PAIRS.flatMap(([units, pairs]) => pairs.map(pair => [pair, units] as const)));

/**
 * @description
 * Take the font of a list that goes by the width of the screen
 *
 * @param fonts - The fonts, the one for the widest screens first
 * @param screen - The screen
 * @returns The font
 */
function pickFont(fonts: ReadonlyArray<readonly [width: number, font: IInterfaceFont]>, screen: IScreen): IInterfaceFont {
  const [, font] = fonts.find(([width]) => screen.width >= width) ?? fonts.at(-1) ?? [];

  if (font === undefined) {
    throw new RangeError("There is no font to take");
  }

  return font;
}

/**
 * @description
 * Tell which font the client writes the chat in. It goes by the width of the screen, never by its height.
 *
 * @param screen - The screen
 * @returns The font
 */
export function getChatFont(screen: IScreen): IInterfaceFont {
  return pickFont(CHAT_FONTS, screen);
}

/**
 * @description
 * Tell which font the client writes the list of kills in, which goes by the width of the screen as well
 *
 * @param screen - The screen
 * @returns The font
 */
export function getKillsFont(screen: IScreen): IInterfaceFont {
  return pickFont(KILLS_FONTS, screen);
}

/**
 * @description
 * Tell how far a character moves the pen. Windows rounds that to whole pixels, and the hints of the font move it by one or two more.
 *
 * @param character - The character
 * @param font - The font
 * @returns How many pixels
 */
export function getAdvanceOf(character: string, font: IInterfaceFont): number {
  const units = WIDTHS.get(character) ?? OTHER_WIDTH;
  const [hinted] = HINTED_WIDTHS[font.size].find(([, characters]) => characters.includes(character)) ?? [0];

  return Math.floor(units * font.size / FONT_UNITS + 0.5) + hinted;
}

/**
 * @description
 * Find where each letter of a text stands in a font of the client's interface: every one on a whole pixel, with the pairs moved together
 * that the font has nearer, by what that comes to in whole pixels: cut in the chat, and rounded in the list of kills. See "The letters" in docs/rendering/hud.md.
 *
 * @param text - The text
 * @param font - The font
 * @returns Where the letters stand, and how wide the text is
 */
export function measureText(text: string, font: IInterfaceFont): ITextMeasure {
  const characters = Array.from(text);
  const toWhole = font.roundsPairs ? Math.round : Math.trunc;
  const pens: Array<number> = [];
  let width = 0;

  for (const [index, character] of characters.entries()) {
    pens.push(width);
    width += getAdvanceOf(character, font) + toWhole((PAIRS.get(`${character}${characters[index + 1] ?? ""}`) ?? 0) * font.size / FONT_UNITS);
  }

  return { pens, width };
}
