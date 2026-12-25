import type { ISize } from "@satd/viewport";

import type { IThumbnail } from "../types/game.type.ts";

import { THUMBNAIL_SIZE } from "../consts/sprite.const.ts";



/**
 * @description
 * Draw the small picture of a texture on a canvas, which is given the size of the picture. A canvas that gives
 * no context to draw on is left as it is.
 *
 * @param canvas - The canvas to draw on
 * @param thumbnail - The small picture
 */
export function paintThumbnail(canvas: HTMLCanvasElement, thumbnail: IThumbnail): void {
  canvas.width = thumbnail.width;
  canvas.height = thumbnail.height;
  canvas.getContext("2d")?.putImageData(new ImageData(thumbnail.pixels, thumbnail.width, thumbnail.height), 0, 0);
}

/**
 * @description
 * Tell how many times larger a texture is shown in a tile than it is: as many whole times as leaves it no longer than half of
 * what the longest small picture has, which is what a tile has room for. An icon of 16 pixels is a speck at its own size.
 * A texture that is as large as that already is not enlarged.
 *
 * @param texture - The size of the texture, in pixels
 * @returns How many CSS pixels a pixel of the texture takes, a whole number of at least 1
 */
export function getThumbnailScale(texture: ISize): number {
  return Math.max(1, Math.floor(THUMBNAIL_SIZE / 2 / Math.max(texture.width, texture.height, 1)));
}
