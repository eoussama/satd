import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TFont, TTextDrawInit } from "@satd/model";

import type { IFontState } from "../../src/types/font-state.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet, FONT_SOURCES } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { getAdvance, toFontState } from "../../src/helpers/font-state.helper.ts";



/**
 * @description
 * A screen the size of the canvas, where a letter size of 1 across is a scale of 1
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * The screen most of the worked examples of the reference are on
 */
const FULL_HD: IScreen = { width: 1920, height: 1080 };

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * The made-up font data, with the few widths of the second table that the reference quotes in its examples:
 * those of a space, of the capital A, and of the letters of Hello
 */
const QUOTED: IFontData = {
  tables: [
    DATA.tables[0],
    {
      ...DATA.tables[1],
      widths: DATA.tables[1].widths.map((width, slot) => new Map([[0, 15], [33, 22], [40, 22], [69, 19], [76, 9], [79, 21]]).get(slot) ?? width),
    },
  ],
};

/**
 * @description
 * Make a TextDraw from what differs from the defaults
 *
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "a", ...init });
}

/**
 * @description
 * Set the font state for a TextDraw whose font draws text
 *
 * @param init - Whatever differs from the defaults
 * @param data - The widths of the glyphs
 * @param screen - The screen the text is printed on
 * @returns The state of the font code
 */
function stateOf(init: Partial<TTextDrawInit> = {}, data: IFontData = DATA, screen: IScreen = CANVAS): IFontState {
  const state = toFontState(make({ letterSize: { x: 1, y: 1 }, shadow: 0, ...init }), data, screen);

  invariant(isDefined(state), "the font draws text");

  return state;
}

/**
 * @description
 * Set the font state for a sprite that holds no texture slot, which the client prints the text of
 *
 * @param init - Whatever differs from a sprite with a letter size of 1 by 1 and no shadow
 * @returns The state of the font code
 */
function slotlessOf(init: Partial<TTextDrawInit> = {}): IFontState {
  const state = toFontState(make({ letterSize: { x: 1, y: 1 }, shadow: 0, font: EFont.SPRITE, ...init }), DATA, CANVAS, {}, false);

  invariant(isDefined(state), "the client prints the text");

  return state;
}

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

