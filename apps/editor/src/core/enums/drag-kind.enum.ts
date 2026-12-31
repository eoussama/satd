/**
 * @description
 * What a drag on the canvas does
 */
export const EDragKind = {

  /**
   * @description
   * It moves what is selected, or a copy of it
   */
  MOVE: "move",

  /**
   * @description
   * It resizes the selected TextDraw by one of its handles
   */
  RESIZE: "resize",

  /**
   * @description
   * It draws a rectangle that selects what it touches or encloses
   */
  MARQUEE: "marquee",

  /**
   * @description
   * It draws a rectangle the view is filled with
   */
  ZOOM: "zoom",

  /**
   * @description
   * It draws a new TextDraw
   */
  DRAW: "draw",

  /**
   * @description
   * It moves a guide, or makes one out of a ruler
   */
  GUIDE: "guide",
} as const;

export type TDragKind = (typeof EDragKind)[keyof typeof EDragKind];
