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
   */
  readonly paint: (context: CanvasRenderingContext2D, frame: IContentFrame, isOutlined?: (id: string) => boolean) => void;
}
