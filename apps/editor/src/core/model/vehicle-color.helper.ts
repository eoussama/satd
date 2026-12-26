import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import { VEHICLE_COLORS } from "@satd/catalog";
import { toChannels } from "@satd/model";
import { NO_VEHICLE_COLOR, PALETTE_COLUMNS, PALETTE_OFFSETS } from "../consts/vehicle.const.ts";



/**
 * @description
 * How far each arrow key and each of the keys that go to an end move through the palette
 */
const STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -PALETTE_COLUMNS,
  ArrowDown: PALETTE_COLUMNS,
  Home: -VEHICLE_COLORS.length,
  End: VEHICLE_COLORS.length,
};

/**
 * @description
 * Tell which color of the palette a number paints a vehicle with. The client takes a number as one byte,
 * so 300 paints what 44 does, and only -1 is none (docs/rendering/previews.md, "Vehicle colors").
 *
 * @param number - The number
 * @returns The number of the color in the palette, or null for -1
 */
export function toPaletteNumber(number: number): TNullable<number> {
  return number === NO_VEHICLE_COLOR ? null : number & 0xFF;
}

/**
 * @description
 * Find the color a number paints a vehicle with, in the table SA-MP and open.mp share
 *
 * @param number - The number
 * @returns The color, or null for -1, which is none
 */
export function getVehicleColor(number: number): TNullable<TColor> {
  const place = toPaletteNumber(number);

  return place === null ? null : VEHICLE_COLORS[place] ?? null;
}

/**
 * @description
 * How light a color is for black and white to stand out from it alike, as WCAG measures lightness: from 0 for black to 1 for white
 */
const MIDDLE_LUMINANCE = Math.sqrt(1.05 * 0.05) - 0.05;

/**
 * @description
 * Write a color the way the interface tells of it
 *
 * @param color - The color
 * @returns Its red, green and blue, such as #840410
 */
export function formatVehicleColor(color: TColor): string {
  return `#${color.toString(16).padStart(8, "0").slice(0, 6).toUpperCase()}`;
}

/**
 * @description
 * Tell whether black letters stand out more from a color than white ones. Whichever do stand out enough to be read on any color.
 *
 * @param color - The color the letters stand on
 * @returns True for a light color, false for a dark one
 */
export function isLightColor(color: TColor): boolean {
  const { red, green, blue } = toChannels(color);
  const [r = 0, g = 0, b = 0] = [red, green, blue].map(channel => channel / 255).map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);

  return r * 0.2126 + g * 0.7152 + b * 0.0722 > MIDDLE_LUMINANCE;
}

/**
 * @description
 * Tell which color of the palette a key goes to from another. An arrow goes to the next color its way and stops at the ends,
 * and Home and End go to the first and the last one.
 *
 * @param number - The number of the color it goes from, or -1 for none, from where every key goes to the first
 * @param key - The key
 * @returns The number of the color it goes to, or null for a key that does not move
 */
export function movePaletteColor(number: number, key: string): TNullable<number> {
  const step = STEPS[key];

  if (step === undefined) {
    return null;
  }

  const next = number === NO_VEHICLE_COLOR ? 0 : number + step;

  if (key === "Home" || key === "End") {
    return Math.min(VEHICLE_COLORS.length - 1, Math.max(0, next));
  }

  // Up from the first row and down from the last one stay where they are, in place of going to another column.
  return next < 0 || next >= VEHICLE_COLORS.length ? number : next;
}

/**
 * @description
 * Tell how far from its swatch the palette opens: beside the panel, so that the model it paints stays in view,
 * or as far as a narrow window leaves room for
 *
 * @param left - Where the swatch starts, in CSS pixels from the left of the window
 * @param width - How wide the palette is, in CSS pixels
 * @returns The space between the two, in CSS pixels
 */
export function getPaletteOffset(left: number, width: number): number {
  const { beside, near } = PALETTE_OFFSETS;

  return Math.max(near, Math.min(beside, left - width - near));
}
