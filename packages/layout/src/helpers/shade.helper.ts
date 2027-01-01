import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { TTextColor } from "../enums/index.ts";
import type { ITextShade } from "../types/index.ts";

import { toChannels, withAlpha } from "@satd/model";

import { LIGHTER_TOKEN, TOKEN_COLORS } from "../consts/index.ts";
import { ETextColor, ETokenKind } from "../enums/index.ts";
import { applyToken } from "./token.helper.ts";



// The colors the tokens of a text can write, and no others: the game's seven, and what each comes to as it is made lighter again and again.
// A token leaves the alpha of a text alone, so none of this goes by it: each color here has a full one.
// See "Colors" in docs/rendering/tokens.md.

/**
 * @description
 * The alpha of a color that is solid
 */
const SOLID = 0xFF;

/**
 * @description
 * How many times as much another hue counts as another lightness where two colors are held against each other. A gray is nearer to white or to black
 * than to a green that is as light as it is, for whoever reads the text.
 */
const HUE_WEIGHT = 4;

/**
 * @description
 * What each lighter token counts for where a shade is looked for that looks like a color: of two that look alike it is the one with fewer tokens
 */
const LIGHTER_COST = 0.01;

/**
 * @description
 * What every color but black comes to once it was made lighter often enough
 */
const PURE_WHITE: TColor = 0xFFFFFFFF;

/**
 * @description
 * The token that makes a color lighter, as the game reads it
 */
const LIGHTER = { kind: ETokenKind.LIGHTER, letter: LIGHTER_TOKEN.charCodeAt(0), end: 3, color: null, button: null };

/**
 * @description
 * Make a color lighter, as the lighter token does
 *
 * @param color - The color
 * @returns The lighter one, which is the same for black and for pure white
 */
export function toLighter(color: TColor): TColor {
  return applyToken(color, LIGHTER);
}

/**
 * @description
 * Check if two colors are the same but for their alpha, which no token changes
 *
 * @param first - A color
 * @param second - Another
 * @returns True if their red, green and blue are the same, false otherwise
 */
export function isSameShade(first: TColor, second: TColor): boolean {
  return withAlpha(first, SOLID) === withAlpha(second, SOLID);
}

/**
 * @description
 * Tell the color a shade is drawn in
 *
 * @param shade - The shade
 * @returns The color, with a full alpha
 */
export function toShadeColor(shade: ITextShade): TColor {
  let color = TOKEN_COLORS[shade.color] ?? PURE_WHITE;

  for (let count = 0; count < shade.lighter; count++) {
    color = toLighter(color);
  }

  return color;
}

/**
 * @description
 * Write a shade as the tokens that give it
 *
 * @param shade - The shade
 * @returns The tokens, such as ~r~~h~
 */
export function writeShade(shade: ITextShade): string {
  return `~${shade.color}~${`~${LIGHTER_TOKEN}~`.repeat(shade.lighter)}`;
}

/**
 * @description
 * Make one of the game's colors lighter until it is no longer told from white. Black is never lighter, and pure white is the lighter shade of white alone.
 *
 * @param color - The color
 * @returns What it comes to, from the color itself on
 */
function lighten(color: TTextColor): ReadonlyArray<ITextShade> {
  const shades: Array<ITextShade> = [{ color, lighter: 0 }];
  let last = toShadeColor({ color, lighter: 0 });
  let next = toLighter(last);

  while (next !== last && (next !== PURE_WHITE || color === ETextColor.WHITE)) {
    shades.push({ color, lighter: shades.length });
    last = next;
    next = toLighter(last);
  }

  return shades;
}

/**
 * @description
 * Every shade there is, with the color it is drawn in. What takes fewer tokens comes first: the lightest green is the same color as a yellow.
 */
const SHADES: ReadonlyArray<readonly [shade: ITextShade, color: TColor]> = Object.values(ETextColor)
  .flatMap(color => lighten(color).map(shade => [shade, toShadeColor(shade)] as const))
  .sort(([first], [second]) => first.lighter - second.lighter);

/**
 * @description
 * Find the shade that is a color
 *
 * @param color - The color, of which the alpha does not count
 * @returns The shade, or null for a color no token can write
 */
export function findShade(color: TColor): TNullable<ITextShade> {
  return SHADES.find(([, other]) => isSameShade(color, other))?.[0] ?? null;
}

/**
 * @description
 * List the shades of one of the game's colors, from the color itself to the last one that is still told from white and is no shade of another color:
 * what green comes to in the end is a yellow. Each is what `findShade` finds for its color.
 *
 * @param color - The color
 * @returns The shades, from the darkest on
 */
export function listShades(color: TTextColor): ReadonlyArray<ITextShade> {
  return SHADES.flatMap(([shade, drawn]) => shade.color === color && findShade(drawn) === shade ? [shade] : []);
}

/**
 * @description
 * Take a channel of a color out of the curve screens have, to how much light it is
 *
 * @param channel - The red, the green or the blue of a color, from 0 to 255
 * @returns How much light it is, from 0 to 1
 */
function toLight(channel: number): number {
  const value = channel / 255;

  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/**
 * @description
 * Take a color into Oklab, a space made for this: two colors are as far from each other in it as they are to the eye.
 * The numbers are those its author gives for it, Björn Ottosson.
 *
 * @param color - The color
 * @returns How light it is, how green or red, and how blue or yellow
 */
function toOklab(color: TColor): readonly [lightness: number, greenRed: number, blueYellow: number] {
  const channels = toChannels(color);
  const [red, green, blue] = [toLight(channels.red), toLight(channels.green), toLight(channels.blue)];
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);

  return [
    0.2104542553 * long + 0.7936177850 * medium - 0.0040720468 * short,
    1.9779984951 * long - 2.4285922050 * medium + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * medium - 0.8086757660 * short,
  ];
}

/**
 * @description
 * Tell how far two colors are from each other to the eye, without their alpha: how much lighter one is, and how far its hue is from that of the other,
 * which counts for more
 *
 * @param first - A color
 * @param second - Another
 * @returns The distance, which is 0 for the same color and 1 from black to white
 */
export function getShadeDistance(first: TColor, second: TColor): number {
  const [lightness, greenRed, blueYellow] = toOklab(first);
  const other = toOklab(second);

  return Math.abs(lightness - other[0]) + HUE_WEIGHT * Math.hypot(greenRed - other[1], blueYellow - other[2]);
}

/**
 * @description
 * Find the shade that looks most like a color
 *
 * @param color - The color, of which the alpha does not count
 * @returns The shade, which is that very color where a token can write it
 */
export function findNearestShade(color: TColor): ITextShade {
  return findShade(color) ?? SHADES.map(([shade, other]) => ({ shade, distance: getShadeDistance(color, other) + shade.lighter * LIGHTER_COST }))
    .reduce((nearest, next) => next.distance < nearest.distance ? next : nearest)
    .shade;
}

/**
 * @description
 * Tell which shade of a color comes next for a part of a text: the next lighter one where it has one of them already, and the color itself
 * where it has none or has the last
 *
 * @param color - The color that is wanted
 * @param current - What the part has now, or null where it has several
 * @returns The shade
 */
export function getNextShade(color: TTextColor, current: TNullable<TColor>): ITextShade {
  const shades = listShades(color);
  const place = current === null ? -1 : shades.findIndex(shade => isSameShade(toShadeColor(shade), current));

  return shades[place + 1] ?? { color, lighter: 0 };
}
