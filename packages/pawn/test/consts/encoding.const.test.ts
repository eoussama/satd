import { describe, expect, it } from "vitest";

import { CP1252_SPECIALS, FIRST_CP1252_SPECIAL_BYTE } from "../../src/consts/encoding.const.ts";



describe("the characters of Windows-1252 that differ from Unicode", () => {
  it("should fill the bytes from 128 to 159, each character once", () => {
    expect(FIRST_CP1252_SPECIAL_BYTE).toBe(128);
    expect(CP1252_SPECIALS).toHaveLength(32);
    expect(new Set(CP1252_SPECIALS).size).toBe(32);
  });

  it("should start with the euro sign and end with a capital y with two dots", () => {
    expect(CP1252_SPECIALS[0]).toBe("€");
    expect(CP1252_SPECIALS[31]).toBe("Ÿ");
  });

  it("should have the characters scripts show in the place of the game's accented letters", () => {
    expect(CP1252_SPECIALS[158 - 128]).toBe("ž");
    expect(CP1252_SPECIALS[135 - 128]).toBe("‡");
    expect(CP1252_SPECIALS[138 - 128]).toBe("Š");
  });

  it("should stand a control character in for each of the five bytes that have no character", () => {
    const controls = [...CP1252_SPECIALS].flatMap((character, index) => character.charCodeAt(0) < 0xA0 ? [index + 128] : []);

    expect(controls).toEqual([129, 141, 143, 144, 157]);

    for (const byte of controls) {
      expect(CP1252_SPECIALS.charCodeAt(byte - 128)).toBe(byte);
    }
  });
});
