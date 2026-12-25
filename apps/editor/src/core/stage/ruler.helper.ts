import type { IRulerScale } from "../types/ruler.type.ts";

import { RULER_LABEL_SPACING } from "../consts/stage.const.ts";



/**
 * @description
 * Tell how a ruler is divided, so that its numbers are round and never run into each other.
 * The numbered ticks are 1, 2 or 5 times a power of ten apart, the smallest of those that leaves RULER_LABEL_SPACING between them.
 * Between two of them are four ticks, or three where the step starts with a 2, so that every tick is on a round number too.
 *
 * @param pixelsPerUnit - How many CSS pixels a canvas unit takes along the ruler
 * @returns The step between the numbered ticks, how it is divided, and how many decimals its numbers take
 */
export function getRulerScale(pixelsPerUnit: number): IRulerScale {
  const least = RULER_LABEL_SPACING / pixelsPerUnit;
  const exponent = Math.floor(Math.log10(least));
  const lead = least / 10 ** exponent;
  const nice = lead <= 1 ? 1 : lead <= 2 ? 2 : lead <= 5 ? 5 : 10;
  const decimals = Math.max(0, -(nice === 10 ? exponent + 1 : exponent));

  return {
    // The step is rounded to its own decimals: 2 times a tenth is a hair over two tenths.
    step: Number((nice * 10 ** exponent).toFixed(decimals)),
    divisions: nice === 2 ? 4 : 5,
    decimals,
  };
}

/**
 * @description
 * Write the number of a tick of a ruler, with as many decimals as the step of the ruler has.
 * Zero has no sign, whichever side it was reached from.
 *
 * @param value - Where the tick is, in canvas units
 * @param decimals - How many decimals the numbers of the ruler take
 * @returns The number as the ruler shows it
 */
export function formatRulerValue(value: number, decimals: number): string {
  const text = value.toFixed(decimals);

  return Number(text) === 0 ? text.replace("-", "") : text;
}
