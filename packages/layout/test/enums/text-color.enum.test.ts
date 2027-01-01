import { describe, expect, it } from "vitest";

import { TOKEN_COLORS } from "../../src/consts/token.const.ts";
import { ETextColor } from "../../src/enums/text-color.enum.ts";



describe("the colors of a text", () => {
  it("should each be the letter of a token, and be all there are", () => {
    expect(ETextColor).toEqual({ RED: "r", GREEN: "g", BLUE: "b", YELLOW: "y", PURPLE: "p", WHITE: "w", BLACK: "l" });
    expect(new Set(Object.values(ETextColor).map(letter => TOKEN_COLORS[letter]))).toEqual(new Set(Object.values(TOKEN_COLORS)));
  });
});
