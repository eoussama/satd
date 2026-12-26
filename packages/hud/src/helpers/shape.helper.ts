import type { IRectangle } from "@satd/layout";
import type { IVector2, TColor } from "@satd/model";
import type { ISurface } from "@satd/raster";

import type { IArea } from "../types/index.ts";

import { toChannels } from "@satd/model";
import { getPixelSpan } from "@satd/raster";



/**
 * @description
 * How many points of a pixel are looked at along each axis to tell how much of it a shape covers
 */
const POINTS = 4;

/**
 * @description
 * How many bytes a pixel of a surface takes
 */
const PIXEL_BYTES = 4;

/**
 * @description
 * Tell how much of a pixel a shape covers
 *
 * @param column - The column of the pixel, which reaches from this number to the next
 * @param row - The row of the pixel
 * @param isInside - Tells whether a point is inside the shape
 * @returns The share of it, from 0 to 1
 */
function getCover(column: number, row: number, isInside: (x: number, y: number) => boolean): number {
  let inside = 0;

  for (let point = 0; point < POINTS * POINTS; point++) {
    inside += isInside(column + (point % POINTS + 0.5) / POINTS, row + (Math.floor(point / POINTS) + 0.5) / POINTS) ? 1 : 0;
  }

  return inside / (POINTS * POINTS);
}

/**
 * @description
 * Fill a shape over what a surface holds, with its edge smoothed
 *
 * @param surface - The surface, which is written over
 * @param area - The part of the screen it stands for
 * @param bounds - What of the screen the shape is within
 * @param color - The color, alpha included
 * @param cover - Tells how much of a pixel of the screen the shape covers, by its column and its row
 */
function fillShape(surface: ISurface, area: IArea, bounds: IRectangle, color: TColor, cover: (column: number, row: number) => number): void {
  const { red, green, blue, alpha } = toChannels(color);
  const { pixels } = surface;
  const columns = getPixelSpan(Math.floor(bounds.left) - area.left, Math.ceil(bounds.right) - area.left, area.width);
  const rows = getPixelSpan(Math.floor(bounds.top) - area.top, Math.ceil(bounds.bottom) - area.top, area.height);

  for (let row = rows.start; row < rows.end; row++) {
    for (let column = columns.start; column < columns.end; column++) {
      const hides = cover(area.left + column, area.top + row) * alpha / 255;
      const place = (row * area.width + column) * PIXEL_BYTES;
      const shows = 1 - hides;

      pixels[place] = Math.round(red * hides + (pixels[place] ?? 0) * shows);
      pixels[place + 1] = Math.round(green * hides + (pixels[place + 1] ?? 0) * shows);
      pixels[place + 2] = Math.round(blue * hides + (pixels[place + 2] ?? 0) * shows);
      pixels[place + 3] = Math.round(255 * hides + (pixels[place + 3] ?? 0) * shows);
    }
  }
}

/**
 * @description
 * Tell how much of each pixel a rectangle with round corners covers. Only the pixels along its edge are looked at closely.
 *
 * @param rectangle - The rectangle, in pixels of the screen
 * @param radius - How round its corners are, in pixels
 * @returns What tells it of a pixel, by its column and its row
 */
function toRoundCover(rectangle: IRectangle, radius: number): (column: number, row: number) => number {
  const { left, top, right, bottom } = rectangle;

  const isInside = (x: number, y: number): boolean => {
    // How far the point is into the square a corner is rounded in, which it is not at all anywhere else.
    const across = Math.max(left + radius - x, x - right + radius, 0);
    const down = Math.max(top + radius - y, y - bottom + radius, 0);

    return x >= left && x < right && y >= top && y < bottom && Math.hypot(across, down) <= radius;
  };

  return (column, row) => {
    const isWhole = column >= left + radius && column + 1 <= right - radius && row >= top + 1 && row + 2 <= bottom;

    return isWhole ? 1 : getCover(column, row, isInside);
  };
}

/**
 * @description
 * Fill a rectangle with round corners over what a surface holds
 *
 * @param surface - The surface, which is written over
 * @param area - The part of the screen it stands for
 * @param rectangle - The rectangle, in pixels of the screen
 * @param radius - How round its corners are, in pixels
 * @param color - The color, alpha included
 */
export function fillRoundRectangle(surface: ISurface, area: IArea, rectangle: IRectangle, radius: number, color: TColor): void {
  fillShape(surface, area, rectangle, color, toRoundCover(rectangle, radius));
}

/**
 * @description
 * Draw a line around a rectangle with round corners over what a surface holds, and leave what is inside as it is
 *
 * @param surface - The surface, which is written over
 * @param area - The part of the screen it stands for
 * @param outer - The outer edge of the line, in pixels of the screen
 * @param inner - Its inner edge
 * @param radius - How round the corners of the outer edge are, in pixels. Those of the inner one are less so by how thick the line is.
 * @param color - The color, alpha included
 */
export function strokeRoundRectangle(surface: ISurface, area: IArea, outer: IRectangle, inner: IRectangle, radius: number, color: TColor): void {
  const [around, within] = [toRoundCover(outer, radius), toRoundCover(inner, radius - inner.left + outer.left)];

  fillShape(surface, area, outer, color, (column, row) => around(column, row) - within(column, row));
}

/**
 * @description
 * Fill a shape with straight edges over what a surface holds
 *
 * @param surface - The surface, which is written over
 * @param area - The part of the screen it stands for
 * @param corners - The corners of the shape, once around, in pixels of the screen
 * @param color - The color, alpha included
 */
export function fillPolygon(surface: ISurface, area: IArea, corners: ReadonlyArray<IVector2>, color: TColor): void {
  const [across, down] = [corners.map(({ x }) => x), corners.map(({ y }) => y)];
  const bounds = { left: Math.min(...across), top: Math.min(...down), right: Math.max(...across), bottom: Math.max(...down) };

  // A point is inside when a line from it to the left crosses an odd number of edges.
  const isInside = (x: number, y: number): boolean => corners.filter((from, index) => {
    const to = corners[(index + 1) % corners.length] ?? from;

    return (from.y <= y) !== (to.y <= y) && from.x + (y - from.y) * (to.x - from.x) / (to.y - from.y) <= x;
  }).length % 2 === 1;

  fillShape(surface, area, bounds, color, (column, row) => getCover(column, row, isInside));
}
