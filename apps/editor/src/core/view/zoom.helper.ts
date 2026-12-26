import type { TNullable } from "@eoussama/core";

import { toPlainNumber } from "../character/plain.helper.ts";



/**
 * @description
 * Write a zoom the way people read one, as a percentage in whole numbers: 1 is "100%"
 *
 * @param zoom - The zoom, where 1 shows a world unit as one screen pixel
 * @returns The zoom as a percentage
 */
export function formatZoom(zoom: number): string {
  return `${Math.round(zoom * 100)}%`;
}

/**
 * @description
 * Read a zoom from what was typed for one: a percentage, with or without its sign, as in "150", "150%" or "12.5 %".
 * A comma is read as the decimal point it is on many keyboards.
 *
 * @param text - What was typed
 * @returns The zoom, where 1 is 100%, or null when what was typed is not a percentage above zero
 */
export function parseZoom(text: string): TNullable<number> {
  const match = /^(\d+(?:[.,]\d+)?|[.,]\d+)\s*%?$/.exec(toPlainNumber(text).trim());
  const percent = Number(match?.[1]?.replace(",", ".") ?? Number.NaN);

  return Number.isFinite(percent) && percent > 0 ? percent / 100 : null;
}
