/**
 * @description
 * How many quads the runs of a block have, or a few more, when a list is cut into blocks.
 * A larger block costs more each time a run of it changes, and smaller ones take more draw calls.
 */
export const BLOCK_QUADS = 2048;

/**
 * @description
 * How many times as many quads as that a block can come to hold, by runs that are added to it, before it is cut again
 */
export const BLOCK_GROWTH = 2;

/**
 * @description
 * How many blocks a list may have beyond what its commands take, by runs that are taken out of them, before it is cut anew
 */
export const BLOCK_SPARE = 8;

/**
 * @description
 * How many quads that paint nothing a draw call takes along rather than leave the ones after them to a draw call of their own,
 * when a part of a screen is painted
 */
export const DRAW_GAP = 32;

/**
 * @description
 * How many rectangles the pixels of a screen are told in at most that are to be painted again
 */
export const AREA_COUNT = 64;

/**
 * @description
 * How many pixels that did not change two rectangles may take along to be told as one
 */
export const AREA_SLACK = 1024;

/**
 * @description
 * How many runs can be gone from a list or new in it before the whole screen is painted again, and nobody looks which pixels they cover.
 * One that is moved is both.
 */
export const WHOLE_RUNS = 1024;
