import type { TColor } from "@satd/model";
import type { IPicture } from "@satd/raster";

import type { ITarget } from "../types/index.ts";

import { toChannels } from "@satd/model";
import { BYTES_PER_PIXEL } from "@satd/raster";

import { DEPTH_MAX, PREVIEW_SIZE } from "../consts/index.ts";



/**
 * @description
 * Make what a model is rendered into, cleared the way the client clears it: every pixel to the background color
 * of the TextDraw, alpha included, and the depth buffer to its far end.
 * See "The target" in docs/rendering/previews.md.
 *
 * @param backgroundColor - The background color of the TextDraw
 * @returns The texture and the depth buffer, cleared
 */
export function createTarget(backgroundColor: TColor): ITarget {
  const { red, green, blue, alpha } = toChannels(backgroundColor);
  const pixels = new Uint8Array(PREVIEW_SIZE * PREVIEW_SIZE * BYTES_PER_PIXEL);

  for (let offset = 0; offset < pixels.length; offset += BYTES_PER_PIXEL) {
    pixels.set([red, green, blue, alpha], offset);
  }

  return { pixels, depth: new Uint32Array(PREVIEW_SIZE * PREVIEW_SIZE).fill(DEPTH_MAX) };
}

/**
 * @description
 * Give what was rendered as the picture the game stretches over the rectangle of the TextDraw
 *
 * @param target - What a model was rendered into
 * @returns The picture, which the painting of a display list reads as the render of a model preview
 */
export function toPicture(target: ITarget): IPicture {
  return { width: PREVIEW_SIZE, height: PREVIEW_SIZE, pixels: target.pixels };
}
