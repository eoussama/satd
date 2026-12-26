import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import { COLOR_NAMES } from "@satd/dsl";

import { readColor } from "../color/color.helper.ts";
import { parseNumber } from "../properties/number.helper.ts";



/**
 * @description
 * What is typed to turn something on, and to turn it off
 */
const SWITCHES: Readonly<Record<string, boolean>> = { on: true, yes: true, true: true, off: false, no: false, false: false };

/**
 * @description
 * What stands between two numbers: a space, a comma with a space after it, or a sign of multiplication, as in 1920x1080
 */
const BETWEEN = /\s*[x×*;]\s*|,\s+|\s+/i;

/**
 * @description
 * What can be written after a number and says nothing the editor does not know
 */
const UNIT = /\s*(?:%|°|px|units?)$/i;

/**
 * @description
 * Read as many numbers as there are to be from what is typed, such as "320", "0.3 1.5", "1920x1080" or "150%".
 * A comma within a number is the decimal point it is on many keyboards, unless it can only be what stands between two.
 *
 * @param text - What is typed
 * @param count - How many numbers there are to be
 * @returns The numbers, or null when it is not just as many
 */
export function readNumbers(text: string, count: number): TNullable<Array<number>> {
  const trimmed = text.trim().replace(UNIT, "");
  const parts = trimmed.split(BETWEEN);
  const commas = trimmed.split(",");
  const written = parts.length === 1 && count > 1 && commas.length === count ? commas : parts;
  const numbers = written.map(part => parseNumber(part.replace(UNIT, ""))).filter(number => number !== null);

  return written.length === count && numbers.length === count ? numbers : null;
}

/**
 * @description
 * Read whether something is to be on from what is typed
 *
 * @param text - What is typed
 * @returns True for on, false for off, or null when it says neither
 */
export function readSwitch(text: string): TNullable<boolean> {
  const word = text.trim().toLowerCase();

  return Object.hasOwn(SWITCHES, word) ? SWITCHES[word] ?? null : null;
}

/**
 * @description
 * Read a color from what is typed: any way a color is typed in a field of the editor, or the name it has in the text of a document
 *
 * @param text - What is typed
 * @returns The color, or null when it is none
 */
export function readMenuColor(text: string): TNullable<TColor> {
  const name = text.trim().toLowerCase().replace(/[\s-]+/g, "");
  const [, color] = readColor(text);

  return Object.hasOwn(COLOR_NAMES, name) ? COLOR_NAMES[name] ?? null : color;
}

/**
 * @description
 * Check if what is typed can only be a color: hexadecimal digits after # or 0x
 *
 * @param text - What is typed
 * @returns True if it is written like one, false otherwise
 */
export function isWrittenColor(text: string): boolean {
  return /^\s*(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|0x(?:[\da-f]{6}|[\da-f]{8}))\s*$/i.test(text);
}
