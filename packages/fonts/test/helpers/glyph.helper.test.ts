import type { IFontData } from "../../src/types/font-data.type.ts";
import type { IFontSource } from "../../src/types/font-source.type.ts";

import { EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { FONT_SOURCES } from "../../src/consts/font-source.const.ts";
import { getGlyph, getGlyphWidth, hasGlyph, toGlyphId } from "../../src/helpers/glyph.helper.ts";



/**
 * @description
 * The two fonts that read their sheet directly
 */
const MAIN_FONTS: ReadonlyArray<IFontSource> = [FONT_SOURCES[EFont.GOTHIC], FONT_SOURCES[EFont.SUBTITLES]];

/**
 * @description
 * The two fonts that read their sheet through the remap
 */
const SUBFONTS: ReadonlyArray<IFontSource> = [FONT_SOURCES[EFont.MENU], FONT_SOURCES[EFont.PRICEDOWN]];

/**
 * @description
 * The four fonts
 */
const FONTS: ReadonlyArray<IFontSource> = [...MAIN_FONTS, ...SUBFONTS];

/**
 * @description
 * Font data with made-up widths: a slot's width is its number in the first table, and 1000 more in the second
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => slot), unproportional: 500, replacementSpace: 600 },
    { widths: Array.from({ length: 208 }, (_, slot) => 1000 + slot), unproportional: 1500, replacementSpace: 1600 },
  ],
};

/**
 * @description
 * The byte of a character of the ASCII range
 *
 * @param character - The character
 * @returns Its byte
 */
function byteOf(character: string): number {
  return character.charCodeAt(0);
}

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

describe("toGlyphId", () => {
  it("should take 32 from a byte", () => {
    expect(toGlyphId(32)).toBe(0);
    expect(toGlyphId(65)).toBe(33);
    expect(toGlyphId(95)).toBe(63);
    expect(toGlyphId(255)).toBe(223);
  });

  it("should wrap a byte below 32 around to the top of the 8 bits", () => {
    expect(toGlyphId(31)).toBe(255);
    expect(toGlyphId(10)).toBe(234);
    expect(toGlyphId(0)).toBe(224);
  });
});

describe("getGlyph", () => {
  it("should draw nothing for a space, and read the width of slot 0", () => {
    for (const source of FONTS) {
      expect(getGlyph(source, byteOf(" "))).toEqual({ slot: 0, cell: null });
    }
  });

  it("should take an underscore for a blank in every font", () => {
    for (const source of FONTS) {
      expect(getGlyph(source, byteOf("_"))).toEqual({ slot: 0, cell: null });
    }
  });

  describe("in fonts 0 and 1", () => {
    it("should read every byte up to 187 at the slot of its glyph id", () => {
      const bytes = range(33, 187).filter(byte => byte !== byteOf("_") && byte !== 177);

      for (const source of MAIN_FONTS) {
        for (const byte of bytes) {
          expect(getGlyph(source, byte)).toEqual({ slot: byte - 32, cell: byte - 32 });
        }
      }
    });

    it("should tell a capital from its small letter", () => {
      for (const source of MAIN_FONTS) {
        expect(getGlyph(source, byteOf("A"))).toEqual({ slot: 33, cell: 33 });
        expect(getGlyph(source, byteOf("a"))).toEqual({ slot: 65, cell: 65 });
      }
    });

    it("should send byte 177 to slot 64", () => {
      for (const source of MAIN_FONTS) {
        expect(getGlyph(source, 177)).toEqual({ slot: 64, cell: 64 });
      }
    });

    it("should take every byte above 187 for a blank", () => {
      for (const source of MAIN_FONTS) {
        for (const byte of range(188, 255)) {
          expect(getGlyph(source, byte)).toEqual({ slot: 0, cell: null });
        }
      }
    });

    it("should take every byte below 32 for a blank", () => {
      for (const source of MAIN_FONTS) {
        for (const byte of range(0, 31)) {
          expect(getGlyph(source, byte)).toEqual({ slot: 0, cell: null });
        }
      }
    });
  });

  describe("in fonts 2 and 3", () => {
    it("should send the digits to slots 144 to 153", () => {
      for (const source of SUBFONTS) {
        for (const digit of range(0, 9)) {
          expect(getGlyph(source, byteOf("0") + digit)).toEqual({ slot: 144 + digit, cell: 144 + digit });
        }
      }
    });

    it("should send a capital and its small letter to the same slot, from 155 to 180", () => {
      for (const source of SUBFONTS) {
        for (const letter of range(0, 25)) {
          expect(getGlyph(source, byteOf("A") + letter)).toEqual({ slot: 155 + letter, cell: 155 + letter });
          expect(getGlyph(source, byteOf("a") + letter)).toEqual({ slot: 155 + letter, cell: 155 + letter });
        }
      }
    });

    it("should send the accented capitals and the sharp s to slots 181 to 203", () => {
      for (const source of SUBFONTS) {
        for (const letter of range(0, 22)) {
          expect(getGlyph(source, 128 + letter)).toEqual({ slot: 181 + letter, cell: 181 + letter });
        }
      }
    });

    it("should send the accented small letters to the slots of their capitals, from 181 to 202", () => {
      for (const source of SUBFONTS) {
        for (const letter of range(0, 21)) {
          expect(getGlyph(source, 151 + letter)).toEqual({ slot: 181 + letter, cell: 181 + letter });
        }
      }
    });

    it("should send both forms of the n with a tilde to slot 204, and the inverted question mark to 205", () => {
      for (const source of SUBFONTS) {
        expect(getGlyph(source, 173)).toEqual({ slot: 204, cell: 204 });
        expect(getGlyph(source, 174)).toEqual({ slot: 204, cell: 204 });
        expect(getGlyph(source, 175)).toEqual({ slot: 205, cell: 205 });
      }
    });

    it("should send the ampersand, the question mark and the caret to cells of the upper rows", () => {
      for (const source of SUBFONTS) {
        expect(getGlyph(source, byteOf("&"))).toEqual({ slot: 10, cell: 10 });
        expect(getGlyph(source, byteOf("?"))).toEqual({ slot: 91, cell: 91 });
        expect(getGlyph(source, byteOf("^"))).toEqual({ slot: 32, cell: 32 });
      }
    });

    it("should read the punctuation the remap leaves alone at the slot of its glyph id", () => {
      for (const source of SUBFONTS) {
        for (const character of "\"#%*+,-/;<=>@[\\]`{|}") {
          expect(getGlyph(source, byteOf(character))).toEqual({ slot: byteOf(character) - 32, cell: byteOf(character) - 32 });
        }
      }
    });

    it("should read byte 127, the one between the letters and the accented letters, at slot 95", () => {
      for (const source of SUBFONTS) {
        expect(getGlyph(source, 127)).toEqual({ slot: 95, cell: 95 });
      }
    });

    it("should read the bytes from 176 to 239 directly, at slots 144 to 207", () => {
      for (const source of SUBFONTS) {
        for (const byte of range(176, 239)) {
          expect(getGlyph(source, byte)).toEqual({ slot: byte - 32, cell: byte - 32 });
        }
      }
    });

    it("should give a byte below 32 a slot past the sheet, and draw from there", () => {
      for (const source of SUBFONTS) {
        expect(getGlyph(source, 0)).toEqual({ slot: 224, cell: 224 });
        expect(getGlyph(source, 10)).toEqual({ slot: 234, cell: 234 });
        expect(getGlyph(source, 31)).toEqual({ slot: 255, cell: 255 });
      }
    });

    it("should give a byte above 240 a slot past the sheet, and draw from there", () => {
      for (const source of SUBFONTS) {
        for (const byte of range(241, 255)) {
          expect(getGlyph(source, byte)).toEqual({ slot: byte - 32, cell: byte - 32 });
        }
      }
    });
  });

  describe("in font 2", () => {
    const source = FONT_SOURCES[EFont.MENU];

    it("should leave alone what only font 3 remaps", () => {
      for (const character of "!$'().:") {
        expect(getGlyph(source, byteOf(character))).toEqual({ slot: byteOf(character) - 32, cell: byteOf(character) - 32 });
      }
    });

    it("should draw byte 240 from past the sheet, at slot 208", () => {
      expect(getGlyph(source, 240)).toEqual({ slot: 208, cell: 208 });
    });
  });

  describe("in font 3", () => {
    const source = FONT_SOURCES[EFont.PRICEDOWN];

    it("should send the dollar sign, the apostrophe, the parentheses, the period and the colon to its own cells", () => {
      expect(getGlyph(source, byteOf("$"))).toEqual({ slot: 93, cell: 93 });
      expect(getGlyph(source, byteOf("'"))).toEqual({ slot: 206, cell: 206 });
      expect(getGlyph(source, byteOf("("))).toEqual({ slot: 94, cell: 94 });
      expect(getGlyph(source, byteOf(")"))).toEqual({ slot: 95, cell: 95 });
      expect(getGlyph(source, byteOf("."))).toEqual({ slot: 207, cell: 207 });
      expect(getGlyph(source, byteOf(":"))).toEqual({ slot: 154, cell: 154 });
    });

    it("should read the width of the exclamation mark at slot 208 and draw cell 0 for it", () => {
      expect(getGlyph(source, byteOf("!"))).toEqual({ slot: 208, cell: 0 });
    });

    it("should make the same of byte 240, whose glyph id is 208", () => {
      expect(getGlyph(source, 240)).toEqual({ slot: 208, cell: 0 });
    });
  });

  it("should keep to the 8 bits of a byte", () => {
    for (const source of FONTS) {
      expect(getGlyph(source, 256 + byteOf("A"))).toEqual(getGlyph(source, byteOf("A")));
    }
  });
});

describe("hasGlyph", () => {
  it("should return true for a letter in every font", () => {
    for (const source of FONTS) {
      expect(hasGlyph(source, byteOf("A"))).toBe(true);
      expect(hasGlyph(source, byteOf("z"))).toBe(true);
    }
  });

  it("should return false for a space and for an underscore, which are blanks", () => {
    for (const source of FONTS) {
      expect(hasGlyph(source, byteOf(" "))).toBe(false);
      expect(hasGlyph(source, byteOf("_"))).toBe(false);
    }
  });

  it("should return false for a tilde, which the game never draws", () => {
    for (const source of FONTS) {
      expect(hasGlyph(source, byteOf("~"))).toBe(false);
    }
  });

  it("should return true for the accented letters in every font", () => {
    for (const source of FONTS) {
      for (const byte of range(128, 175)) {
        expect(hasGlyph(source, byte)).toBe(true);
      }
    }
  });

  it("should return false for a byte above 187 in fonts 0 and 1, and true up to 239 in fonts 2 and 3", () => {
    for (const byte of range(188, 239)) {
      for (const source of MAIN_FONTS) {
        expect(hasGlyph(source, byte)).toBe(false);
      }

      for (const source of SUBFONTS) {
        expect(hasGlyph(source, byte)).toBe(true);
      }
    }
  });

  it("should return false for a byte whose slot is past the sheet", () => {
    for (const source of SUBFONTS) {
      expect(hasGlyph(source, 10)).toBe(false);
      expect(hasGlyph(source, 250)).toBe(false);
    }

    expect(hasGlyph(FONT_SOURCES[EFont.MENU], 240)).toBe(false);
  });

  it("should return true for the exclamation mark of font 3, which is drawn from cell 0", () => {
    expect(hasGlyph(FONT_SOURCES[EFont.PRICEDOWN], byteOf("!"))).toBe(true);
    expect(hasGlyph(FONT_SOURCES[EFont.PRICEDOWN], 240)).toBe(true);
  });
});

describe("getGlyphWidth", () => {
  describe("with proportional on", () => {
    it("should read the width of a glyph at its slot, in the table of its font", () => {
      const byte = byteOf("A");

      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.GOTHIC], getGlyph(FONT_SOURCES[EFont.GOTHIC], byte), true)).toBe(33);
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.SUBTITLES], getGlyph(FONT_SOURCES[EFont.SUBTITLES], byte), true)).toBe(1033);
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.MENU], getGlyph(FONT_SOURCES[EFont.MENU], byte), true)).toBe(155);
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.PRICEDOWN], getGlyph(FONT_SOURCES[EFont.PRICEDOWN], byte), true)).toBe(1155);
    });

    it("should move the pen by the width of slot 0 for a blank", () => {
      for (const character of " _") {
        expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.GOTHIC], getGlyph(FONT_SOURCES[EFont.GOTHIC], byteOf(character)), true)).toBe(0);
        expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.PRICEDOWN], getGlyph(FONT_SOURCES[EFont.PRICEDOWN], byteOf(character)), true)).toBe(1000);
      }
    });

    it("should read the last width of a table at slot 207", () => {
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.MENU], { slot: 207, cell: 207 }, true)).toBe(207);
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.PRICEDOWN], { slot: 207, cell: 207 }, true)).toBe(1207);
    });

    it("should read the replacement space value for the exclamation mark of font 3", () => {
      const source = FONT_SOURCES[EFont.PRICEDOWN];

      expect(getGlyphWidth(DATA, source, getGlyph(source, byteOf("!")), true)).toBe(1600);
    });

    it("should read the replacement space value at slot 208 and the unproportional width at slot 209", () => {
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.MENU], getGlyph(FONT_SOURCES[EFont.MENU], 240), true)).toBe(600);
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.MENU], getGlyph(FONT_SOURCES[EFont.MENU], 241), true)).toBe(500);
      expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.PRICEDOWN], getGlyph(FONT_SOURCES[EFont.PRICEDOWN], 241), true)).toBe(1500);
    });

    it("should read on into the second table for a slot past the end of the first", () => {
      const source = FONT_SOURCES[EFont.MENU];

      expect(getGlyphWidth(DATA, source, getGlyph(source, 242), true)).toBe(1000);
      expect(getGlyphWidth(DATA, source, getGlyph(source, 0), true)).toBe(1014);
      expect(getGlyphWidth(DATA, source, getGlyph(source, 31), true)).toBe(1045);
    });

    it("should return null for a slot past the end of the second table, where no font data lies", () => {
      const source = FONT_SOURCES[EFont.PRICEDOWN];

      expect(getGlyphWidth(DATA, source, getGlyph(source, 242), true)).toBeNull();
      expect(getGlyphWidth(DATA, source, getGlyph(source, 0), true)).toBeNull();
      expect(getGlyphWidth(DATA, source, getGlyph(source, 31), true)).toBeNull();
    });

    it("should return null where a table has no width for the slot", () => {
      const empty: IFontData = { tables: [{ ...DATA.tables[0], widths: [] }, DATA.tables[1]] };

      expect(getGlyphWidth(empty, FONT_SOURCES[EFont.GOTHIC], { slot: 33, cell: 33 }, true)).toBeNull();
    });
  });

  describe("with proportional off", () => {
    it("should give every glyph the unproportional width of its table", () => {
      for (const byte of [byteOf("A"), byteOf("i"), byteOf(" "), byteOf("_"), 200]) {
        expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.GOTHIC], getGlyph(FONT_SOURCES[EFont.GOTHIC], byte), false)).toBe(500);
        expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.MENU], getGlyph(FONT_SOURCES[EFont.MENU], byte), false)).toBe(500);
        expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.SUBTITLES], getGlyph(FONT_SOURCES[EFont.SUBTITLES], byte), false)).toBe(1500);
        expect(getGlyphWidth(DATA, FONT_SOURCES[EFont.PRICEDOWN], getGlyph(FONT_SOURCES[EFont.PRICEDOWN], byte), false)).toBe(1500);
      }
    });

    it("should give it to a glyph whose slot is past both tables too", () => {
      const source = FONT_SOURCES[EFont.PRICEDOWN];

      expect(getGlyphWidth(DATA, source, getGlyph(source, 0), false)).toBe(1500);
    });
  });
});
