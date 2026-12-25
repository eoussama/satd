/**
 * @description
 * The longest side of the small picture a texture is shown with in the sprite picker, in pixels.
 * A tile shows it in half as many CSS pixels at most, so that it stays sharp on a display that gives a pixel two of its own.
 */
export const THUMBNAIL_SIZE = 128;

/**
 * @description
 * How many small pictures the page holds at once. The ones asked for longest ago give way to new ones.
 */
export const THUMBNAIL_LIMIT = 600;

/**
 * @description
 * How far from the part of the list that shows a tile starts asking for its picture, as a margin of CSS
 */
export const THUMBNAIL_MARGIN = "160px";
