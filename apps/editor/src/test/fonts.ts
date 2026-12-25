import type { IFontData } from "@satd/fonts";



/**
 * @description
 * Widths of glyphs for the tests, made up: nothing like the game's, and nothing like the ones that stand in for them.
 * They differ from one glyph to the next, so that a text is as wide as its own letters make it.
 */
export const TEST_FONT_DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 6), unproportional: 27, replacementSpace: 10 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 8), unproportional: 20, replacementSpace: 10 },
  ],
};
