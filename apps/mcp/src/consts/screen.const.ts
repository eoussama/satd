import type { IArea } from "../types/index.ts";



/**
 * @description
 * How large a picture of a screen is unless an AI asks for another: that of a wide screen, at a size every one of them looks at whole
 */
export const SCREEN_WIDTH = 1280;
export const SCREEN_HEIGHT = 720;

/**
 * @description
 * How many pixels wide or high a screen can be at most
 */
export const SCREEN_MAX = 3840;

/**
 * @description
 * The smallest wide screen many players have, in pixels. The game leaves some pixels around the box of a text, which are the most of the screen there.
 */
export const SMALL_SCREEN = { width: 1280, height: 720 };

/**
 * @description
 * Where the game and the client show something of their own, in the units of the canvas
 */
export const HUD_AREAS: ReadonlyArray<readonly [what: string, area: IArea]> = [
  ["the chat", { x: 0, y: 0, width: 300, height: 130 }],
  ["the money, the health and the weapon", { x: 480, y: 0, width: 160, height: 145 }],
  ["the radar", { x: 0, y: 330, width: 150, height: 118 }],
];