describe("toFontState", () => {
  it("should set what the client sets from a TextDraw", () => {
    const textdraw = make({
      letterSize: { x: 0.48, y: 1.12 },
      textSize: { x: 160, y: 60 },
      alignment: EAlignment.CENTER,
      color: 0x11223344,
      useBox: true,
      boxColor: 0x55667788,
      backgroundColor: 0x99AABBCC,
      proportional: false,
      shadow: 3,
      font: EFont.PRICEDOWN,
    });

    expect(toFontState(textdraw, DATA, FULL_HD, { PED_SPRINT: "SPACE" })).toEqual({
      screen: FULL_HD,
      data: DATA,
      keyNames: { PED_SPRINT: "SPACE" },
      source: FONT_SOURCES[EFont.PRICEDOWN],
      sheet: EFontSheet.FONT1,
      scale: { x: 1.4399999380111694, y: 1.350000023841858 },
      color: 0x11223344,
      alignment: EAlignment.CENTER,
      wrapEdge: 480,
      centerSize: 180,
      useBox: true,
      boxColor: 0x55667788,
      proportional: false,
      backgroundColor: 0x99AABBCC,
      shadow: 3,
      outline: 0,
    });
  });

  it("should take the sheet and the table of each font that draws text", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN] as const) {
      expect(toFontState(make({ font }), DATA, CANVAS)?.source).toBe(FONT_SOURCES[font]);
      expect(toFontState(make({ font }), DATA, CANVAS)?.sheet).toBe(FONT_SOURCES[font].sheet);
    }
  });

  it("should give no state for a sprite and a model preview the client holds a texture slot for, which it prints no text of", () => {
    expect(toFontState(make({ font: EFont.SPRITE }), DATA, CANVAS)).toBeNull();
    expect(toFontState(make({ font: EFont.PREVIEW }), DATA, CANVAS)).toBeNull();
    expect(toFontState(make({ font: EFont.SPRITE }), DATA, CANVAS, {}, true)).toBeNull();
  });

  it("should set the same state for a sprite and a model preview that hold no slot, in their own font, which has no source", () => {
    const init = { letterSize: { x: 0.48, y: 1.12 }, textSize: { x: 160, y: 60 }, alignment: EAlignment.RIGHT, color: 0x11223344, useBox: true, boxColor: 0x55667788, outline: 2 };
    const text = toFontState(make({ ...init, font: EFont.GOTHIC }), DATA, FULL_HD, { PED_SPRINT: "SPACE" });

    for (const font of [EFont.SPRITE, EFont.PREVIEW] as const) {
      expect(toFontState(make({ ...init, font }), DATA, FULL_HD, { PED_SPRINT: "SPACE" }, false)).toEqual({ ...text, source: null, sheet: font });
    }
  });

  it("should not go by the slot for a font that draws text, which takes none", () => {
    for (const font of [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN] as const) {
      expect(toFontState(make({ font }), DATA, CANVAS, {}, false)).toEqual(toFontState(make({ font }), DATA, CANVAS));
    }
  });

  it("should give no state for a number that is no font, with a slot or without one", () => {
    for (const number of [-1, 6, 7, 1.5]) {
      expect(toFontState({ ...make(), font: number as TFont }, DATA, CANVAS)).toBeNull();
      expect(toFontState({ ...make(), font: number as TFont }, DATA, CANVAS, {}, false)).toBeNull();
    }
  });

  it("should know no name of a key unless it is given some", () => {
    expect(toFontState(make(), DATA, CANVAS)?.keyNames).toEqual({});
  });

  it("should scale both values of the text size across the screen", () => {
    const state = toFontState(make({ textSize: { x: 100, y: 100 } }), DATA, { width: 1280, height: 448 });

    expect(state?.wrapEdge).toBe(200);
    expect(state?.centerSize).toBe(200);
  });

  it("should let the outline take the place of the shadow when it is not 0", () => {
    expect(stateOf({ shadow: 2, outline: 1 })).toMatchObject({ shadow: 0, outline: 1 });
    expect(stateOf({ shadow: 2, outline: 0 })).toMatchObject({ shadow: 2, outline: 0 });
    expect(stateOf({ shadow: 0, outline: 0 })).toMatchObject({ shadow: 0, outline: 0 });
    expect(stateOf({ shadow: -3, outline: -1 })).toMatchObject({ shadow: 0, outline: -1 });
  });

  it("should read the shadow and the outline as signed bytes", () => {
    for (const [set, read] of [[0, 0], [1, 1], [4, 4], [127, 127], [128, -128], [200, -56], [255, -1], [-1, -1], [-128, -128]] as const) {
      expect(stateOf({ shadow: set }).shadow).toBe(read);
      expect(stateOf({ outline: set }).outline).toBe(read);
    }
  });

  it("should take an outline whose byte is 0 for no outline, and use the shadow", () => {
    expect(stateOf({ shadow: 2, outline: 256 })).toMatchObject({ shadow: 2, outline: 0 });
    expect(stateOf({ shadow: 258, outline: -256 })).toMatchObject({ shadow: 2, outline: 0 });
  });
});

