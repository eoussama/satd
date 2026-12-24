/**
 * @description
 * A 3 by 3 matrix the way WebGL takes one: nine numbers, column after column, each from its top down.
 * The first two columns scale and turn a point, and the third holds what the point is moved by.
 */
export type TMatrix3 = readonly [number, number, number, number, number, number, number, number, number];
