/**
 * @description
 * How far from a whole number the size of a pixel may lie and still count as whole, when a screen is placed on the canvas.
 * A zoom comes out of a few multiplications, and a zoom of 4 may arrive as 4.000000000000001.
 */
export const WHOLE_TOLERANCE = 1e-6;