describe("getAdvance", () => {
  it("should move the pen by the width of the glyph times the scale across", () => {
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES }), byteOf("A"))).toBe(19);
    expect(getAdvance(stateOf({ font: EFont.GOTHIC }), byteOf("A"))).toBe(5);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES, letterSize: { x: 2.5, y: 1 } }), byteOf("A"))).toBe(47.5);
  });

  it("should give the advance of the reference's glyph example", () => {
    const state = stateOf({ font: EFont.SUBTITLES, letterSize: { x: 0.48, y: 1.12 } }, QUOTED, FULL_HD);

    expect(getAdvance(state, byteOf("A"))).toBeCloseTo(31.68, 5);
    expect(getAdvance(state, byteOf("A"))).toBe(31.67999839782715);
  });

  it("should move the pen for a space and for an underscore by the width of the blank", () => {
    for (const font of [EFont.GOTHIC, EFont.MENU] as const) {
      expect(getAdvance(stateOf({ font }), byteOf(" "))).toBe(4);
      expect(getAdvance(stateOf({ font }), byteOf("_"))).toBe(4);
    }

    for (const font of [EFont.SUBTITLES, EFont.PRICEDOWN] as const) {
      expect(getAdvance(stateOf({ font }), byteOf(" "))).toBe(6);
      expect(getAdvance(stateOf({ font }), byteOf("_"))).toBe(6);
    }
  });

  it("should add the outline to the width of every glyph, blanks included", () => {
    for (const outline of [1, 2, 3, 4]) {
      const state = stateOf({ font: EFont.SUBTITLES, outline });

      expect(getAdvance(state, byteOf("A"))).toBe(19 + outline);
      expect(getAdvance(state, byteOf(" "))).toBe(6 + outline);
      expect(getAdvance(state, byteOf("_"))).toBe(6 + outline);
    }
  });

  it("should take a negative outline off the width of every glyph", () => {
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES, outline: -1 }), byteOf("A"))).toBe(18);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES, outline: 255 }), byteOf("A"))).toBe(18);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES, outline: 250 }), byteOf(" "))).toBe(0);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES, outline: 246 }), byteOf(" "))).toBe(-4);
  });

  it("should give the widths of the reference's outlined word", () => {
    const sums = [0, 1, 2, 255].map((outline) => {
      const state = stateOf({ font: EFont.SUBTITLES, letterSize: { x: 0.48, y: 1.12 }, outline }, QUOTED, FULL_HD);

      return Array.from("Hello", byteOf).reduce((sum, byte) => sum + getAdvance(state, byte), 0);
    });

    expect(sums[0]).toBeCloseTo(115.2, 4);
    expect(sums[1]).toBeCloseTo(122.4, 4);
    expect(sums[2]).toBeCloseTo(129.6, 4);
    expect(sums[3]).toBeCloseTo(108, 4);
  });

  it("should add nothing for a shadow", () => {
    for (const shadow of [1, 2, 3, 4, -2, 255]) {
      expect(getAdvance(stateOf({ font: EFont.SUBTITLES, shadow }), byteOf("A"))).toBe(19);
    }
  });

  it("should move the pen by the one fixed width when proportional is off", () => {
    for (const character of ["A", "i", " ", "_", "!"]) {
      expect(getAdvance(stateOf({ font: EFont.GOTHIC, proportional: false }), byteOf(character))).toBe(26);
      expect(getAdvance(stateOf({ font: EFont.MENU, proportional: false }), byteOf(character))).toBe(26);
      expect(getAdvance(stateOf({ font: EFont.SUBTITLES, proportional: false }), byteOf(character))).toBe(21);
      expect(getAdvance(stateOf({ font: EFont.PRICEDOWN, proportional: false }), byteOf(character))).toBe(21);
    }

    expect(getAdvance(stateOf({ font: EFont.PRICEDOWN, proportional: false, outline: 2 }), byteOf("A"))).toBe(23);
  });

  it("should tell a capital from its small letter in fonts 0 and 1", () => {
    expect(getAdvance(stateOf({ font: EFont.GOTHIC }), byteOf("A"))).toBe(5);
    expect(getAdvance(stateOf({ font: EFont.GOTHIC }), byteOf("a"))).toBe(22);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES }), byteOf("A"))).toBe(19);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES }), byteOf("a"))).toBe(8);
  });

  it("should give a capital and its small letter the same advance in fonts 2 and 3", () => {
    for (const letter of "AHMZ") {
      const slot = 155 + letter.charCodeAt(0) - 65;

      for (const character of [letter, letter.toLowerCase()]) {
        expect(getAdvance(stateOf({ font: EFont.MENU }), byteOf(character))).toBe((slot * 7) % 23 + 4);
        expect(getAdvance(stateOf({ font: EFont.PRICEDOWN }), byteOf(character))).toBe((slot * 5) % 19 + 6);
      }
    }
  });

  it("should move the pen for the exclamation mark of font 3 by the width kept after the last glyph", () => {
    expect(getAdvance(stateOf({ font: EFont.PRICEDOWN }), byteOf("!"))).toBe(14);
  });

  it("should move the pen for the exclamation mark of the other fonts by the width of its own slot", () => {
    expect(getAdvance(stateOf({ font: EFont.MENU }), byteOf("!"))).toBe(DATA.tables[0].widths[1]);
    expect(getAdvance(stateOf({ font: EFont.SUBTITLES }), byteOf("!"))).toBe(DATA.tables[1].widths[1]);
  });

  it("should read the second table for a byte of font 2 whose slot is past the first", () => {
    expect(getAdvance(stateOf({ font: EFont.MENU }), 250)).toBe(DATA.tables[1].widths[8]);
    expect(getAdvance(stateOf({ font: EFont.MENU }), 0)).toBe(DATA.tables[1].widths[14]);
  });

  it("should take the width the game reads past both tables in font 3 for 0", () => {
    expect(getAdvance(stateOf({ font: EFont.PRICEDOWN }), 250)).toBe(0);
    expect(getAdvance(stateOf({ font: EFont.PRICEDOWN, outline: 3 }), 0)).toBe(3);
  });

  it("should take every width of a font the game has no table for for 0, and move the pen by the outline alone", () => {
    for (const font of [EFont.SPRITE, EFont.PREVIEW] as const) {
      for (const byte of [byteOf("A"), byteOf("i"), byteOf(" "), byteOf("_"), 0, 250]) {
        expect(getAdvance(slotlessOf({ font }), byte)).toBe(0);
        expect(getAdvance(slotlessOf({ font, proportional: false }), byte)).toBe(0);
        expect(getAdvance(slotlessOf({ font, outline: 3 }), byte)).toBe(3);
        expect(getAdvance(slotlessOf({ font, outline: 255, letterSize: { x: 2.5, y: 1 } }), byte)).toBe(-2.5);
      }
    }
  });
});
