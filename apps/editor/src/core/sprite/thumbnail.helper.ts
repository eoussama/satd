import type { IThumbnail } from "../types/game.type.ts";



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
