import type { IFontBuffer, TPrintSheet } from "../types/index.ts";

import { FONT_BUFFER_ROOM, PRINT_ALIGNMENT, PRINT_STATE_SIZE } from "../consts/index.ts";



/**
 * @description
 * How many bytes end the text of a print in the font buffer: one, of value 0
 */
const END_SIZE = 1;

/**
 * @description
 * Check if the game empties its font buffer before it writes a print to it.
 * It does when the buffer holds text of another sheet, and when the bytes in use are 460 less the bytes of the print's line
 * or more. Emptying the buffer draws every print it holds, in the order they were written.
 * A buffer that holds nothing has nothing to draw, and is not emptied.
 * The text of a sprite or of a model preview without a texture slot is text of another sheet than any other:
 * than the text of both sheets, and than the text of the other of the two fonts.
 * See "The font buffer" in docs/rendering/order.md.
 *
 * @param buffer - The font buffer, as the print finds it
 * @param sheet - The sheet the print is drawn from
 * @param size - How many bytes the game takes the line of the print to have
 * @returns True if the game empties the buffer first, false otherwise
 */
export function isFontBufferEmptied(buffer: IFontBuffer, sheet: TPrintSheet, size: number): boolean {
  return buffer.used > 0 && (buffer.sheet !== sheet || buffer.used >= FONT_BUFFER_ROOM - size);
}

/**
 * @description
 * Write a print to the game's font buffer, the way the game does: it empties the buffer first if it has to,
 * then adds the state the print is drawn in, its text and the byte that ends it, rounded up to a multiple of 4 bytes.
 * The game makes room by the bytes it takes the line to have, and then writes every byte of it,
 * which is 3 more when the line was cut inside a token.
 * See "The font buffer" in docs/rendering/order.md.
 *
 * @param buffer - The font buffer, as the print finds it
 * @param sheet - The sheet the print is drawn from
 * @param size - How many bytes the game takes the line of the print to have
 * @param written - How many bytes of text the game writes for the print
 * @param isCopy - Whether the print is a copy, for a shadow or an outline, and not the line itself
 * @returns The font buffer once the print is written
 */
export function writeFontBuffer(buffer: IFontBuffer, sheet: TPrintSheet, size: number, written: number, isCopy: boolean): IFontBuffer {
  const isEmptied = isFontBufferEmptied(buffer, sheet, size);
  const taken = Math.ceil((PRINT_STATE_SIZE + written + END_SIZE) / PRINT_ALIGNMENT) * PRINT_ALIGNMENT;

  return {
    used: (isEmptied ? 0 : buffer.used) + taken,
    sheet,
    endsOnCopy: isCopy,
    emptiedOnCopy: isEmptied ? buffer.endsOnCopy : buffer.emptiedOnCopy,
  };
}
