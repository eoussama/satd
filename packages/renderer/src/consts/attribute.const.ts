/**
 * @description
 * The places the shader that paints a screen takes what it is handed at, by what each holds.
 * The first is the corner of a quad a vertex stands for. The others are the same for the four corners of a quad,
 * and are read from the buffer the quads are written into.
 */
export const PAINT_ATTRIBUTE = {
  /**
   * @description
   * The corner of the quad: 0 or 1 across, and 0 or 1 down
   */
  CORNER: 0,

  /**
   * @description
   * The pixels the quad covers
   */
  SPAN: 1,

  /**
   * @description
   * How its columns read a texture
   */
  ACROSS: 2,

  /**
   * @description
   * How its rows read a texture
   */
  DOWN: 3,

  /**
   * @description
   * How the bottom edge of what it reads slants
   */
  SLANT: 4,

  /**
   * @description
   * Its color
   */
  TINT: 5,

  /**
   * @description
   * How it is painted
   */
  MODE: 6,
} as const;

/**
 * @description
 * The place the shader that shows a screen takes the corner of its rectangle at
 */
export const VIEW_CORNER_ATTRIBUTE = 0;

/**
 * @description
 * The four corners of a quad, drawn as a strip of two triangles: two numbers each, 0 or 1 across and 0 or 1 down
 */
export const CORNERS: ReadonlyArray<number> = [0, 0, 1, 0, 0, 1, 1, 1];
