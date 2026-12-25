import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";



/**
 * @description
 * The first of the two numbers the client reads from the game's memory on every frame to place a TextDraw:
 * one over the width of the canvas. The game keeps it in a 32-bit float, which makes it a hair more than 1 / 640.
 */
export const UNIT_X = Math.fround(1 / CANVAS_WIDTH);

/**
 * @description
 * The second of the two numbers: one over the height of the canvas.
 * The game keeps it in a 32-bit float, which makes it a hair more than 1 / 448.
 */
export const UNIT_Y = Math.fround(1 / CANVAS_HEIGHT);
