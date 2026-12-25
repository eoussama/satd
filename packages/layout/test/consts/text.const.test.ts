import { describe, expect, it } from "vitest";

import {
  LINE_GAP,
  LONG_KEY_TEXT,
  MAX_MEASURED_LENGTH,
  RIGHT_JUSTIFY_WRAP,
  TOKEN_LENGTH,
  UNMATCHED_TILDE_TEXT,
} from "../../src/consts/text.const.ts";



describe("the messages of the client", () => {
  it("should be the two messages the client puts in place of a text, letter for letter", () => {
    expect(UNMATCHED_TILDE_TEXT).toBe("Error: unmatched tilde");
    expect(LONG_KEY_TEXT).toBe("Error: can't use k-codes in long string");
  });
});

describe("the numbers of the line breaking", () => {
  it("should take a token for three bytes, and measure a copy of 399", () => {
    expect(TOKEN_LENGTH).toBe(3);
    expect(MAX_MEASURED_LENGTH).toBe(399);
  });

  it("should leave a gap of 2 under a line, and wrap text aligned to the right at the edge of the screen", () => {
    expect(LINE_GAP).toBe(2);
    expect(RIGHT_JUSTIFY_WRAP).toBe(0);
  });
});
