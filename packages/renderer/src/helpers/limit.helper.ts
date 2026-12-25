import type { TNullable } from "@eoussama/core";

import type { ILimits } from "../types/index.ts";

import { MAX_SURFACE_SIZE } from "@satd/raster";

import { ERendererErrorCode } from "../enums/index.ts";
import { RendererError } from "../errors/index.ts";



/**
 * @description
 * Work out how large a texture and a screen can be from what a context says of itself.
 * A screen is drawn to a texture, through a viewport, and is read back as a surface:
 * it can be no larger than the smallest of the three allows.
 *
 * @param textureSize - The longest side of a texture the context holds, which is its MAX_TEXTURE_SIZE
 * @param viewportWidth - The widest viewport the context draws through, the first of its MAX_VIEWPORT_DIMS
 * @param viewportHeight - The tallest viewport the context draws through, the second of its MAX_VIEWPORT_DIMS
 * @returns The limits of the context
 */
export function toLimits(textureSize: number, viewportWidth: number, viewportHeight: number): ILimits {
  return {
    textureSize,
    screenWidth: Math.min(textureSize, viewportWidth, MAX_SURFACE_SIZE),
    screenHeight: Math.min(textureSize, viewportHeight, MAX_SURFACE_SIZE),
  };
}

/**
 * @description
 * Check if a number can be the side of a screen or of a texture
 *
 * @param side - The number to check
 * @returns True if the number is a whole one from 1 up, false otherwise
 */
function isSide(side: number): boolean {
  return Number.isInteger(side) && side >= 1;
}

/**
 * @description
 * Check that a context can draw a screen of a size.
 * A screen that is too large is refused, not drawn smaller: a screen is the pixels a player sees at that size.
 *
 * @param width - How many pixels wide the screen is to be
 * @param height - How many pixels tall the screen is to be
 * @param limits - The limits of the context
 * @returns Null if the context can draw it, or an error that says why it cannot
 */
export function checkScreenSize(width: number, height: number, limits: ILimits): TNullable<RendererError> {
  if (!isSide(width) || !isSide(height)) {
    return new RendererError(ERendererErrorCode.INVALID_SIZE, `A screen cannot be ${width} by ${height}: each side is a whole number from 1 up`);
  }

  if (width > limits.screenWidth || height > limits.screenHeight) {
    return new RendererError(ERendererErrorCode.SCREEN_TOO_LARGE, `A screen of ${width} by ${height} is larger than this context draws to, which is ${limits.screenWidth} by ${limits.screenHeight}`);
  }

  return null;
}

/**
 * @description
 * Check that a context can hold a texture, and that the texture can be read at all.
 * A texture may hold more bytes than its size takes. What comes after them is left alone.
 *
 * @param width - How many texels wide the texture is
 * @param height - How many texels tall the texture is
 * @param length - How many bytes its texels are handed in as
 * @param channels - How many bytes a texel takes
 * @param limits - The limits of the context
 * @returns Null if the context can hold it, or an error that says why it cannot
 */
export function checkTexture(width: number, height: number, length: number, channels: number, limits: ILimits): TNullable<RendererError> {
  if (!isSide(width) || !isSide(height)) {
    return new RendererError(ERendererErrorCode.INVALID_TEXTURE, `A texture cannot be ${width} by ${height}: each side is a whole number from 1 up`);
  }

  if (length < width * height * channels) {
    return new RendererError(ERendererErrorCode.INVALID_TEXTURE, `A texture of ${width} by ${height} takes ${width * height * channels} bytes, and ${length} are there`);
  }

  if (width > limits.textureSize || height > limits.textureSize) {
    return new RendererError(ERendererErrorCode.TEXTURE_TOO_LARGE, `A texture of ${width} by ${height} is larger than this context holds, which is ${limits.textureSize} a side`);
  }

  return null;
}
