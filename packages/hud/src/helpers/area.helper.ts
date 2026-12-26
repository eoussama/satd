import type { TNullable } from "@eoussama/core";
import type { IRectangle, IScreen } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { ISurface } from "@satd/raster";

import type { IArea } from "../types/index.ts";

import { isNil } from "@eoussama/core";
import { createSpan, growSpan, toSpanRectangle } from "@satd/layout";
import { createSurface, getPixelSpan } from "@satd/raster";



/**
 * @description
 * Find the pixels of the screen some rectangles take between them
 *
 * @param rectangles - The rectangles
 * @param screen - The screen
 * @returns The pixels, or null when none of them is on the screen
 */
export function findArea(rectangles: ReadonlyArray<IRectangle>, screen: IScreen): TNullable<IArea> {
  const span = createSpan();

  rectangles.forEach(({ left, top, right, bottom }) => growSpan(span, left, top, right, bottom));

  const around = toSpanRectangle(span);

  if (isNil(around)) {
    return null;
  }

  const columns = getPixelSpan(around.left, around.right, screen.width);
  const rows = getPixelSpan(around.top, around.bottom, screen.height);
  const [width, height] = [columns.end - columns.start, rows.end - rows.start];

  return width > 0 && height > 0 ? { left: columns.start, top: rows.start, width, height } : null;
}

/**
 * @description
 * Create a surface of the size of a part of the screen
 *
 * @param area - The part of the screen
 * @param color - What it is filled with, or nothing
 * @returns The surface
 */
export function createAreaSurface(area: IArea, color?: TColor): ISurface {
  const [error, surface] = createSurface(area.width, area.height, color);

  if (error !== null) {
    throw error;
  }

  return surface;
}
