import type { TNullable } from "@eoussama/core";

import type { IContentFrame } from "./frame.type.ts";



/**
 * @description
 * What paints the content of the stage on its canvas: the surround, the game's screen and what lies on it.
 * The stage knows a painter by this alone.
 */
export interface IContentPainter {

  /**
   * @description
   * Paint the whole canvas for a frame, over whatever it showed
   *
   * @param frame - The document, the camera, the target screen and the size of the canvas
   */
  readonly paint: (frame: IContentFrame) => void;
}

/**
 * @description
 * What draws TextDraws as wireframes, on whichever canvas of the stage they are to show on
 */
export interface IOutlinePainter {

  /**
   * @description
   * Draw the TextDraws of a frame as wireframes, over whatever the canvas shows
   *
   * @param context - The context to draw on
   * @param frame - The document, its layout, the camera and the size of the canvas
   * @param isOutlined - Tells whether a TextDraw is drawn, by its id. Every one that is shown is, unless given.
   * @param tint - The color, as CSS writes one, that what is drawn takes the way the game colors what a player points at:
   * all of a picture and the letters of a text up to the first token that colors them, and never a box. Each has the color of its kind unless given.
   */
  readonly paint: (context: CanvasRenderingContext2D, frame: IContentFrame, isOutlined?: (id: string) => boolean, tint?: string) => void;
}

/**
 * @description
 * What paints the document the way the game does, on a canvas of its own that lies over the content
 */
export interface IGamePainter {

  /**
   * @description
   * Paint the game's screen for a frame, and show it through the camera of the frame
   *
   * @param frame - The document, its layout, the camera, the target screen and the size of the canvas
   * @returns The ids of the TextDraws something of which could not be painted for want of its texture,
   * or null if nothing could be painted at all: the screen is larger than the graphics card holds, or its context is lost
   */
  readonly paint: (frame: IContentFrame) => TNullable<ReadonlySet<string>>;

  /**
   * @description
   * Take everything the painter keeps off the graphics card, and stop listening to the canvas
   */
  readonly dispose: () => void;
}
