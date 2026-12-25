/**
 * @description
 * How long the header of a texture is, in bytes.
 * A palette, if the texture has one, and its levels follow it.
 */
export const TEXTURE_HEADER_SIZE = 88;

/**
 * @description
 * How many bytes the header of a texture keeps for its name, and as many again for the name of its mask.
 * A name ends at its first zero byte, and the game keeps 31 characters of one that has none.
 */
export const TEXTURE_NAME_SIZE = 32;

/**
 * @description
 * The platform a texture has to be written for: 9, which is Direct3D 9.
 * The game refuses any other, and with it the whole dictionary.
 */
export const TEXTURE_PLATFORM = 9;

/**
 * @description
 * The longest side a texture can have, in pixels.
 * No graphics card the game runs on takes a longer one.
 */
export const MAX_TEXTURE_SIZE = 16384;

/**
 * @description
 * How many faces a cube map has. Its file holds the levels of each, one face after the other.
 */
export const CUBE_MAP_FACES = 6;

/**
 * @description
 * The bits of a raster format the game keeps: the second lowest byte, which holds the pixel format and the flags.
 * It refuses a texture whose raster format has any other bit set.
 */
export const RASTER_FORMAT_MASK = 0xFF00;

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

/**
 * @description
 * How long a 4-bit palette is, in bytes: 32 colors of 4 bytes each, which is what the game's own code writes.
 * The game refuses a texture that has one before it gets to the palette, and the dictionary with it,
 * so these bytes are never read.
 */
export const PALETTE_4_SIZE = 128;
