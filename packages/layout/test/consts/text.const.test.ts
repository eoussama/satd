import { describe, expect, it } from "vitest";

import { LONG_KEY_TEXT, UNMATCHED_TILDE_TEXT } from "../../src/consts/text.const.ts";



describe("the messages of the client", () => {
  it("should be the two messages the client puts in place of a text, letter for letter", () => {
    expect(UNMATCHED_TILDE_TEXT).toBe("Error: unmatched tilde");
    expect(LONG_KEY_TEXT).toBe("Error: can't use k-codes in long string");
  });
});
