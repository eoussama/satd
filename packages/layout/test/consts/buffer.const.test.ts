import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER, FONT_BUFFER_ROOM, PRINT_ALIGNMENT, PRINT_STATE_SIZE } from "../../src/consts/buffer.const.ts";



describe("the font buffer", () => {
  it("should be emptied from 460 bytes in use on, which leaves 52 of its 512 free", () => {
    expect(FONT_BUFFER_ROOM).toBe(460);
    expect(512 - FONT_BUFFER_ROOM).toBe(52);
  });

  it("should hold 48 bytes of state in front of the text of a print, at a multiple of 4 bytes", () => {
    expect(PRINT_STATE_SIZE).toBe(48);
    expect(PRINT_ALIGNMENT).toBe(4);
  });

  it("should be empty for the first TextDraw of a frame, and not have ended on a copy", () => {
    expect(EMPTY_FONT_BUFFER).toEqual({ used: 0, sheet: null, endsOnCopy: false, emptiedOnCopy: false });
  });
});
