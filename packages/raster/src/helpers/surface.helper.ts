import type { TNullable, TResult } from "@eoussama/core";

import type { ISurface } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { BYTES_PER_PIXEL, MAX_SURFACE_SIZE } from "../consts/index.ts";
import { ERasterErrorCode } from "../enums/index.ts";
import { RasterError } from "../errors/index.ts";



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
 * Create a surface that holds nothing: every pixel hides nothing of what lies behind it.
 * It is the size of the screen the TextDraws are laid out on, since the game draws at the player's resolution
 * and a picture drawn at another one and scaled does not match. See "What the renderer does" in docs/rendering/sampling.md.
 *
 * @param width - How many pixels wide the surface is
 * @param height - How many pixels tall the surface is
 * @returns The surface, or an error if a surface cannot have that size
 */
export function createSurface(width: number, height: number): TResult<RasterError, ISurface> {
  const error = checkSize(width, height);

  if (isDefined(error)) {
    return [error, null];
  }

  return [null, { width, height, pixels: new Uint8Array(width * height * BYTES_PER_PIXEL) }];
}
