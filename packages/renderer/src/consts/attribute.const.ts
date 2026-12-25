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
