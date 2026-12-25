/**
 * @description
 * The highest value the depth buffer of a model preview holds: it has 24 bits for the depth of a pixel.
 * The engine makes the buffer in the format of the game's own depth buffer, which is 24 bits wide
 * on a display of 32-bit color and 16 on one of 16-bit color. The first is taken here.
 * See "The target" in docs/rendering/previews.md.
 */
export const DEPTH_MAX = 0xFFFFFF;
