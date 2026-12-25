import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";

import { VEHICLE_COLORS } from "@satd/catalog";
import { toChannels } from "@satd/model";
import { NO_VEHICLE_COLOR, PALETTE_COLUMNS } from "../consts/vehicle.const.ts";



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
 * Find the color a number paints a vehicle with, in the table SA-MP and open.mp share
 *
 * @param number - The number
 * @returns The color, or null for a number that is none, as -1 is
 */
export function getVehicleColor(number: number): TNullable<TColor> {
  return VEHICLE_COLORS[number] ?? null;
}

/**
 * @description
 * Tell whether dark letters are easier to read on a color than light ones
 *
 * @param color - The color the letters stand on
 * @returns True for a light color, false for a dark one
 */
export function isLightColor(color: TColor): boolean {
  const { red, green, blue } = toChannels(color);

  // How bright the eye takes each channel for, out of 1000.
  return red * 299 + green * 587 + blue * 114 > 140_000;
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
