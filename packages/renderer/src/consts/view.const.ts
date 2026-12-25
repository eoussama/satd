/**
 * @description
 * How far from a whole number the size of a pixel may lie and still count as whole, when a screen is placed on the canvas,
 * and how far from halfway between two device pixels its corner may lie and still count as halfway.
 * A zoom comes out of a few multiplications, and a zoom of 4 may arrive as 4.000000000000001.
 * A corner comes back from clip space the same way, and one at 2.5 may arrive as 2.4999999999999.
 */
export const WHOLE_TOLERANCE = 1e-6;
