import { describe, expect, it } from "vitest";

import { ACCENTS, FIRST_ACCENT_BYTE, INVERTED_EXCLAMATION, INVERTED_EXCLAMATION_BYTE, REPLACEMENT_BYTE } from "../../src/consts/charset.const.ts";



describe("the accented letters of the game", () => {
  it("should fill the bytes from 128 to 175, each letter once", () => {
    expect(FIRST_ACCENT_BYTE).toBe(128);
    expect(ACCENTS).toHaveLength(48);
    expect(new Set(ACCENTS).size).toBe(48);
  });

  it("should hold the capitals and the sharp s from 128 to 150", () => {
    expect(ACCENTS.slice(0, 23)).toBe("ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜß");
  });

  it("should hold the small letters from 151 to 172", () => {
    expect(ACCENTS.slice(23, 45)).toBe("àáâäæçèéêëìíîïòóôöùúûü");
  });

  it("should end with the two letters of Spanish and its question mark, from 173 to 175", () => {
    expect(ACCENTS.slice(45)).toBe("Ññ¿");
  });

  it("should put each small letter as far from its capital as every other, the sharp s aside", () => {
    for (let index = 0; index < 22; index++) {
      expect(ACCENTS[index + 23]).toBe(ACCENTS[index]?.toLowerCase());
    }
  });

  it("should hold letters that are one character each, written one way", () => {
    expect(ACCENTS.normalize("NFC")).toBe(ACCENTS);
    expect([...ACCENTS]).toHaveLength(ACCENTS.length);
  });

  it("should draw the inverted exclamation mark from the byte of the caret, and not hold it among the accented letters", () => {
    expect(INVERTED_EXCLAMATION).toBe("\u00A1");
    expect(String.fromCharCode(INVERTED_EXCLAMATION_BYTE)).toBe("^");
    expect(ACCENTS).not.toContain(INVERTED_EXCLAMATION);
  });

  it("should stand a question mark in for what has no byte", () => {
    expect(String.fromCharCode(REPLACEMENT_BYTE)).toBe("?");
  });
});
