/**
 * @description
 * How far the game shifts a picture it stretches over a rectangle, as a fraction of the picture's width and height.
 * The texture coordinates of a sprite, of a model preview and of a button do not run from 0 to 1:
 * they run from 1/1024 to 1 + 1/1024, across and down, so a picture of 256 texels is read a quarter of a texel off.
 * See "Sprites and previews" in docs/rendering/sampling.md.
 */
export const PICTURE_SHIFT = 1 / 1024;
