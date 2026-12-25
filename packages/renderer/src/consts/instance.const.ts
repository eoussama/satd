/**
 * @description
 * How many bytes a quad takes in the buffer the graphics card draws from.
 * A quad is sixteen numbers of 4 bytes each, then the 4 bytes of its color and the 4 bytes that say how it is painted.
 * Nearly every command of a display list becomes one quad.
 */
export const QUAD_BYTES = 72;

/**
 * @description
 * How many numbers of 4 bytes a quad takes, which is how far apart two quads lie when the buffer is read as floats
 */
export const QUAD_FLOATS = QUAD_BYTES / 4;

/**
 * @description
 * Where the pixels a quad covers start in it, counted in floats: its first column, its first row,
 * the column after its last and the row after its last
 */
export const SPAN_OFFSET = 0;

/**
 * @description
 * Where a quad says how its columns read a texture, counted in floats.
 * See writeAxis for the four numbers. A quad that reads one texel alone has the number of the texel as the first,
 * and nothing in the other three.
 */
export const ACROSS_OFFSET = 4;

/**
 * @description
 * Where a quad says how its rows read a texture, counted in floats
 */
export const DOWN_OFFSET = 8;

/**
 * @description
 * Where a quad says how the bottom edge of what it reads slants, counted in floats.
 * See writeSlant for the four numbers.
 */
export const SLANT_OFFSET = 12;

/**
 * @description
 * Where the color of a quad starts in it, counted in bytes: red, green, blue and alpha, one each
 */
export const TINT_OFFSET = 64;

/**
 * @description
 * Where a quad says how it is painted, counted in bytes: the texture unit it reads, what it takes its texels from,
 * how it reads them, and whether it replaces what lies behind it
 */
export const MODE_OFFSET = 68;

/**
 * @description
 * How many of the leading bits of a step are kept in its coarse part.
 * A screen is at most 16384 pixels a side, so a quad counts at most 2^14 pixels along an axis.
 * A float of 32 bits holds 24 bits, which leaves 10 for a number that is to be multiplied by such a count
 * with nothing lost.
 */
export const COARSE_BITS = 10;
