import type { IFontBuffer } from "../types/index.ts";



/**
 * @description
 * How many bytes of its font buffer the game lets be in use before it empties it: the 512 the buffer has,
 * less the 52 it keeps free. A print of n bytes of text empties the buffer when 460 less n bytes or more are in use.
 */
export const FONT_BUFFER_ROOM = 460;

/**
 * @description
 * How many bytes the game writes to its font buffer in front of the text of a print: the state the text is printed in
 */
export const PRINT_STATE_SIZE = 48;

/**
 * @description
 * What the place of a print in the font buffer is a multiple of, in bytes.
 * A print takes its state, its text and the byte that ends the text, rounded up to it.
 */
export const PRINT_ALIGNMENT = 4;

/**
 * @description
 * The font buffer as the first TextDraw of a frame finds it.
 * It is empty, since the game's own 2D pass ends by emptying it, and that pass ends on a line, not on a copy.
 */
export const EMPTY_FONT_BUFFER: IFontBuffer = { used: 0, sheet: null, endsOnCopy: false, emptiedOnCopy: false };
