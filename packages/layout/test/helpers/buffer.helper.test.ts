import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";

import { EFontSheet } from "@satd/fonts";
import { EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER } from "../../src/consts/buffer.const.ts";
import { isFontBufferEmptied, writeFontBuffer } from "../../src/helpers/buffer.helper.ts";



/**
 * @description
 * Make a font buffer that holds lines of the sheet fonts 1 and 3 are drawn from
 *
 * @param used - How many of its bytes are in use
 * @param init - Whatever else differs from a buffer that never ended on a copy
 * @returns The font buffer
 */
function bufferOf(used: number, init: Partial<IFontBuffer> = {}): IFontBuffer {
  return { used, sheet: EFontSheet.FONT1, endsOnCopy: false, emptiedOnCopy: false, ...init };
}

/**
 * @description
 * Write prints of one size to a font buffer, one after the other, and tell which of them emptied it
 *
 * @param size - How many bytes each print has
 * @param kinds - Whether each print is a copy, in the order they are written
 * @param buffer - The font buffer the first print finds
 * @returns For each print, whether the buffer was emptied for it, and the buffer after the last
 */
function writeAll(size: number, kinds: ReadonlyArray<boolean>, buffer: IFontBuffer = EMPTY_FONT_BUFFER): [emptied: Array<boolean>, buffer: IFontBuffer] {
  const emptied: Array<boolean> = [];
  let current = buffer;

  for (const isCopy of kinds) {
    emptied.push(isFontBufferEmptied(current, EFontSheet.FONT1, size));
    current = writeFontBuffer(current, EFontSheet.FONT1, size, size, isCopy);
  }

  return [emptied, current];
}

describe("isFontBufferEmptied", () => {
  it("should not empty a buffer that holds nothing, whatever the print", () => {
    expect(isFontBufferEmptied(EMPTY_FONT_BUFFER, EFontSheet.FONT1, 20)).toBe(false);
    expect(isFontBufferEmptied(bufferOf(0, { sheet: EFontSheet.FONT2 }), EFontSheet.FONT1, 20)).toBe(false);
    expect(isFontBufferEmptied(EMPTY_FONT_BUFFER, EFontSheet.FONT1, 799)).toBe(false);
  });

  it("should empty a buffer that holds text of the other sheet", () => {
    expect(isFontBufferEmptied(bufferOf(52, { sheet: EFontSheet.FONT2 }), EFontSheet.FONT1, 1)).toBe(true);
    expect(isFontBufferEmptied(bufferOf(52, { sheet: EFontSheet.FONT1 }), EFontSheet.FONT2, 1)).toBe(true);
    expect(isFontBufferEmptied(bufferOf(52), EFontSheet.FONT1, 1)).toBe(false);
  });

  it("should empty a buffer that holds text of a sheet for the text of a sprite or of a model preview without a slot, and the other way around", () => {
    for (const font of [EFont.SPRITE, EFont.PREVIEW] as const) {
      expect(isFontBufferEmptied(bufferOf(52), font, 1)).toBe(true);
      expect(isFontBufferEmptied(bufferOf(52, { sheet: EFontSheet.FONT2 }), font, 1)).toBe(true);
      expect(isFontBufferEmptied(bufferOf(52, { sheet: font }), EFontSheet.FONT1, 1)).toBe(true);
      expect(isFontBufferEmptied(bufferOf(52, { sheet: font }), EFontSheet.FONT2, 1)).toBe(true);
    }
  });

  it("should tell the text of a sprite without a slot from that of a model preview without one, and keep two texts of the same font together", () => {
    expect(isFontBufferEmptied(bufferOf(52, { sheet: EFont.SPRITE }), EFont.PREVIEW, 1)).toBe(true);
    expect(isFontBufferEmptied(bufferOf(52, { sheet: EFont.PREVIEW }), EFont.SPRITE, 1)).toBe(true);
    expect(isFontBufferEmptied(bufferOf(52, { sheet: EFont.SPRITE }), EFont.SPRITE, 1)).toBe(false);
    expect(isFontBufferEmptied(bufferOf(52, { sheet: EFont.PREVIEW }), EFont.PREVIEW, 1)).toBe(false);
    expect(isFontBufferEmptied(bufferOf(436, { sheet: EFont.SPRITE }), EFont.SPRITE, 20)).toBe(false);
    expect(isFontBufferEmptied(bufferOf(440, { sheet: EFont.SPRITE }), EFont.SPRITE, 20)).toBe(true);
  });

  it("should empty a buffer from 460 bytes in use less the bytes of the line on", () => {
    expect(isFontBufferEmptied(bufferOf(436), EFontSheet.FONT1, 20)).toBe(false);
    expect(isFontBufferEmptied(bufferOf(440), EFontSheet.FONT1, 20)).toBe(true);
    expect(isFontBufferEmptied(bufferOf(456), EFontSheet.FONT1, 0)).toBe(false);
    expect(isFontBufferEmptied(bufferOf(460), EFontSheet.FONT1, 0)).toBe(true);
  });

  it("should empty a buffer that holds anything for a line of 460 bytes or more", () => {
    expect(isFontBufferEmptied(bufferOf(52), EFontSheet.FONT1, 460)).toBe(true);
    expect(isFontBufferEmptied(bufferOf(52), EFontSheet.FONT1, 799)).toBe(true);
  });
});

