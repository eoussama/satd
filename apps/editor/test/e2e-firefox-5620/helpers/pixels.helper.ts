import type { Page } from "@playwright/test";
import type { IRect } from "@satd/viewport";



/**
 * @description
 * Which canvas of the stage to read: the content, or the overlay drawn over it
 */
export type TLayer = "content" | "overlay";

/**
 * @description
 * Wait for the stage to have drawn what the stores hold now.
 * It draws on the animation frame that follows a change, so two frames from now that one is behind.
 *
 * @param page - The page the editor is on
 * @returns A promise that settles once the frame after the next has begun
 */
export async function waitForDrawing(page: Page): Promise<void> {
  await page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
}

/**
 * @description
 * Read the pixels of a rectangle of a canvas of the stage, as the canvas holds them once it has drawn what the stores hold
 *
 * @param page - The page the editor is on
 * @param layer - Which canvas to read
 * @param rect - The rectangle to read, in pixels of the canvas from its top left corner
 * @returns The red, green, blue and alpha of each pixel, row after row, each from 0 to 255
 */
export async function readPixels(page: Page, layer: TLayer, rect: IRect): Promise<Array<number>> {
  await waitForDrawing(page);

  return page.evaluate<Array<number>>(`Array.from(
    document.querySelector('canvas[data-layer="${layer}"]').getContext("2d").getImageData(${rect.x}, ${rect.y}, ${rect.width}, ${rect.height}).data
  )`);
}

/**
 * @description
 * Find where the game's screen is drawn on the content canvas, by its pixels alone: it is the one thing drawn in pure black.
 * The canvas is read along the row and the column through a place known to be on the screen.
 *
 * @param page - The page the editor is on
 * @param inside - A place on the screen, in pixels of the canvas
 * @param inside.x - Its distance from the left of the canvas
 * @param inside.y - Its distance from the top of the canvas
 * @returns The rectangle of black pixels around that place, in pixels of the canvas
 */
export async function findScreen(page: Page, inside: { x: number; y: number }): Promise<IRect> {
  const size = await page.evaluate<{ width: number; height: number }>(`(() => {
    const canvas = document.querySelector('canvas[data-layer="content"]');

    return { width: canvas.width, height: canvas.height };
  })()`);
  const row = await readPixels(page, "content", { x: 0, y: Math.round(inside.y), width: size.width, height: 1 });
  const column = await readPixels(page, "content", { x: Math.round(inside.x), y: 0, width: 1, height: size.height });
  const isBlack = (pixels: Array<number>, index: number): boolean => pixels[index * 4] === 0 && pixels[index * 4 + 1] === 0 && pixels[index * 4 + 2] === 0;
  const run = (pixels: Array<number>, from: number, length: number): [start: number, end: number] => {
    let start = from;
    let end = from;

    while (start > 0 && isBlack(pixels, start - 1)) {
      start--;
    }

    while (end < length && isBlack(pixels, end)) {
      end++;
    }

    return [start, end];
  };
  const [left, right] = run(row, Math.round(inside.x), size.width);
  const [top, bottom] = run(column, Math.round(inside.y), size.height);

  return { x: left, y: top, width: right - left, height: bottom - top };
}
