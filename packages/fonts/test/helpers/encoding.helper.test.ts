import { describe, expect, it } from "vitest";

import { decodeText, encodeText, getByteLength } from "../../src/helpers/encoding.helper.ts";



/**
 * @description
 * The characters of the ASCII range that can be seen, from the space to the tilde
 */
const ASCII = Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)).join("");

/**
 * @description
 * List the whole numbers from one to another
 *
 * @param first - The first number
 * @param last - The last number
 * @returns Every whole number from the first to the last
 */
function range(first: number, last: number): Array<number> {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

describe("encodeText", () => {
  it("should give an empty text no bytes", () => {
    expect(encodeText("")).toEqual({ bytes: [], unencodable: [] });
  });

  it("should give every ASCII character the byte of its number", () => {
    expect(encodeText(ASCII)).toEqual({ bytes: range(32, 126), unencodable: [] });
  });

  it("should keep tokens as they are written", () => {
    expect(encodeText("~r~Hello_~n~").bytes).toEqual([126, 114, 126, 72, 101, 108, 108, 111, 95, 126, 110, 126]);
  });

  it("should give the accented capitals and the sharp s the bytes from 128 to 150", () => {
    expect(encodeText("ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜß")).toEqual({ bytes: range(128, 150), unencodable: [] });
  });

  it("should give the accented small letters the bytes from 151 to 172", () => {
    expect(encodeText("àáâäæçèéêëìíîïòóôöùúûü")).toEqual({ bytes: range(151, 172), unencodable: [] });
  });

  it("should give the two n with a tilde and the inverted question mark the bytes from 173 to 175", () => {
    expect(encodeText("Ññ¿")).toEqual({ bytes: [173, 174, 175], unencodable: [] });
  });

  it("should give the e with an acute accent byte 158, not the 233 it has in Windows-1252", () => {
    expect(encodeText("é").bytes).toEqual([158]);
  });

  it("should give the inverted exclamation mark the byte of the caret", () => {
    expect(encodeText("¡Hola!")).toEqual({ bytes: [94, 72, 111, 108, 97, 33], unencodable: [] });
    expect(encodeText("^").bytes).toEqual([94]);
  });

  it("should give a control character the byte of its number", () => {
    expect(encodeText("\u0001\t\n\r\u001F\u007F")).toEqual({ bytes: [1, 9, 10, 13, 31, 127], unencodable: [] });
  });

  it("should give the stand-in of a byte from 176 up that byte", () => {
    expect(encodeText("\uE0B0\uE0C8\uE0FF")).toEqual({ bytes: [176, 200, 255], unencodable: [] });
  });

  it("should tell the characters that have no byte, and leave them out", () => {
    expect(encodeText("a€b")).toEqual({ bytes: [97, 98], unencodable: [{ index: 1, character: "€" }] });
  });

  it("should have no byte for the letters Windows-1252 has and the game does not", () => {
    const letters = "ÃÅÐÕ×ØÝÞãåðõ÷øýþÿ";

    expect(encodeText(letters)).toEqual({
      bytes: [],
      unencodable: [...letters].map((character, index) => ({ index, character })),
    });
  });

  it("should have no byte for the signs between the ASCII characters and the accented letters, but for two", () => {
    const signs = range(0x80, 0xBF).map(code => String.fromCharCode(code)).join("");

    expect(encodeText(signs).bytes).toEqual([94, 175]);
    expect(encodeText(signs).unencodable).toHaveLength(62);
  });

  it("should have no byte for the acute accent and the masculine ordinal, which the stock sheets do not draw where the game's own table sends them", () => {
    expect(encodeText("\u00B4")).toEqual({ bytes: [], unencodable: [{ index: 0, character: "\u00B4" }] });
    expect(encodeText("\u00BA")).toEqual({ bytes: [], unencodable: [{ index: 0, character: "\u00BA" }] });
    expect(encodeText("n\u00BA 1").bytes).toEqual([110, 32, 49]);
  });

  it("should not give the inverted exclamation mark byte 176, where the game's own table has it and the stock sheets hold a digit", () => {
    expect(encodeText("\u00A1").bytes).not.toEqual([176]);
    expect(encodeText("\u00A1").bytes).toEqual([94]);
  });

  it("should have no byte for letters of other alphabets", () => {
    expect(encodeText("Жλあ")).toEqual({
      bytes: [],
      unencodable: [{ index: 0, character: "Ж" }, { index: 1, character: "λ" }, { index: 2, character: "あ" }],
    });
  });

  it("should tell a character outside the basic plane once, and count its two code units in the places after it", () => {
    expect(encodeText("a😀b€")).toEqual({
      bytes: [97, 98],
      unencodable: [{ index: 1, character: "😀" }, { index: 4, character: "€" }],
    });
  });

  it("should tell half of a pair of surrogates as a character with no byte", () => {
    expect(encodeText("a\uD83Db")).toEqual({ bytes: [97, 98], unencodable: [{ index: 1, character: "\uD83D" }] });
  });

  it("should not put an accent together with the letter before it", () => {
    expect(encodeText("e\u0301")).toEqual({ bytes: [101], unencodable: [{ index: 1, character: "\u0301" }] });
  });

  it("should have no byte for the character U+0000, since a zero byte ends a text", () => {
    expect(encodeText("a\u0000b")).toEqual({ bytes: [97, 98], unencodable: [{ index: 1, character: "\u0000" }] });
  });

  it("should have no byte for the private use characters next to the stand-ins", () => {
    expect(encodeText("\uE0AF\uE100\uE000").bytes).toEqual([]);
    expect(encodeText("\uE0AF\uE100\uE000").unencodable).toHaveLength(3);
  });
});

describe("decodeText", () => {
  it("should give no bytes an empty text", () => {
    expect(decodeText([])).toBe("");
  });

  it("should give the bytes from 32 to 126 their ASCII characters", () => {
    expect(decodeText(range(32, 126))).toBe(ASCII);
  });

  it("should give the bytes from 128 to 175 their accented characters", () => {
    expect(decodeText(range(128, 150))).toBe("ÀÁÂÄÆÇÈÉÊËÌÍÎÏÒÓÔÖÙÚÛÜß");
    expect(decodeText(range(151, 172))).toBe("àáâäæçèéêëìíîïòóôöùúûü");
    expect(decodeText([173, 174, 175])).toBe("Ññ¿");
  });

  it("should give a byte below 32 and byte 127 the control character of that number", () => {
    expect(decodeText([1, 9, 10, 13, 31, 127])).toBe("\u0001\t\n\r\u001F\u007F");
  });

  it("should give a byte from 176 up its stand-in", () => {
    expect(decodeText([176, 200, 255])).toBe("\uE0B0\uE0C8\uE0FF");
  });

  it("should give the byte of the caret back as a caret", () => {
    expect(decodeText([94])).toBe("^");
  });

  it("should give the bytes the game's own table has three more signs at back as what a font draws from them, not as those signs", () => {
    expect(decodeText([176])).toBe("\uE0B0");
    expect(decodeText([177])).toBe("\uE0B1");
    expect(decodeText([95])).toBe("_");
    expect(decodeText([176, 177, 95])).not.toMatch(/[\u00A1\u00B4\u00BA]/);
  });

  it("should end the text at the first zero byte", () => {
    expect(decodeText([72, 105, 0, 33, 0, 33])).toBe("Hi");
    expect(decodeText([0, 72, 105])).toBe("");
  });

  it("should keep the low 8 bits of what it is given", () => {
    expect(decodeText([256 + 72, 0x20AC, -1])).toBe("H\u00FC\uE0FF");
    expect(decodeText([72, 256, 105])).toBe("H");
  });

  it("should read the bytes of a typed array as well as those of a list", () => {
    expect(decodeText(Uint8Array.of(162, 72, 111, 108, 97, 33))).toBe("íHola!");
  });

  it("should give one code unit for each byte", () => {
    expect(decodeText(range(1, 255))).toHaveLength(255);
  });
});

describe("the two together", () => {
  it("should give every byte from 1 to 255 back", () => {
    expect(encodeText(decodeText(range(1, 255)))).toEqual({ bytes: range(1, 255), unencodable: [] });
  });

  it("should give a text of the game's set back", () => {
    const text = "~y~¿Qué tal, señor? ~w~Ça va très bien, Füße & Æther: 100% [OK]";

    expect(decodeText(encodeText(text).bytes)).toBe(text);
  });

  it("should give an inverted exclamation mark back as the caret that draws it", () => {
    expect(decodeText(encodeText("¡Hola!").bytes)).toBe("^Hola!");
  });
});

describe("getByteLength", () => {
  it("should return 0 for an empty text", () => {
    expect(getByteLength("")).toBe(0);
  });

  it("should count one byte for each character of the game's set", () => {
    expect(getByteLength("Hello")).toBe(5);
    expect(getByteLength("¿Qué?")).toBe(5);
    expect(getByteLength("~r~¡Ñandú!")).toBe(10);
  });

  it("should count a text of the game's set as long as it is in code units", () => {
    const text = decodeText(range(1, 255));

    expect(getByteLength(text)).toBe(text.length);
  });

  it("should not count the characters that have no byte", () => {
    expect(getByteLength("a€b")).toBe(2);
    expect(getByteLength("😀")).toBe(0);
  });

  it("should count 799 bytes for a text at the game's limit, whatever its characters", () => {
    expect(getByteLength("é".repeat(799))).toBe(799);
  });
});