describe("writeFontBuffer", () => {
  it("should take 48 bytes, the text and one byte more for a print, rounded up to a multiple of 4", () => {
    const sizes = [0, 1, 3, 4, 7, 8, 20].map(size => writeFontBuffer(EMPTY_FONT_BUFFER, EFontSheet.FONT1, size, size, false).used);

    expect(sizes).toEqual([52, 52, 52, 56, 56, 60, 72]);
  });

  it("should add a print to what the buffer holds", () => {
    expect(writeFontBuffer(bufferOf(72), EFontSheet.FONT1, 20, 20, false)).toEqual(bufferOf(144));
  });

  it("should start over once the buffer is emptied for the print", () => {
    expect(writeFontBuffer(bufferOf(504), EFontSheet.FONT1, 20, 20, false)).toEqual(bufferOf(72));
    expect(writeFontBuffer(bufferOf(144, { sheet: EFontSheet.FONT2 }), EFontSheet.FONT1, 20, 20, false)).toEqual(bufferOf(72));
  });

  it("should take the sheet of the print, also when it found nothing to empty", () => {
    expect(writeFontBuffer(EMPTY_FONT_BUFFER, EFontSheet.FONT2, 1, 1, false).sheet).toBe(EFontSheet.FONT2);
    expect(writeFontBuffer(bufferOf(0, { sheet: EFontSheet.FONT2 }), EFontSheet.FONT1, 1, 1, false)).toEqual(bufferOf(52));
  });

  it("should take the font of a text that is cut from no sheet for its sheet", () => {
    expect(writeFontBuffer(bufferOf(144), EFont.SPRITE, 13, 13, false)).toEqual(bufferOf(64, { sheet: EFont.SPRITE }));
    expect(writeFontBuffer(bufferOf(64, { sheet: EFont.SPRITE }), EFont.SPRITE, 13, 13, false)).toEqual(bufferOf(128, { sheet: EFont.SPRITE }));
    expect(writeFontBuffer(bufferOf(64, { sheet: EFont.SPRITE }), EFont.PREVIEW, 1, 1, false)).toEqual(bufferOf(52, { sheet: EFont.PREVIEW }));
  });

  it("should end on a copy after a copy, and on a line after a line", () => {
    expect(writeFontBuffer(bufferOf(52), EFontSheet.FONT1, 1, 1, true).endsOnCopy).toBe(true);
    expect(writeFontBuffer(bufferOf(52, { endsOnCopy: true }), EFontSheet.FONT1, 1, 1, false).endsOnCopy).toBe(false);
  });

  it("should remember what the buffer ended on when it is emptied, and keep that until it is emptied again", () => {
    expect(writeFontBuffer(bufferOf(460, { endsOnCopy: true }), EFontSheet.FONT1, 1, 1, false).emptiedOnCopy).toBe(true);
    expect(writeFontBuffer(bufferOf(460, { emptiedOnCopy: true }), EFontSheet.FONT1, 1, 1, false).emptiedOnCopy).toBe(false);
    expect(writeFontBuffer(bufferOf(52, { emptiedOnCopy: true }), EFontSheet.FONT1, 1, 1, true).emptiedOnCopy).toBe(true);
    expect(writeFontBuffer(bufferOf(52, { endsOnCopy: true }), EFontSheet.FONT1, 1, 1, true).emptiedOnCopy).toBe(false);
  });

  it("should make room by the bytes the game takes the line to have, and count the bytes it writes", () => {
    expect(writeFontBuffer(bufferOf(456), EFontSheet.FONT1, 2, 5, false)).toEqual(bufferOf(512));
    expect(writeFontBuffer(bufferOf(456), EFontSheet.FONT1, 5, 5, false)).toEqual(bufferOf(56));
  });

  it("should fit seven lines of 20 bytes with no copy, as the reference counts them", () => {
    const [emptied, buffer] = writeAll(20, Array.from<boolean>({ length: 8 }).fill(false));

    expect(emptied).toEqual([false, false, false, false, false, false, false, true]);
    expect(buffer).toEqual(bufferOf(72));
  });

  it("should fit three lines of 20 bytes with a shadow and the shadow of a fourth, as the reference counts them", () => {
    const [emptied, buffer] = writeAll(20, [true, false, true, false, true, false, true, false]);

    expect(emptied).toEqual([false, false, false, false, false, false, false, true]);
    expect(buffer).toEqual(bufferOf(72, { emptiedOnCopy: true }));
  });

  it("should not fit one outlined line of 20 bytes, as the reference counts it", () => {
    const [emptied, buffer] = writeAll(20, [true, true, true, true, true, true, true, true, false]);

    expect(emptied).toEqual([false, false, false, false, false, false, false, true, false]);
    expect(buffer).toEqual(bufferOf(144, { emptiedOnCopy: true }));
  });

  it("should empty the buffer among the nine prints of an outlined line from 8 bytes on, and not below", () => {
    const outlined = [true, true, true, true, true, true, true, true, false];

    expect(writeAll(7, outlined)[0]).not.toContain(true);
    expect(writeAll(8, outlined)[0]).toEqual([false, false, false, false, false, false, false, false, true]);
  });
});
