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

/**
 * @description
 * How much of the picture of a sprite is empty on each of its four sides, as a part of how wide and how high the picture is,
 * for the sprites the editor frames by what shows of them. Each is written in small letters, as library:texture.
 * The white disc of the game fills the middle two thirds of its picture: see "A disc" in docs/rendering/sprites.md.
 */
export const SPRITE_RIMS: ReadonlyMap<string, number> = new Map([["ld_beat:chit", 1 / 6]]);
