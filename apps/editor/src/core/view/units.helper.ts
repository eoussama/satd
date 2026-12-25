import type { IPoint, IRect, ISize } from "@satd/viewport";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";



/*
 * The two ways a place of the game's screen is counted, and the one place the editor goes from one to the other.
 *
 * - Canvas units are the game's own: a TextDraw is placed on a canvas of 640 by 448 units, whatever the screen.
 *   Every position the editor shows, and every position a document holds, is in canvas units.
 * - World units are the pixels of the target screen, the resolution the game's screen is laid out at.
 *   The world of the infinite canvas is counted in them, with the top left corner of the game's screen at its origin,
 *   so the camera, the rulers' ticks and what is drawn all work in the pixels a player would see.
 *
 * The game stretches the canvas over the whole screen, each axis by itself (docs/rendering/canvas.md):
 * a unit is W / 640 pixels wide and H / 448 pixels tall, and is square on no common screen.
 * These are the plain formulas, for what the editor shows and reads in canvas units. Where the game puts a TextDraw,
 * with the rounding its client adds as it draws, is the layout's to say.
 */

/**
 * @description
 * Tell how many pixels of a screen a canvas unit takes along each axis
 *
 * @param screen - The size of the target screen, in pixels
 * @returns The width and the height of a unit, in world units
 */
export function getUnitSize(screen: ISize): IPoint {
  return { x: screen.width / CANVAS_WIDTH, y: screen.height / CANVAS_HEIGHT };
}

/**
 * @description
 * Find where a place of the canvas is in the world
 *
 * @param point - The place, in canvas units
 * @param screen - The size of the target screen, in pixels
 * @returns The same place in world units, the pixels of the target screen
 */
export function canvasToWorld(point: IPoint, screen: ISize): IPoint {
  const unit = getUnitSize(screen);

  return { x: point.x * unit.x, y: point.y * unit.y };
}

/**
 * @description
 * Find where a place of the world is on the canvas, which is how the editor shows a position
 *
 * @param point - The place, in world units
 * @param screen - The size of the target screen, in pixels
 * @returns The same place in canvas units
 */
export function worldToCanvas(point: IPoint, screen: ISize): IPoint {
  const unit = getUnitSize(screen);

  return { x: point.x / unit.x, y: point.y / unit.y };
}

/**
 * @description
 * Find the rectangle of the canvas a rectangle of the world takes
 *
 * @param rect - The rectangle, in world units
 * @param screen - The size of the target screen, in pixels
 * @returns The same rectangle in canvas units
 */
export function worldToCanvasRect(rect: IRect, screen: ISize): IRect {
  const unit = getUnitSize(screen);

  return { x: rect.x / unit.x, y: rect.y / unit.y, width: rect.width / unit.x, height: rect.height / unit.y };
}

/**
 * @description
 * Tell the rectangle of the world the game's screen takes: from the origin, as large as the target screen
 *
 * @param screen - The size of the target screen, in pixels
 * @returns The rectangle of the game's screen, in world units
 */
export function getScreenRect(screen: ISize): IRect {
  return { x: 0, y: 0, width: screen.width, height: screen.height };
}
