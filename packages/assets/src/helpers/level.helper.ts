import type { TNullable } from "@eoussama/core";

import { MAX_TEXTURE_SIZE } from "../consts/index.ts";
import { EAssetErrorCode } from "../enums/index.ts";
import { AssetError } from "../errors/index.ts";



/**
 * @description
 * Check if a number can be the width or the height of a level
 *
 * @param side - The number to check
 * @returns True if the number is a whole one from 1 to the longest side a texture can have, false otherwise
 */
function isSide(side: number): boolean {
  return Number.isInteger(side) && side >= 1 && side <= MAX_TEXTURE_SIZE;
}

/**
 * @description
 * Check that a level can be decoded: that its size is one a texture can have,
 * and that its data holds every byte that size takes in its format.
 * Data that is too short is refused, never padded. What follows the bytes that are needed is ignored.
 *
 * @param data - The bytes of the level
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @param length - How many bytes a level of that size takes in its format
 * @returns Null if the level can be decoded, or an error that says what is wrong with it
 */
export function checkLevel(data: Uint8Array, width: number, height: number, length: number): TNullable<AssetError> {
  if (!isSide(width) || !isSide(height)) {
    return new AssetError(EAssetErrorCode.INVALID_SIZE, `A level cannot be ${width} by ${height}: each side is a whole number from 1 to ${MAX_TEXTURE_SIZE}`);
  }

  if (data.length < length) {
    return new AssetError(EAssetErrorCode.TRUNCATED, `A level of ${width} by ${height} takes ${length} bytes, and ${data.length} are there`);
  }

  return null;
}

/**
 * @description
 * Give the bytes of a level in full: those the file holds of it, and a zero for each one its layout takes beyond them.
 * The game reads as many bytes into a texture as the file says the level has, and leaves the rest of the texture
 * as it was. A zero stands for a byte nothing was read into.
 * A level that is long enough comes back as it is, and so does one whose size no texture can have,
 * which is left for the decoder to refuse.
 *
 * @param data - The bytes the file holds of the level, which may be none
 * @param width - How many pixels wide the level is
 * @param height - How many pixels tall the level is
 * @param length - How many bytes a level of that size takes in its format
 * @returns The same bytes when nothing is missing, or bytes of their own that end in zeros
 */
export function fillLevel(data: Uint8Array, width: number, height: number, length: number): Uint8Array {
  if (data.length >= length || !isSide(width) || !isSide(height)) {
    return data;
  }

  const whole = new Uint8Array(length);

  whole.set(data);

  return whole;
}
