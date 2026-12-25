import type { TNullable } from "@eoussama/core";
import type { ISurface } from "@satd/raster";

import type { IPlacement } from "../../src/types/view.type.ts";

import { BYTES_PER_PIXEL, CHANNEL_MAX, roundChannel } from "@satd/raster";



/**
 * @description
 * A screen as a view shows it, for a paint that stands in for the graphics card
 */
export interface IShownScreen {

  /**
   * @description
   * The pixels of the screen, with their colors multiplied by their alpha
   */
  readonly surface: ISurface;

  /**
   * @description
   * Where the screen lands on the canvas
   */
  readonly placement: IPlacement;

  /**
   * @description
   * The color of the pixel grid over it as a canvas holds it, from 0 to 1 and multiplied by its alpha,
   * or null when the grid does not show on it
   */
  readonly grid: TNullable<ReadonlyArray<number>>;
}

/**
 * @description
 * The checkerboard behind the screens, as the graphics card is told of it
 */
export interface IShownCheckerboard {

  /**
   * @description
   * The color of the light squares as a canvas holds it, from 0 to 1 and multiplied by its alpha
   */
  readonly light: ReadonlyArray<number>;

  /**
   * @description
   * The color of the dark squares, the same way
   */
  readonly dark: ReadonlyArray<number>;

  /**
   * @description
   * The side of a square, in device pixels
   */
  readonly square: number;
}

/**
 * @description
 * Find the pixels of a screen a device pixel shows along one axis, each with how much of what the device pixel shows it is:
 * the one pixel its center falls in where a pixel of the screen takes a whole number of device pixels,
 * and every pixel that lies under it, by how much of it does, at any other size
 *
 * @param place - Where the center of the device pixel lies on the screen, in pixels of the screen
 * @param scale - How many device pixels a pixel of the screen takes along the axis
 * @param size - How many pixels the screen has along the axis
 * @returns Each pixel of the screen that is shown, with its share
 */
function reach(place: number, scale: number, size: number): Array<readonly [number, number]> {
  if (Number.isInteger(scale)) {
    return place >= 0 && Math.floor(place) < size ? [[Math.floor(place), 1]] : [];
  }

  const low = Math.max(place - 0.5 / scale, 0);
  const high = Math.min(place + 0.5 / scale, size);
  const shares: Array<readonly [number, number]> = [];

  for (let pixel = Math.floor(low); pixel <= Math.ceil(high) - 1; pixel++) {
    shares.push([pixel, (Math.min(high, pixel + 1) - Math.max(low, pixel)) * scale]);
  }

  return shares;
}

/**
 * @description
 * Draw screens on a canvas by the arithmetic the shader that shows a screen is written to do, in doubles,
 * so that what the graphics card draws can be held to it. Each screen is laid over what is there already,
 * and the canvas rounds once for each screen, as a graphics card does.
 *
 * @param width - How many device pixels wide the canvas is
 * @param height - How many device pixels tall the canvas is
 * @param background - The color of the canvas where no screen is, as a canvas holds it: from 0 to 1, multiplied by its alpha
 * @param screens - The screens, from the one at the bottom to the one on top
 * @param checkerboard - The checkerboard behind the screens, or null for none
 * @returns The pixels of the canvas row by row from the top left, 4 bytes each, their colors multiplied by their alpha
 */
export function showScreens(width: number, height: number, background: ReadonlyArray<number>, screens: ReadonlyArray<IShownScreen>, checkerboard: TNullable<IShownCheckerboard>): Uint8Array<ArrayBuffer> {
  const canvas = new Uint8Array(width * height * BYTES_PER_PIXEL);

  canvas.forEach((_, offset) => canvas.set([roundChannel((background[offset % BYTES_PER_PIXEL] ?? 0) * CHANNEL_MAX)], offset));

  for (const { surface, placement, grid } of screens) {
    const { origin, scale, bounds } = placement;
    const read = new DataView(surface.pixels.buffer, surface.pixels.byteOffset, surface.pixels.byteLength);

    for (let y = bounds.top; y < bounds.bottom; y++) {
      for (let x = bounds.left; x < bounds.right; x++) {
        const offset = [x + 0.5 - origin.x, y + 0.5 - origin.y] as const;
        const place = [offset[0] / scale.x, offset[1] / scale.y] as const;
        const color = [0, 0, 0, 0];
        let cover = 0;

        for (const [row, down] of reach(place[1], scale.y, surface.height)) {
          for (const [column, across] of reach(place[0], scale.x, surface.width)) {
            color.forEach((_, channel) => color.splice(channel, 1, (color[channel] ?? 0) + read.getUint8((row * surface.width + column) * BYTES_PER_PIXEL + channel) / CHANNEL_MAX * down * across));
            cover += down * across;
          }
        }

        if (checkerboard !== null) {
          const behind = (Math.floor((x - Math.floor(origin.x)) / checkerboard.square) + Math.floor((y - Math.floor(origin.y)) / checkerboard.square)) % 2 === 0 ? checkerboard.light : checkerboard.dark;
          const room = cover - (color[3] ?? 0);

          color.forEach((value, channel) => color.splice(channel, 1, value + (behind[channel] ?? 0) * room));
        }

        if (grid !== null && cover > 0) {
          const starts = Math.floor(place[0]) !== Math.floor((offset[0] - 1) / scale.x) || Math.floor(place[1]) !== Math.floor((offset[1] - 1) / scale.y);
          const ends = Math.floor((offset[0] + 1) / scale.x) >= surface.width || Math.floor((offset[1] + 1) / scale.y) >= surface.height;

          if (starts || ends) {
            color.forEach((value, channel) => color.splice(channel, 1, (grid[channel] ?? 0) * cover + value * (1 - (grid[3] ?? 0))));
          }
        }

        const pixel = (y * width + x) * BYTES_PER_PIXEL;
        const alpha = color[3] ?? 0;

        color.forEach((value, channel) => canvas.set([roundChannel(Math.min(value * CHANNEL_MAX + (canvas.at(pixel + channel) ?? 0) * (1 - alpha), CHANNEL_MAX))], pixel + channel));
      }
    }
  }

  return canvas;
}
