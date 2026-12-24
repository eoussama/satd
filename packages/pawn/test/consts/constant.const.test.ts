import { EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ALIGNMENT_NAMES, FONT_NAMES, PAWN_CONSTANTS } from "../../src/consts/constant.const.ts";



describe("the named constants", () => {
  it("should hold true and false as the cells they are", () => {
    expect(PAWN_CONSTANTS.true).toBe(1);
    expect(PAWN_CONSTANTS.false).toBe(0);
  });

  it("should number the fonts under each of the three sets of names open.mp has", () => {
    expect([PAWN_CONSTANTS.TEXT_DRAW_FONT_0, PAWN_CONSTANTS.TEXT_DRAW_FONT_1, PAWN_CONSTANTS.TEXT_DRAW_FONT_2, PAWN_CONSTANTS.TEXT_DRAW_FONT_3]).toEqual([0, 1, 2, 3]);
    expect([PAWN_CONSTANTS.TEXT_DRAW_FONT_BANK, PAWN_CONSTANTS.TEXT_DRAW_FONT_STANDARD, PAWN_CONSTANTS.TEXT_DRAW_FONT_SPACEAGE, PAWN_CONSTANTS.TEXT_DRAW_FONT_HEADING]).toEqual([0, 1, 2, 3]);
    expect([PAWN_CONSTANTS.TEXT_DRAW_FONT_BECKETT_REGULAR, PAWN_CONSTANTS.TEXT_DRAW_FONT_AHARONI_BOLD, PAWN_CONSTANTS.TEXT_DRAW_FONT_BANK_GOTHIC, PAWN_CONSTANTS.TEXT_DRAW_FONT_PRICEDOWN]).toEqual([0, 1, 2, 3]);
  });

  it("should not take the bank font for the bank gothic one", () => {
    expect(PAWN_CONSTANTS.TEXT_DRAW_FONT_BANK).toBe(0);
    expect(PAWN_CONSTANTS.TEXT_DRAW_FONT_BANK_GOTHIC).toBe(2);
  });

  it("should number the sprite font 4 and the model preview font 5 under both of their names", () => {
    expect(PAWN_CONSTANTS.TEXT_DRAW_FONT_SPRITE_DRAW).toBe(4);
    expect(PAWN_CONSTANTS.TEXT_DRAW_FONT_SPRITE).toBe(4);
    expect(PAWN_CONSTANTS.TEXT_DRAW_FONT_MODEL_PREVIEW).toBe(5);
    expect(PAWN_CONSTANTS.TEXT_DRAW_FONT_PREVIEW).toBe(5);
  });

  it("should number the alignments, with both spellings of center", () => {
    expect(PAWN_CONSTANTS.TEXT_DRAW_ALIGN_LEFT).toBe(1);
    expect(PAWN_CONSTANTS.TEXT_DRAW_ALIGN_CENTRE).toBe(2);
    expect(PAWN_CONSTANTS.TEXT_DRAW_ALIGN_CENTER).toBe(2);
    expect(PAWN_CONSTANTS.TEXT_DRAW_ALIGN_RIGHT).toBe(3);
  });

  it("should hold the two names open.mp has for what is not known", () => {
    expect(PAWN_CONSTANTS.UNKNOWN_TEXT_DRAW_FONT).toBe(-1);
    expect(PAWN_CONSTANTS.UNKNOWN_TEXT_DRAW_ALIGN).toBe(-1);
  });

  it("should hold 24 names in all", () => {
    expect(Object.keys(PAWN_CONSTANTS)).toHaveLength(24);
  });
});

describe("the names of the fonts", () => {
  it("should name every font with a constant that stands for it", () => {
    for (const font of Object.values(EFont)) {
      expect(PAWN_CONSTANTS[FONT_NAMES[font]]).toBe(font);
    }
  });

  it("should use the numbered names, and the names SA-MP has too for the two fonts that draw no text", () => {
    expect(Object.values(FONT_NAMES)).toEqual([
      "TEXT_DRAW_FONT_0",
      "TEXT_DRAW_FONT_1",
      "TEXT_DRAW_FONT_2",
      "TEXT_DRAW_FONT_3",
      "TEXT_DRAW_FONT_SPRITE_DRAW",
      "TEXT_DRAW_FONT_MODEL_PREVIEW",
    ]);
  });
});

describe("the names of the alignments", () => {
  it("should name every alignment with a constant that stands for it", () => {
    for (const alignment of Object.values(EAlignment)) {
      expect(PAWN_CONSTANTS[ALIGNMENT_NAMES[alignment]]).toBe(alignment);
    }
  });
});
