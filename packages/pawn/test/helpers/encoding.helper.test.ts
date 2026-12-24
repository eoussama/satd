import { describe, expect, it } from "vitest";

import { EncodingError } from "../../src/errors/encoding.error.ts";
import { encodeCp1252, toCp1252Byte, toCp1252Character } from "../../src/helpers/encoding.helper.ts";



describe("toCp1252Byte", () => {
  it("should give an ASCII character its own number", () => {
    expect(toCp1252Byte("A")).toBe(65);
    expect(toCp1252Byte("\n")).toBe(10);
    expect(toCp1252Byte("\0")).toBe(0);
    expect(toCp1252Byte("\x7F")).toBe(127);
  });

  it("should give a character from 160 to 255 its own number", () => {
    expect(toCp1252Byte("\xA0")).toBe(160);
    expect(toCp1252Byte("®")).toBe(174);
    expect(toCp1252Byte("é")).toBe(233);
    expect(toCp1252Byte("ÿ")).toBe(255);
  });

  it("should give a character Windows-1252 has below 160 the byte it has it at", () => {
    expect(toCp1252Byte("€")).toBe(128);
    expect(toCp1252Byte("ž")).toBe(158);
    expect(toCp1252Byte("Ÿ")).toBe(159);
    expect(toCp1252Byte("\x81")).toBe(129);
    expect(toCp1252Byte("\x9D")).toBe(157);
  });

  it("should have no byte for what Windows-1252 does not have", () => {
    expect(toCp1252Byte("\x80")).toBeNull();
    expect(toCp1252Byte("\x9F")).toBeNull();
    expect(toCp1252Byte("Ā")).toBeNull();
    expect(toCp1252Byte("я")).toBeNull();
    expect(toCp1252Byte("😀")).toBeNull();
    expect(toCp1252Byte("")).toBeNull();
    expect(toCp1252Byte("ab")).toBeNull();
  });
});

describe("toCp1252Character", () => {
  it("should give the character Windows-1252 has at a byte", () => {
    expect(toCp1252Character(65)).toBe("A");
    expect(toCp1252Character(128)).toBe("€");
    expect(toCp1252Character(158)).toBe("ž");
    expect(toCp1252Character(174)).toBe("®");
    expect(toCp1252Character(255)).toBe("ÿ");
  });

  it("should be the other way of the bytes, for every byte", () => {
    for (let byte = 0; byte < 256; byte++) {
      expect(toCp1252Byte(toCp1252Character(byte))).toBe(byte);
    }
  });
});

describe("encodeCp1252", () => {
  it("should turn ASCII code into the same bytes", () => {
    expect(encodeCp1252("new Text:td;\r\n")).toEqual([null, new Uint8Array([110, 101, 119, 32, 84, 101, 120, 116, 58, 116, 100, 59, 13, 10])]);
  });

  it("should turn the characters of Windows-1252 into one byte each", () => {
    expect(encodeCp1252("Cami¦n ž€")).toEqual([null, new Uint8Array([67, 97, 109, 105, 166, 110, 32, 158, 128])]);
  });

  it("should turn an empty text into no bytes", () => {
    expect(encodeCp1252("")).toEqual([null, new Uint8Array(0)]);
  });

  it("should tell the first character that has no byte, and where it is", () => {
    const [error, bytes] = encodeCp1252("ab я ж");

    expect(bytes).toBeNull();
    expect(error).toBeInstanceOf(EncodingError);
    expect(error?.character).toBe("я");
    expect(error?.index).toBe(3);
  });

  it("should refuse a character of two code units as one character", () => {
    const [error] = encodeCp1252("a😀");

    expect(error?.character).toBe("😀");
    expect(error?.index).toBe(1);
  });
});
