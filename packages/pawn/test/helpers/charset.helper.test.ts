import { describe, expect, it } from "vitest";

import { decodeText, encodeText, toGameByte, toGameCharacter } from "../../src/helpers/charset.helper.ts";



describe("toGameByte", () => {
  it("should give a character from the space to the tilde its ASCII number", () => {
    expect(toGameByte(" ")).toBe(32);
    expect(toGameByte("A")).toBe(65);
    expect(toGameByte("_")).toBe(95);
    expect(toGameByte("~")).toBe(126);
  });

  it("should give an accented letter the byte the game has it at", () => {
    expect(toGameByte("À")).toBe(128);
    expect(toGameByte("ß")).toBe(150);
    expect(toGameByte("à")).toBe(151);
    expect(toGameByte("é")).toBe(158);
    expect(toGameByte("ü")).toBe(172);
    expect(toGameByte("Ñ")).toBe(173);
    expect(toGameByte("ñ")).toBe(174);
    expect(toGameByte("¿")).toBe(175);
  });

  it("should give an inverted exclamation mark the byte of the caret, which the game draws it from", () => {
    expect(toGameByte("¡")).toBe(94);
    expect(toGameByte("^")).toBe(94);
  });

  it("should not give an accented letter the byte Windows has it at", () => {
    expect(toGameByte("é")).not.toBe(233);
    expect(toGameByte("ñ")).not.toBe(241);
  });

  it("should have no byte for a character the game's fonts do not hold", () => {
    expect(toGameByte("ã")).toBeNull();
    expect(toGameByte("Å")).toBeNull();
    expect(toGameByte("€")).toBeNull();
    expect(toGameByte("я")).toBeNull();
    expect(toGameByte("\n")).toBeNull();
    expect(toGameByte("\t")).toBeNull();
    expect(toGameByte("\x7F")).toBeNull();
    expect(toGameByte("😀")).toBeNull();
  });

  it("should have no byte for what is not one character", () => {
    expect(toGameByte("")).toBeNull();
    expect(toGameByte("ab")).toBeNull();
    expect(toGameByte("éé")).toBeNull();
    expect(toGameByte("e\u0301")).toBeNull();
  });
});

describe("toGameCharacter", () => {
  it("should give a byte from 32 to 126 its ASCII character", () => {
    expect(toGameCharacter(32)).toBe(" ");
    expect(toGameCharacter(65)).toBe("A");
    expect(toGameCharacter(126)).toBe("~");
  });

  it("should give a byte from 128 to 175 the accented letter the game draws", () => {
    expect(toGameCharacter(128)).toBe("À");
    expect(toGameCharacter(131)).toBe("Ä");
    expect(toGameCharacter(154)).toBe("ä");
    expect(toGameCharacter(158)).toBe("é");
    expect(toGameCharacter(174)).toBe("ñ");
    expect(toGameCharacter(175)).toBe("¿");
  });

  it("should have no character for a control byte, for 127 or for a byte above 175", () => {
    expect(toGameCharacter(0)).toBeNull();
    expect(toGameCharacter(10)).toBeNull();
    expect(toGameCharacter(31)).toBeNull();
    expect(toGameCharacter(127)).toBeNull();
    expect(toGameCharacter(176)).toBeNull();
    expect(toGameCharacter(233)).toBeNull();
    expect(toGameCharacter(255)).toBeNull();
  });

  it("should have no character for what is not a byte", () => {
    expect(toGameCharacter(-1)).toBeNull();
    expect(toGameCharacter(256)).toBeNull();
    expect(toGameCharacter(65.5)).toBeNull();
    expect(toGameCharacter(128.5)).toBeNull();
    expect(toGameCharacter(Number.NaN)).toBeNull();
  });

  it("should be the other way of the bytes, for every byte that has a character", () => {
    for (let byte = 0; byte < 256; byte++) {
      const character = toGameCharacter(byte);

      expect(character === null ? byte : toGameByte(character)).toBe(byte);
      expect(character === null).toBe(byte < 32 || byte === 127 || byte > 175);
    }
  });
});

describe("encodeText", () => {
  it("should turn a plain text into its ASCII bytes", () => {
    expect(encodeText("Score: 100%")).toEqual({ bytes: [83, 99, 111, 114, 101, 58, 32, 49, 48, 48, 37], rejected: [] });
  });

  it("should turn an accented letter into the game's byte for it", () => {
    expect(encodeText("Camión")).toEqual({ bytes: [67, 97, 109, 105, 166, 110], rejected: [] });
    expect(encodeText("¿Qué?")).toEqual({ bytes: [175, 81, 117, 158, 63], rejected: [] });
  });

  it("should turn an inverted exclamation mark into the byte the game draws it from", () => {
    expect(encodeText("¡Hola!")).toEqual({ bytes: [94, 72, 111, 108, 97, 33], rejected: [] });
  });

  it("should put a question mark in the place of a character the game has no byte for, and tell which", () => {
    expect(encodeText("São")).toEqual({ bytes: [83, 63, 111], rejected: ["ã"] });
    expect(encodeText("a\nb")).toEqual({ bytes: [97, 63, 98], rejected: ["\n"] });
  });

  it("should tell of a character once, however often it comes, and in the order of the text", () => {
    expect(encodeText("€1 ã €2 ã").rejected).toEqual(["€", "ã"]);
  });

  it("should take a character of two code units for one", () => {
    expect(encodeText("a😀b")).toEqual({ bytes: [97, 63, 98], rejected: ["😀"] });
  });

  it("should give no bytes for an empty text", () => {
    expect(encodeText("")).toEqual({ bytes: [], rejected: [] });
  });
});

describe("decodeText", () => {
  it("should turn bytes into the text they stand for", () => {
    expect(decodeText([67, 97, 109, 105, 166, 110])).toEqual({ text: "Camión", rejected: [] });
    expect(decodeText([126, 114, 126, 72, 80])).toEqual({ text: "~r~HP", rejected: [] });
  });

  it("should put a question mark in the place of a byte that stands for no character, and tell which", () => {
    expect(decodeText([65, 200, 66, 9, 200])).toEqual({ text: "A?B??", rejected: [200, 9] });
  });

  it("should give an empty text for no bytes", () => {
    expect(decodeText([])).toEqual({ text: "", rejected: [] });
  });

  it("should give back the text bytes were made from", () => {
    const text = "~y~¿Dónde está el ñandú? ÀÉÎÕ_100%";
    const { bytes } = encodeText(text);

    expect(decodeText(bytes).text).toBe(text.replace("Õ", "?"));
  });

  it("should give back a caret for an inverted exclamation mark, which is the same byte", () => {
    expect(decodeText(encodeText("¡Hola!").bytes)).toEqual({ text: "^Hola!", rejected: [] });
  });
});
