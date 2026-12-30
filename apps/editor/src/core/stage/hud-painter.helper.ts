import type { IRect, ISize } from "@satd/viewport";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IHudImage } from "../types/hud.type.ts";

import { invariant } from "@eoussama/core";
import { isSameSize } from "../view/screen.helper.ts";



/**
 * @description
 * How many times larger than itself a picture is drawn from which its pixels show as squares, whatever the zoom:
 * smoothed, they would be a blur
 */
const SQUARES_FROM = 2;

/**
 * @description
 * Draw pictures of what the game and SA-MP show over the game's screen, each where it is on it.
 * A pixel of them is a pixel of the screen, so they line up with the TextDraws at any zoom. At a whole number of device pixels a pixel,
 * and from twice their size on, each of their pixels is drawn as it is.
 *
 * @param context - The context to draw on
 * @param board - Where the game's screen lies on the canvas, in device pixels
 * @param screen - The target screen, in pixels
 * @param images - The pictures, the first under the others
 */
export function paintHudImages(context: CanvasRenderingContext2D, board: IRect, screen: ISize, images: ReadonlyArray<IHudImage>): void {
  const across = board.width / screen.width;
  const down = board.height / screen.height;

  if (images.length === 0) {
    return;
  }

  context.save();
  context.imageSmoothingEnabled = across < SQUARES_FROM && !Number.isInteger(across);
  context.imageSmoothingQuality = "high";

  for (const { image, rect } of images) {
    context.drawImage(image, board.x + rect.x * across, board.y + rect.y * down, rect.width * across, rect.height * down);
  }

  context.restore();
}

/**
 * @description
 * Draw what SA-MP shows over the TextDraws on a canvas of its own, which has pixels only for as long as anything of it shows
 *
 * @param canvas - The canvas, which is as large as the others are while it has pixels
 * @param board - Where the game's screen lies on it, in device pixels
 * @param frame - The frame being drawn
 */
export function paintClientLayer(canvas: HTMLCanvasElement, board: IRect, frame: Pick<IContentFrame, "hud" | "pixels" | "screen">): void {
  const { hud, pixels, screen } = frame;
  const images = hud.filter(image => image.isOver);
  const size: ISize = images.length === 0 ? { width: 0, height: 0 } : pixels;
  const context = canvas.getContext("2d");

  invariant(context, "The browser gave no 2D context to draw what SA-MP shows on");

  // Giving a canvas a size clears it, so one that has its size is cleared by hand.
  if (isSameSize(canvas, size)) {
    context.clearRect(0, 0, size.width, size.height);
  }
  else {
    Object.assign(canvas, { width: size.width, height: size.height });
  }

  paintHudImages(context, board, screen, images);
}
