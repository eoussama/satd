import type { IFontData } from "@satd/fonts";
import type { ITextDraw, IVector2, TTextDrawInit } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA, EFontSheet } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont, EScope, isTextFont } from "@satd/model";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";



/**
 * @description
 * Font data with made-up widths, which are nothing like the game's, and nothing like the ones that stand in for them.
 * They differ from one glyph to the next, so that a text is as wide as its own letters make it.
 */
export const MADE_UP_FONT_DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 6), unproportional: 27, replacementSpace: 10 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 8), unproportional: 20, replacementSpace: 10 },
  ],
};

/**
 * @description
 * The widths a random case is laid out with
 */
export const FONT_DATA: ReadonlyArray<IFontData> = [MADE_UP_FONT_DATA, APPROXIMATE_FONT_DATA];

/**
 * @description
 * The screens a random case is laid out on
 */
export const SCREENS: ReadonlyArray<IScreen> = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 800, height: 600 },
  { width: 2560, height: 1080 },
  { width: 640, height: 480 },
  { width: 3840, height: 2160 },
];

/**
 * @description
 * What a random text is put together from: words that wrap, every kind of token, tildes that do not pair up,
 * blanks, and characters that are in no sheet or that the game treats in a way of their own
 */
const PARTS = ["word", "Hello", "a", "longerword", "~r~", "~g~", "~h~", "~w~", "~n~", "~n~", "~red~", "~nn~", " ", " ", " ", " ", "_", "~u~", "~k~~PED_FIREWEAPON~", "123", "!", "é", "~", "~~", "*", ","];

/**
 * @description
 * Make a source of numbers that look random and are the same each time, from a seed, so that a case that fails can be run again.
 * It is the generator known as mulberry32.
 *
 * @param seed - The seed, a whole number
 * @returns A function that gives the next number, from 0 up to 1 and never 1
 */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6D2B79F5) >>> 0;

    let mixed = Math.imul(state ^ (state >>> 15), state | 1);

    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * @description
 * Pick one of the items of a list
 *
 * @param random - The source of random numbers
 * @param items - The list, which holds at least one item
 * @returns The item
 */
export function pick<T>(random: () => number, items: ReadonlyArray<T>): T {
  const item = items[Math.floor(random() * items.length)];

  invariant(isDefined(item), "the list holds an item");

  return item;
}

/**
 * @description
 * Put a text together at random. Now and then it is one long enough to wrap many times, or empty.
 *
 * @param random - The source of random numbers
 * @returns The text
 */
export function randomText(random: () => number): string {
  return Array.from({ length: Math.floor(random() * (random() < 0.04 ? 220 : 14)) }, () => pick(random, PARTS)).join("");
}

/**
 * @description
 * Make a TextDraw of any kind, with whatever a layout reads of it picked at random, what no script would write among it.
 * It stands anywhere on the canvas or a little off it, on whole units or between them.
 *
 * @param random - The source of random numbers
 * @param id - Its id
 * @param init - What is not left to chance
 * @returns The TextDraw
 */
export function randomTextDraw(random: () => number, id: string, init: Partial<TTextDrawInit> = {}): ITextDraw {
  const place = { x: random() * 900 - 130, y: random() * 700 - 130 };
  const position = random() < 0.5 ? { x: Math.round(place.x), y: Math.round(place.y) } : place;
  const font = pick(random, [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN, EFont.SPRITE, EFont.PREVIEW]);

  return createTextDraw({
    id,
    name: id,
    font,
    text: font === EFont.SPRITE && random() < 0.8 ? pick(random, ["hud:radardisc", "ld_spac:white", "nothing"]) : randomText(random),
    scope: random() < 0.2 ? EScope.PLAYER : EScope.GLOBAL,
    position,
    letterSize: pick(random, [{ x: 0.1 + random() * 0.8, y: 0.3 + random() * 4 }, { x: random() - 0.5, y: random() - 0.5 }, { x: 0, y: 2 }, { x: 0.3, y: 1 }]),
    textSize: pick(random, [{ x: 1280, y: 1280 }, { x: position.x + random() * 300, y: random() * 300 }, { x: random() * 640, y: 0 }, { x: -20, y: -40 }]),
    alignment: pick(random, [EAlignment.LEFT, EAlignment.CENTER, EAlignment.RIGHT]),
    useBox: random() < 0.4,
    outline: pick(random, [0, 0, 0, 1, 2, 3, 255, 200]),
    shadow: pick(random, [0, 0, 1, 2, 254]),
    proportional: random() < 0.8,
    selectable: random() < 0.4,
    ...init,
  });
}

/**
 * @description
 * Move a TextDraw by some units, the way a drag on the canvas does: the edge the lines of a text wrap at goes along.
 * Now and then only the position goes, as a number that is typed for it has it, and the edge stays.
 *
 * @param random - The source of random numbers
 * @param textdraw - The TextDraw
 * @param by - How far it goes
 * @returns The TextDraw, where it is now
 */
export function moveTextDraw(random: () => number, textdraw: ITextDraw, by: IVector2): ITextDraw {
  const position = { x: Math.fround(textdraw.position.x + by.x), y: Math.fround(textdraw.position.y + by.y) };

  return isTextFont(textdraw.font) && random() < 0.7
    ? { ...textdraw, position, textSize: { x: Math.fround(textdraw.textSize.x + by.x), y: textdraw.textSize.y } }
    : { ...textdraw, position };
}

/**
 * @description
 * Pick the font buffer a text finds: an empty one, or one that holds text of a sheet, or of a font the game has no sheet for
 *
 * @param random - The source of random numbers
 * @returns The buffer
 */
export function randomFontBuffer(random: () => number): IFontBuffer {
  return random() < 0.3
    ? EMPTY_FONT_BUFFER
    : {
        used: Math.floor(random() * 130) * 4,
        sheet: pick(random, [EFontSheet.FONT1, EFontSheet.FONT1, EFontSheet.FONT2, EFontSheet.FONT2, EFont.SPRITE, EFont.PREVIEW]),
        endsOnCopy: random() < 0.3,
        emptiedOnCopy: random() < 0.3,
      };
}
