import type { IPart, IReadPicture } from "../types/index.ts";

import { CHANNELS } from "./png.helper.ts";



/**
 * @description
 * Cut a rectangle out of a picture
 *
 * @param picture - The picture
 * @param part - The rectangle, all of it in the picture
 * @returns What is in the rectangle, or the very picture when that is all of it
 */
export function cutPicture(picture: IReadPicture, part: IPart): IReadPicture {
  const { height, width, x, y } = part;

  if (width === picture.width && height === picture.height) {
    return picture;
  }

  const pixels = new Uint8Array(width * height * CHANNELS);

  for (let row = 0; row < height; row++) {
    const from = ((y + row) * picture.width + x) * CHANNELS;

    pixels.set(picture.pixels.subarray(from, from + width * CHANNELS), row * width * CHANNELS);
  }

  return { width, height, pixels };
}
