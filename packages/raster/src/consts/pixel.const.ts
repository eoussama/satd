/**
 * @description
 * Where the center of a pixel lies, counted from the whole coordinate the pixel is numbered by.
 * Direct3D 9, which the game draws with, counts the center of a pixel as a whole coordinate: the pixel of column 5
 * has its center at 5, where a browser's canvas and WebGL count it at 5.5. The game's engine does not correct for that.
 * Pictures of the running game show it. Those that lost nothing when they were saved agree with a paint that has the
 * centers here to a hundredth of a pixel. None agrees with a paint that has them half a pixel in.
 * See "Half a pixel" in docs/rendering/sampling.md, and "Where a pixel's center is" in docs/rendering/pictures.md.
 */
export const PIXEL_CENTER = 0;

/**
 * @description
 * Where the center of a texel lies, counted in texels from the edge the texel starts at.
 * A texture coordinate of 0 is the edge of the first texel, not its center. With the centers of pixels
 * at whole coordinates, that is what makes a texture drawn at its own size come out half a texel off.
 * See "Half a pixel" in docs/rendering/sampling.md.
 */
export const TEXEL_CENTER = 0.5;
