import type { THandle } from "../enums/index.ts";
import type { IPoint } from "../types/index.ts";

import { EHandle } from "../enums/index.ts";



/**
 * @description
 * The edge each handle drags on each axis: -1 for the one a rectangle starts with, which is its left side or its top,
 * 1 for the one it ends with, which is its right side or its bottom, and 0 for neither.
 * A handle on a corner drags an edge on both axes, and a handle on a side on one.
 */
export const HANDLE_SIDES: Readonly<Record<THandle, IPoint>> = {
  [EHandle.TOP_LEFT]: { x: -1, y: -1 },
  [EHandle.TOP]: { x: 0, y: -1 },
  [EHandle.TOP_RIGHT]: { x: 1, y: -1 },
  [EHandle.RIGHT]: { x: 1, y: 0 },
  [EHandle.BOTTOM_RIGHT]: { x: 1, y: 1 },
  [EHandle.BOTTOM]: { x: 0, y: 1 },
  [EHandle.BOTTOM_LEFT]: { x: -1, y: 1 },
  [EHandle.LEFT]: { x: -1, y: 0 },
};
