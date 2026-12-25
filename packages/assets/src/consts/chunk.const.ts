/**
 * @description
 * How long the header of a chunk is, in bytes: its type, its size and its library id, 4 bytes each
 */
export const CHUNK_HEADER_SIZE = 12;

/**
 * @description
 * The oldest RenderWare version the game reads, 3.4.0.0.
 * It refuses a chunk written by an older one.
 */
export const MIN_LIBRARY_VERSION = 0x34000;

/**
 * @description
 * The newest RenderWare version the game reads, 3.6.0.3, which is the one it was built with.
 * It refuses a chunk written by a newer one.
 */
export const MAX_LIBRARY_VERSION = 0x36003;
