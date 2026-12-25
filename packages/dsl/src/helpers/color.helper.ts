import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import { COLOR_NAMES } from "../consts/index.ts";



/**
 * @description
 * The largest color: every channel full
 */
const LAST_COLOR = 0xFFFFFFFF;

/**
 * @description
 * Check if a number is a color a sheet can hold: a whole number from 0 to 0xFFFFFFFF
 *
 * @param value - The number to check
 * @returns True if the number is a color, false otherwise
 */
export function isSheetColor(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= LAST_COLOR;
}

/**
 * @description
 * Read a color from the way a sheet writes one in digits: a hash and 3, 4, 6 or 8 hexadecimal digits,
 * or 0x and 8 of them, as Pawn writes it. Three and four digits are each doubled, as CSS reads them,
 * and a color with no alpha is opaque. A color after 0x has all eight digits, because Pawn reads 0xFF0000
 * as 0x00FF0000, which is not the red it looks like.
 * See "Colors" in docs/dsl.md.
 *
 * @param text - The color as written
 * @returns The color, or null if the text is not one
 */
export function parseSheetColor(text: string): TNullable<TColor> {
  const digits = /^(?:#(?<short>[\da-f]{3,4})|#(?<long>[\da-f]{6})|(?:#|0x)(?<whole>[\da-f]{8}))$/i.exec(text)?.groups;

  if (digits === undefined || text.startsWith("0X")) {
    return null;
  }

  const doubled = Array.from(digits.short ?? "", digit => `${digit}${digit}`).join("");
  const whole = digits.whole ?? `${doubled}${digits.long ?? ""}`.padEnd(8, "f");

  return Number.parseInt(whole, 16);
}

/**
 * @description
 * Write a color the way a printed sheet does: a hash and eight hexadecimal digits in upper case,
 * which are digit for digit what Pawn writes after 0x
 *
 * @param color - The color to write
 * @returns The color as a sheet writes it
 */
export function formatSheetColor(color: TColor): string {
  return `#${color.toString(16).toUpperCase().padStart(8, "0")}`;
}

/**
 * @description
 * Find the color a name stands for.
 * A name is in lower case, and it is CSS's color, not the game's.
 *
 * @param name - The name
 * @returns The color, or null if no color has that name
 */
export function findColorName(name: string): TNullable<TColor> {
  return Object.hasOwn(COLOR_NAMES, name) ? COLOR_NAMES[name] ?? null : null;
}
