import type { TNullable, TResult } from "@eoussama/core";
import type { TColor } from "@satd/model";

import type { ISurface } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { toChannels } from "@satd/model";

import { BYTES_PER_PIXEL, CHANNEL_MAX, MAX_SURFACE_SIZE } from "../consts/index.ts";
import { ERasterErrorCode } from "../enums/index.ts";
import { RasterError } from "../errors/index.ts";
import { blendChannel, roundChannel } from "./blend.helper.ts";
import { getPixelSpan } from "./span.helper.ts";



/**
 * @description
 * Check if a number can be the width or the height of a surface
 *
 * @param side - The number to check
 * @returns True if the number is a whole one from 1 to the longest side a surface can have, false otherwise
 */
function isSide(side: number): boolean {
  return Number.isInteger(side) && side >= 1 && side <= MAX_SURFACE_SIZE;
}

/**
 * @description
 * Check that a size is one a surface can have
 *
 * @param width - How many pixels wide the surface is to be
 * @param height - How many pixels tall the surface is to be
 * @returns Null if a surface can have that size, or an error that says it cannot
 */
function checkSize(width: number, height: number): TNullable<RasterError> {
  if (!isSide(width) || !isSide(height)) {
    return new RasterError(ERasterErrorCode.INVALID_SIZE, `A surface cannot be ${width} by ${height}: each side is a whole number from 1 to ${MAX_SURFACE_SIZE}`);
  }

  return null;
}

/**
 * @description
 * Check that a surface is one: that it has a size a surface can have, and holds 4 bytes for each of its pixels.
 * A surface made elsewhere, from a picture of the game for one, is checked with it before it is painted on.
 *
 * @param surface - The surface to check
 * @returns Null if the surface can be painted on, or an error that says what is wrong with it
 */
export function checkSurface(surface: ISurface): TNullable<RasterError> {
  const { width, height, pixels } = surface;
  const error = checkSize(width, height);

  if (isDefined(error)) {
    return error;
  }

  if (pixels.length !== width * height * BYTES_PER_PIXEL) {
    return new RasterError(ERasterErrorCode.INVALID_PIXELS, `A surface of ${width} by ${height} takes ${width * height * BYTES_PER_PIXEL} bytes, and ${pixels.length} are there`);
  }

  return null;
}

/**
 * @description
 * Create a surface of one color throughout. With no color it holds nothing: every pixel hides nothing
 * of what lies behind it. With an opaque color it stands for the frame the game has drawn before the TextDraws.
 * It is the size of the screen the TextDraws are laid out on, since the game draws at the player's resolution
 * and a picture drawn at another one and scaled does not match.
 * See "What the renderer does" in docs/rendering/sampling.md.
 *
 * @param width - How many pixels wide the surface is
 * @param height - How many pixels tall the surface is
 * @param color - The color of every pixel, alpha included. Nothing at all if not given.
 * @returns The surface, or an error if a surface cannot have that size
 */
export function createSurface(width: number, height: number, color: TColor = 0x00000000): TResult<RasterError, ISurface> {
  const error = checkSize(width, height);

  if (isDefined(error)) {
    return [error, null];
  }

  const pixels = new Uint8Array(width * height * BYTES_PER_PIXEL);
  const { red, green, blue, alpha } = toChannels(color);
  const pixel = Uint8Array.of(blendChannel(red, 0, alpha), blendChannel(green, 0, alpha), blendChannel(blue, 0, alpha), alpha);

  // Every pixel is the same four bytes, so they are written as one number, in the order this computer keeps its bytes.
  new Uint32Array(pixels.buffer).fill(new Uint32Array(pixel.buffer)[0] ?? 0);

  return [null, { width, height, pixels }];
}

/**
 * @description
 * Lay a surface over a larger one, enlarged a whole number of times, to export a picture of it.
 * Nothing is filtered: each pixel of the surface becomes a clean square of that many pixels a side.
 * Where the surface hides only a part of what lies behind it, the rest shows through.
 * What falls off the larger surface is cut off. Neither surface is changed.
 *
 * @param target - The surface to lay it over
 * @param source - The surface to enlarge
 * @param scale - How many times larger it is laid, a whole number from 1 up
 * @param left - The column of the larger surface its left edge goes to, a whole number. 0 if not given.
 * @param top - The row of the larger surface its top edge goes to, a whole number. 0 if not given.
 * @returns The larger surface with the other one laid over it, or an error if a surface is not one
 * or the scale or the place is not a whole number
 */
export function compositeSurface(target: ISurface, source: ISurface, scale: number, left: number = 0, top: number = 0): TResult<RasterError, ISurface> {
  const error = checkSurface(target) ?? checkSurface(source);

  if (isDefined(error)) {
    return [error, null];
  }

  if (!Number.isInteger(scale) || scale < 1) {
    return [new RasterError(ERasterErrorCode.INVALID_SCALE, `A surface cannot be laid ${scale} times larger: the scale is a whole number from 1 up`), null];
  }

  if (!Number.isInteger(left) || !Number.isInteger(top)) {
    return [new RasterError(ERasterErrorCode.INVALID_PLACE, `A surface cannot be laid at ${left}, ${top}: the column and the row are whole numbers`), null];
  }

  const pixels = new Uint8Array(target.pixels);
  const into = new DataView(pixels.buffer);
  const from = new DataView(source.pixels.buffer, source.pixels.byteOffset, source.pixels.byteLength);
  const columns = getPixelSpan(left, left + source.width * scale, target.width);
  const rows = getPixelSpan(top, top + source.height * scale, target.height);

  for (let y = rows.start; y < rows.end; y++) {
    const row = Math.floor((y - top) / scale) * source.width;

    for (let x = columns.start; x < columns.end; x++) {
      const read = (row + Math.floor((x - left) / scale)) * BYTES_PER_PIXEL;
      const write = (y * target.width + x) * BYTES_PER_PIXEL;
      const alpha = from.getUint8(read + 3);

      // The colors of a surface are multiplied by its alpha already, so only what lies behind is weighed.
      for (let channel = 0; channel < BYTES_PER_PIXEL; channel++) {
        into.setUint8(write + channel, Math.min(from.getUint8(read + channel) + blendChannel(0, into.getUint8(write + channel), alpha), CHANNEL_MAX));
      }
    }
  }

  return [null, { width: target.width, height: target.height, pixels }];
}

/**
 * @description
 * Give the pixels of a surface with their colors plain, not multiplied by the alpha,
 * which is how an image file and a canvas keep them. A pixel that hides nothing comes out as four zeros.
 *
 * @param surface - The surface to read
 * @returns Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha.
 * An error if the surface is not one.
 */
export function toPlainPixels(surface: ISurface): TResult<RasterError, Uint8Array<ArrayBuffer>> {
  const error = checkSurface(surface);

  if (isDefined(error)) {
    return [error, null];
  }

  const pixels = new Uint8Array(surface.pixels);
  const view = new DataView(pixels.buffer);

  for (let offset = 0; offset < pixels.length; offset += BYTES_PER_PIXEL) {
    const alpha = view.getUint8(offset + 3);

    for (let channel = 0; channel < 3; channel++) {
      view.setUint8(offset + channel, alpha === 0 ? 0 : Math.min(roundChannel(view.getUint8(offset + channel) * CHANNEL_MAX / alpha), CHANNEL_MAX));
    }
  }

  return [null, pixels];
}
