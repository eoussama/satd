import type { IRect } from "@satd/snap";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";



/**
 * @description
 * The game's screen as a rectangle on the canvas: from its top left corner, 640 units wide and 448 tall
 */
export const CANVAS_FRAME: IRect = { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
