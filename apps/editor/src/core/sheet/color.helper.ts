import type { TColor } from "@satd/model";

import { formatSheetColor } from "@satd/dsl";



/**
 * @description
 * Write a color in the place of another, the way the other is written: after 0x where that was, and without its alpha
 * where the other had none and this one is solid
 *
 * @param color - The color
 * @param before - The other one, as it is written
 * @returns The color as it is to be written
 */
export function writeColor(color: TColor, before: string): string {
  const written = formatSheetColor(color);

  if (before.startsWith("0x")) {
    return written.replace("#", "0x");
  }

  return written.endsWith("FF") && before.startsWith("#") && before.length <= 7 && before.length !== 5 ? written.slice(0, 7) : written;
}
