import type { IContentFrame } from "./frame.type.ts";



/**
 * @description
 * What paints the content of the stage on its canvas: the surround, the game's screen and the TextDraws of the document.
 * The stage knows a painter by this alone, so that one that draws the document the way the game does
 * can stand beside the one that draws it in outline, and the stage has nothing to change.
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
