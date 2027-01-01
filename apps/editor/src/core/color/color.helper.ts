import type { TResult } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { IHsvColor } from "../types/color.type.ts";

import { t } from "@satd/language";
import { parseColor, toChannels, toColor } from "@satd/model";
import { toPlainText } from "../character/plain.helper.ts";



/**
 * @description
 * Check if a value that is not trusted is a color, as the model writes one: a whole number of 32 bits
 *
 * @param value - The value to check
 * @returns True if it is one, false otherwise
 */
export function isColor(value: unknown): value is TColor {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 0xFFFFFFFF;
}

/**
 * @description
 * Check if digits with nothing before them are a color as one is typed, and not a number: six of them, as every other tool shows a color,
 * or eight of which one is a letter, or whose first is a 0, which no number starts with.
 * Read as the number an older editor wrote, six digits would be a color with no red and next to no green, which hardly shows.
 *
 * @param text - The digits
 * @returns True if they are a color, false when they are a number or nothing of the kind
 */
export function isBareColor(text: string): boolean {
  return /^(?:[\da-f]{6}|0[\da-f]{7}|(?=\d*[a-f])[\da-f]{8})$/i.test(text);
}

/**
 * @description
 * Read a color from what is typed in a field. It is read by the model, which takes 0xRRGGBBAA as Pawn writes it
 * and a decimal number, signed or not. Before that, what the model would misread or refuse is put in its words:
 *
 * - six hexadecimal digits are a color without its alpha, which is then solid;
 * - a # is how a style sheet writes a color, with six or eight digits, or with three or four that each stand for two:
 *   #F00 is red, and no other count of digits after a # is a color;
 * - nothing at all before six or eight digits stands for 0x, unless eight of them are a decimal number.
 *
 * After 0x any other count of digits is the number Pawn reads, so 0xF00 is 0x00000F00.
 *
 * @param text - The text to read
 * @returns The color, or an error if the text is not one
 */
export function readColor(text: string): TResult<Error, TColor> {
  const trimmed = toPlainText(text).trim();
  const [, sign = "", written = ""] = /^(0x|#)?([\da-f]+)$/i.exec(trimmed) ?? [];
  const digits = sign === "#" && written.length < 6 ? written.replace(/./g, "$&$&") : written;
  const isWhole = digits.length === 6 || digits.length === 8;

  // What the model reads as it is: a decimal number, and 0x before any other count of digits than six.
  if (sign === "" ? !isBareColor(digits) : sign !== "#" && digits.length !== 6) {
    return parseColor(trimmed);
  }

  return isWhole ? parseColor(`0x${digits.padEnd(8, "F")}`) : [new Error(t("color.textIsNotAColor", { text })), null];
}

/**
 * @description
 * Write a color the way a style sheet takes one, to show it on the page
 *
 * @param color - The color to write
 * @returns The color as CSS, with its alpha
 */
export function toCssColor(color: TColor): string {
  const { red, green, blue, alpha } = toChannels(color);

  return `rgb(${red} ${green} ${blue} / ${Number((alpha / 255).toFixed(3))})`;
}

/**
 * @description
 * Tell how light a color is to the eye, which is what how much it stands out from another is told by. Its alpha does not count.
 *
 * @param color - The color
 * @returns From 0 for black to 1 for white
 */
export function getLuminance(color: TColor): number {
  const { red, green, blue } = toChannels(color);
  const [r = 0, g = 0, b = 0] = [red, green, blue].map(channel => channel / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

/**
 * @description
 * Take a color apart the way a picker shows it: its hue, how saturated and how bright it is, and its alpha.
 * A gray has no hue and black has no saturation either: both are told as 0.
 *
 * @param color - The color to take apart
 * @returns The hue, the saturation, the brightness and the alpha of the color
 */
export function toHsv(color: TColor): IHsvColor {
  const { red, green, blue, alpha } = toChannels(color);
  const max = Math.max(red, green, blue);
  const range = max - Math.min(red, green, blue);
  const sixth = range === 0
    ? 0
    : max === red
      ? ((green - blue) / range + 6) % 6
      : max === green
        ? (blue - red) / range + 2
        : (red - green) / range + 4;

  return { hue: sixth * 60, saturation: max === 0 ? 0 : range / max, value: max / 255, alpha };
}

/**
 * @description
 * Build a color from the way a picker shows it
 *
 * @param hsv - The hue, the saturation, the brightness and the alpha of the color
 * @returns The color, each channel rounded to a whole number
 */
export function fromHsv(hsv: IHsvColor): TColor {
  const { hue, saturation, value, alpha } = hsv;
  const sixth = ((hue % 360) + 360) % 360 / 60;
  const chroma = value * saturation;
  const middle = chroma * (1 - Math.abs(sixth % 2 - 1));
  const base = value - chroma;
  const [red = 0, green = 0, blue = 0] = [
    [chroma, middle, 0],
    [middle, chroma, 0],
    [0, chroma, middle],
    [0, middle, chroma],
    [middle, 0, chroma],
    [chroma, 0, middle],
  ][Math.floor(sixth)] ?? [];

  return toColor({ red: (red + base) * 255, green: (green + base) * 255, blue: (blue + base) * 255, alpha });
}
