import type { IPicture } from "@satd/raster";

import type { IThumbnail } from "../types/game.type.ts";



/**
 * @description
 * How many bytes a pixel takes: red, green, blue and alpha
 */
const CHANNELS = 4;

/**
 * @description
 * Make a small version of a picture, for a list of textures to show: the whole picture, no larger along its longest side
 * than a size, with the shape it has. A picture that is already that small is given as it is, and never enlarged.
 * Each pixel of the small version is the average of the pixels it stands for, with each weighed by its alpha,
 * so that what is see-through around a shape does not darken the edge of the shape.
 *
 * @param picture - The picture, at full size
 * @param size - The longest side the small version may have, in pixels
 * @returns The small version
 */
export function toThumbnail(picture: IPicture, size: number): IThumbnail {
  const scale = Math.min(1, Math.max(1, size) / Math.max(picture.width, picture.height, 1));
  const width = Math.max(1, Math.round(picture.width * scale));
  const height = Math.max(1, Math.round(picture.height * scale));
  const pixels = new Uint8ClampedArray(width * height * CHANNELS);

  for (let y = 0; y < height; y++) {
    const top = Math.floor(y * picture.height / height);
    const bottom = Math.max(top + 1, Math.floor((y + 1) * picture.height / height));

    for (let x = 0; x < width; x++) {
      const left = Math.floor(x * picture.width / width);
      const right = Math.max(left + 1, Math.floor((x + 1) * picture.width / width));
      let red = 0;
      let green = 0;
      let blue = 0;
      let alpha = 0;

      for (let row = top; row < bottom; row++) {
        for (let column = left; column < right; column++) {
          const at = (row * picture.width + column) * CHANNELS;
          const weight = picture.pixels[at + 3] ?? 0;

          red += (picture.pixels[at] ?? 0) * weight;
          green += (picture.pixels[at + 1] ?? 0) * weight;
          blue += (picture.pixels[at + 2] ?? 0) * weight;
          alpha += weight;
        }
      }

      const at = (y * width + x) * CHANNELS;

      // A pixel that stands for nothing but see-through ones has no color to show, and is left black.
      pixels[at] = alpha === 0 ? 0 : red / alpha;
      pixels[at + 1] = alpha === 0 ? 0 : green / alpha;
      pixels[at + 2] = alpha === 0 ? 0 : blue / alpha;
      pixels[at + 3] = alpha / ((bottom - top) * (right - left));
    }
  }

  return { width, height, pixels };
}
