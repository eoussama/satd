import type { IVector2, TColor } from "@satd/model";



/**
 * @description
 * The color of what stands out on the parts of the client that are black
 */
export const SHAPE_COLOR: TColor = 0xF2F2F2FF;

/**
 * @description
 * The black square the picture of a weapon lies on in the list of kills, and how round its corners are, in pixels
 */
export const KILL_SQUARE = { color: 0x000000FF, radius: 4 } as const;

/**
 * @description
 * A gun, by its corners in pixels from the upper left corner of the square it lies on. It is this project's own:
 * the client draws the weapon of each kill with a font of its own, which is not read.
 */
export const KILL_GUN: ReadonlyArray<IVector2> = [
  { x: 3.5, y: 7.5 },
  { x: 18.5, y: 7.5 },
  { x: 18.5, y: 11.5 },
  { x: 12, y: 11.5 },
  { x: 11, y: 14.5 },
  { x: 8.5, y: 14.5 },
  { x: 7.5, y: 19 },
  { x: 3.5, y: 19 },
  { x: 5, y: 12 },
  { x: 3.5, y: 11 },
];

/**
 * @description
 * The frame around the line a player types in, in pixels: how far each edge of the white line around it is from the edge of the frame,
 * outside and inside, across and down, and how round its corners are
 */
export const TYPING_FRAME = { outside: { x: 0, y: 0.5 }, inside: { x: 1.75, y: 2.5 }, radius: 7 } as const;

/**
 * @description
 * What the line a player types in is filled with, which lets a little of what lies behind it through
 */
export const TYPING_COLOR: TColor = 0x050505F0;

/**
 * @description
 * The color of the cursor
 */
export const CURSOR_COLOR: TColor = 0x969696FF;

/**
 * @description
 * What the bar beside the chat is filled with
 */
export const BAR_COLOR: TColor = 0x000000FF;

/**
 * @description
 * The color of what is dragged on the bar beside the chat
 */
export const THUMB_COLOR: TColor = 0xB92228FF;

/**
 * @description
 * How round the corners of the bar beside the chat are, how thick the line around it is, and how far the arrows and what is dragged are from its edges, in pixels
 */
export const BAR_FRAME = { radius: 5, line: 2, inset: 3 } as const;
