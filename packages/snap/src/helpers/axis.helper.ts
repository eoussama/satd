import type { TAxis } from "../enums/index.ts";

import { EAxis } from "../enums/index.ts";



/**
 * @description
 * Find the axis that crosses another: the y axis for the x axis, and the x axis for the y axis
 *
 * @param axis - The axis to cross
 * @returns The other axis
 */
export function getCrossAxis(axis: TAxis): TAxis {
  return axis === EAxis.X ? EAxis.Y : EAxis.X;
}
