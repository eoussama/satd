/**
 * @description
 * The longest side a texture can have, in pixels.
 * No graphics card the game runs on takes a longer one.
 */
export const MAX_TEXTURE_SIZE = 16384;

/**
 * @description
 * The bits of a raster format that hold its pixel format.
 * The bits above them are flags.
 */
export const PIXEL_FORMAT_MASK = 0x0F00;

/**
 * @description
 * How long an 8-bit palette is, in bytes: 256 colors of 4 bytes each, red, green, blue and alpha
 */
export const PALETTE_8_SIZE = 1024;
