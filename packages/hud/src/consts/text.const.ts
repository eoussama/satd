import type { IFontData } from "@satd/fonts";
import type { TTextDrawInit } from "@satd/model";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { EAlignment, EFont } from "@satd/model";



/**
 * @description
 * What every text of the HUD has, but for the ammunition, which is centered: it ends at the right, and has no box
 */
const HUD_TEXT = { alignment: EAlignment.RIGHT, useBox: false, shadow: 0, backgroundColor: 0x000000FF } as const;

/**
 * @description
 * The money, but for what it says
 */
export const MONEY_TEXTDRAW: TTextDrawInit = {
  ...HUD_TEXT,
  id: "hud:money",
  name: "money",
  position: { x: 608, y: 77 },
  letterSize: { x: 0.55, y: 2.2 },
  color: 0x36682CFF,
  outline: 2,
  font: EFont.PRICEDOWN,
  proportional: false,
};

/**
 * @description
 * The color of an amount of money below zero
 */
export const DEBT_COLOR = 0xB4191DFF;

/**
 * @description
 * The clock, but for the time it shows
 */
export const CLOCK_TEXTDRAW: TTextDrawInit = {
  ...MONEY_TEXTDRAW,
  id: "hud:clock",
  name: "clock",
  position: { x: 608, y: 22 },
  color: 0xE1E1E1FF,
};

/**
 * @description
 * The ammunition of the weapon in hand, but for its numbers. Its place is worked out from that of the picture of the weapon.
 */
export const AMMUNITION_TEXTDRAW: TTextDrawInit = {
  ...HUD_TEXT,
  id: "hud:ammunition",
  name: "ammunition",
  alignment: EAlignment.CENTER,
  letterSize: { x: 0.3, y: 1.4 },
  color: 0xACCBF1FF,
  outline: 1,
  font: EFont.SUBTITLES,
  proportional: true,
};

/**
 * @description
 * A star that is lit, the right one of the six. It is what font 0 draws for a closing bracket.
 */
export const LIT_STAR_TEXTDRAW: TTextDrawInit = {
  ...HUD_TEXT,
  id: "hud:star",
  name: "star",
  text: "]",
  position: { x: 611, y: 102 },
  letterSize: { x: 0.605, y: 2.42 },
  color: 0x906210FF,
  outline: 1,
  font: EFont.GOTHIC,
  proportional: true,
};

/**
 * @description
 * A star that is dark, the right one of the six: a little larger, black, and half see-through
 */
export const DARK_STAR_TEXTDRAW: TTextDrawInit = {
  ...LIT_STAR_TEXTDRAW,
  position: { x: 611, y: 100 },
  letterSize: { x: 0.726, y: 2.904 },
  color: 0x000000B2,
  outline: 0,
};

/**
 * @description
 * How many stars there are
 */
export const STAR_COUNT = 6;

/**
 * @description
 * How far a star stands from the next, in units
 */
export const STAR_STEP = 18;

/**
 * @description
 * How far down the clock starts, in units
 */
export const CLOCK_TOP = 22;

/**
 * @description
 * How far from the right edge of the screen the money and the clock end, and the right star, in units
 */
export const TEXT_RIGHTS = { text: 32, star: 29 } as const;

/**
 * @description
 * How much higher a dark star starts than a lit one, in units
 */
export const DARK_STAR_RISE = 2;

/**
 * @description
 * The slot of the closing bracket in the first table of widths, which a star takes its width from
 */
const STAR_SLOT = 61;

/**
 * @description
 * The stand-in font data for the texts of the HUD, for as long as the user's own is not known.
 * It is the general one but for two widths, which put the digits 12.1 units apart and the stars where the pictures of the game have them:
 * 20 for every letter of a text that is not proportional, and 33 for a star.
 */
export const HUD_FONT_DATA: IFontData = {
  tables: [
    { ...APPROXIMATE_FONT_DATA.tables[0], widths: APPROXIMATE_FONT_DATA.tables[0].widths.map((width, slot) => slot === STAR_SLOT ? 33 : width) },
    { ...APPROXIMATE_FONT_DATA.tables[1], unproportional: 20 },
  ],
};
