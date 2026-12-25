/**
 * @description
 * Where the center of a pixel lies, counted from the whole coordinate the pixel is numbered by.
 * Direct3D 9, which the game draws with, counts the center of a pixel as a whole coordinate: the pixel of column 5
 * has its center at 5, where a browser's canvas and WebGL count it at 5.5. The game's engine does not correct for that.
 * No screenshot has confirmed it, so the offset is kept here and nowhere else: a picture of the game that shows
 * everything half a pixel off is followed by changing this to 0.5.
 * See "Half a pixel" in docs/rendering/sampling.md.
 */
export const PIXEL_CENTER = 0;
