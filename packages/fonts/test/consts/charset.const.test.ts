import { describe, expect, it } from "vitest";

import {
  ACCENTED_CHARACTERS,
  BYTE_STAND_IN_BASE,
  FIRST_ACCENTED_BYTE,
  INVERTED_EXCLAMATION,
  INVERTED_EXCLAMATION_BYTE,
} from "../../src/consts/charset.const.ts";



describe("the character set", () => {
  it("should have the 23 accented capitals with the sharp s, the 22 accented small letters, the two n with a tilde and the inverted question mark", () => {
    expect(ACCENTED_CHARACTERS.slice(0, 23)).toBe("ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜß");
    expect(ACCENTED_CHARACTERS.slice(23, 45)).toBe("àáâäæçèéêëìíîïòóôöùúûü");
    expect(ACCENTED_CHARACTERS.slice(45)).toBe("Ññ¿");
  });

  it("should fill the bytes from 128 to 175, one character of one code unit to a byte", () => {
    expect(FIRST_ACCENTED_BYTE).toBe(128);
    expect(ACCENTED_CHARACTERS).toHaveLength(48);
    expect([...ACCENTED_CHARACTERS]).toHaveLength(48);
  });

  it("should have no accented character twice", () => {
    expect(new Set(ACCENTED_CHARACTERS).size).toBe(48);
  });

  it("should have each small letter 23 bytes after its capital, the sharp s having none", () => {
    for (let place = 0; place < 22; place++) {
      expect(ACCENTED_CHARACTERS.charAt(place + 23)).toBe(ACCENTED_CHARACTERS.charAt(place).toLowerCase());
    }
  });

  it("should draw the inverted exclamation mark with the byte of the caret", () => {
    expect(INVERTED_EXCLAMATION).toBe("\u00A1");
    expect(INVERTED_EXCLAMATION_BYTE).toBe("^".charCodeAt(0));
  });

  it("should stand in for the bytes with no character in the private use area", () => {
    expect(BYTE_STAND_IN_BASE + 176).toBe(0xE0B0);
    expect(BYTE_STAND_IN_BASE + 255).toBe(0xE0FF);
    expect(BYTE_STAND_IN_BASE).toBeGreaterThanOrEqual(0xE000);
    expect(BYTE_STAND_IN_BASE + 255).toBeLessThanOrEqual(0xF8FF);
  });
});
