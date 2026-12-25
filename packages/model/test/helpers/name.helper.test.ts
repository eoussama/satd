import { describe, expect, it } from "vitest";

import { MAX_NAME_LENGTH } from "../../src/consts/limit.const.ts";
import { RESERVED_NAMES } from "../../src/consts/name.const.ts";
import { isVariableName } from "../../src/helpers/name.helper.ts";



/**
 * @description
 * A name of exactly as many characters as the compiler keeps
 */
const LONGEST = "a".repeat(MAX_NAME_LENGTH);

describe("isVariableName", () => {
  it("should take letters, digits, underscores and at signs", () => {
    for (const name of ["gLogo", "Textdraw0", "TextDraw1", "_hud_2", "td@", "a@b_9", "x", "Z", "__", "_0"]) {
      expect(isVariableName(name)).toBe(true);
    }
  });

  it("should refuse an empty name, a space and a character the compiler reads no name from", () => {
    for (const name of ["", " ", "my hud 1", " hud", "hud ", "hud-box", "hud.box", "hud[0]", "hud$", "año", "hud\n", "hud\u0000", "\uD83D\uDE00"]) {
      expect(isVariableName(name)).toBe(false);
    }
  });

  it("should refuse a digit in front", () => {
    expect(isVariableName("0box")).toBe(false);
    expect(isVariableName("9")).toBe(false);
    expect(isVariableName("box0")).toBe(true);
  });

  it("should refuse an at sign in front, which makes a variable public, and take one anywhere else", () => {
    expect(isVariableName("@hud")).toBe(false);
    expect(isVariableName("@")).toBe(false);
    expect(isVariableName("@@")).toBe(false);
    expect(isVariableName("_@hud")).toBe(true);
    expect(isVariableName("hud@")).toBe(true);
  });

  it("should refuse an underscore alone, and take two", () => {
    expect(isVariableName("_")).toBe(false);
    expect(isVariableName("__")).toBe(true);
  });

  it("should take as many characters as the compiler keeps, and refuse one more", () => {
    expect(LONGEST).toHaveLength(31);
    expect(isVariableName(LONGEST)).toBe(true);
    expect(isVariableName(`${LONGEST}a`)).toBe(false);
  });

  it("should refuse every name Pawn has a use for already", () => {
    for (const name of RESERVED_NAMES) {
      expect(isVariableName(name)).toBe(false);
    }
  });

  it("should tell such a name by its case, and take a name that only starts as one", () => {
    for (const name of ["New", "TRUE", "True", "Debug", "eos", "news", "static_", "_new", "cellmax2"]) {
      expect(isVariableName(name)).toBe(true);
    }
  });

  it("should not know the names an include declares", () => {
    expect(isVariableName("TextDrawCreate")).toBe(true);
    expect(isVariableName("MAX_PLAYERS")).toBe(true);
    expect(isVariableName("playerid")).toBe(true);
  });
});
