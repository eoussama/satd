import { describe, expect, it } from "vitest";

import { EGamePart } from "../../src/enums/game-part.enum.ts";



describe("the parts of a game", () => {
  it("should name each thing the editor reads, in the order it needs them", () => {
    expect(Object.entries(EGamePart)).toEqual([
      ["FONT_DATA", "font-data"],
      ["FONT_SHEETS", "font-sheets"],
      ["SPRITES", "sprites"],
      ["BUTTONS", "buttons"],
      ["SAMP_SPRITES", "samp-sprites"],
      ["MODELS", "models"],
    ]);
  });
});
