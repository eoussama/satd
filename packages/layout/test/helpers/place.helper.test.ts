import type { ITextDraw } from "@satd/model";

import type { IFontBuffer } from "../../src/types/font-buffer.type.ts";
import type { ITextLayout } from "../../src/types/layout.type.ts";
import type { ITextPlace } from "../../src/types/placed-text.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EFontSheet } from "@satd/fonts";
import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { EMPTY_FONT_BUFFER, NO_KEY_NAMES } from "../../src/consts/index.ts";
import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { layoutWhole } from "../../src/helpers/layout.helper.ts";
import { findEmptied, getTextBounds, listPrints, placeGlyphs, readPlace } from "../../src/helpers/place.helper.ts";
import { printLine } from "../../src/helpers/print.helper.ts";
import { findDifference } from "../builders/difference.builder.ts";
import { createRandom, FONT_DATA, MADE_UP_FONT_DATA, pick, randomFontBuffer, randomTextDraw, SCREENS } from "../builders/random.builder.ts";



const CANVAS = { width: 640, height: 448 };

/**
 * @description
 * Lay a text out by itself: at (100, 50) with a letter size of 1 by 1 and no shadow on a screen the size of the canvas, unless told otherwise
 *
 * @param init - Whatever differs from that
 * @param buffer - The font buffer, as it finds it
 * @returns Its layout, and where it stands
 */
function stand(init: Partial<ITextDraw>, buffer: IFontBuffer = EMPTY_FONT_BUFFER): readonly [ITextLayout, ITextPlace] {
  const textdraw = createTextDraw({ id: "a", name: "a", position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, shadow: 0, ...init });
  const [layout, place] = layoutWhole(textdraw, MADE_UP_FONT_DATA, CANVAS, NO_KEY_NAMES, buffer, true);

  invariant(layout?.kind === ELayoutKind.TEXT && isDefined(place), "the TextDraw is drawn as text");

  return [layout, place];
}

describe("placeGlyphs", () => {
  it("should give the rectangle of each glyph as four numbers, side by side", () => {
    const [, place] = stand({ text: "AB" });
    const placed = placeGlyphs(place);

    expect([...placed?.places ?? []]).toEqual([100, 50, 132, 60, 100 + (MADE_UP_FONT_DATA.tables[1].widths[33] ?? 0), 50, 132 + (MADE_UP_FONT_DATA.tables[1].widths[33] ?? 0), 60]);
    expect(placed?.glyphs.cells).toEqual([33, 34]);
    expect(placed?.glyphs.ends).toEqual([2]);
  });

  it("should leave the glyphs out that start off the screen, and tell of the others which they are", () => {
    const placed = placeGlyphs(stand({ text: "ABC~n~DE", position: { x: -10, y: 50 } })[1]);

    expect(placed?.glyphs.cells).toEqual([34, 35, 37]);
    expect(placed?.glyphs.ends).toEqual([2, 3]);
    expect(placed?.places).toHaveLength(3 * 4);
  });

  it("should place nothing of a text that is all off the screen", () => {
    const placed = placeGlyphs(stand({ text: "AB", position: { x: 100, y: -50 }, shadow: 2 })[1]);

    expect(placed?.glyphs).toEqual({ cells: [], textures: [], shares: [], colors: [], ends: [0, 0] });
    expect(placed?.places).toHaveLength(0);
  });

  it("should place them once", () => {
    const [, place] = stand({ text: "AB" });

    expect(placeGlyphs(place)).toBe(placeGlyphs(place));
  });

  it("should leave a text with a button to be printed line by line", () => {
    expect(placeGlyphs(stand({ text: "A~u~" })[1])).toBeNull();
  });
});

describe("readPlace", () => {
  it("should read the rectangle of one glyph out of the numbers of many", () => {
    expect(readPlace(Float32Array.from([1, 2, 3, 4, 5, 6, 7, 8]), 1)).toEqual({ left: 5, top: 6, right: 7, bottom: 8 });
  });
});

describe("listPrints", () => {
  it("should be what printLine gives for the lines, whatever the text says, wherever it stands and whatever the font buffer holds", () => {
    const random = createRandom(23);
    let glyphs = 0;

    for (let round = 0; round < 6000; round++) {
      const textdraw = randomTextDraw(random, "a", { font: pick(random, [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN]) });
      const [layout, place] = layoutWhole(textdraw, pick(random, FONT_DATA), pick(random, SCREENS), NO_KEY_NAMES, randomFontBuffer(random), true);

      if (layout?.kind === ELayoutKind.TEXT && isDefined(place)) {
        const prints = listPrints(place, layout.lines);

        expect(findDifference(prints, layout.lines.flatMap((line, index) => printLine(place.state, line, index)))).toBeNull();
        glyphs += prints.reduce((count, print) => count + print.glyphs.length, 0);
      }
    }

    expect(glyphs).toBeGreaterThan(100_000);
  }, 60_000);
});

describe("findEmptied", () => {
  it("should tell of each print whether the game empties the buffer right before it", () => {
    const [layout, place] = stand({ text: "ABCDEFGH", outline: 1 });

    // A line of 8 bytes takes 60 bytes of the buffer, and 452 may be in use before another one: the ninth print has no room.
    expect(findEmptied(place, layout.lines)).toEqual([false, false, false, false, false, false, false, false, true]);
  });

  it("should count from the buffer each line finds, and empty it of text of another sheet", () => {
    const [layout, place] = stand({ text: "AB~n~CD" }, { used: 52, sheet: EFontSheet.FONT2, endsOnCopy: false, emptiedOnCopy: false });

    expect(findEmptied(place, layout.lines)).toEqual([true, false]);
  });
});

describe("getTextBounds", () => {
  it("should reach around the box and the whole cell of every glyph", () => {
    const [layout, place] = stand({ text: "AB", useBox: true, textSize: { x: 120, y: 0 } });

    expect(getTextBounds(place, layout.box)).toEqual({ left: 96, top: 46, right: 132 + (MADE_UP_FONT_DATA.tables[1].widths[33] ?? 0), bottom: 63 });
    expect(getTextBounds(place, null)).toEqual({ left: 100, top: 50, right: 132 + (MADE_UP_FONT_DATA.tables[1].widths[33] ?? 0), bottom: 60 });
  });

  it("should count a button, and be nothing where the game draws nothing", () => {
    expect(getTextBounds(stand({ text: "~u~" })[1], null)).toEqual({ left: 100, top: 51, right: 108.5, bottom: 59.5 });
    expect(getTextBounds(stand({ text: "" })[1], null)).toBeNull();
    expect(getTextBounds(stand({ text: "_" })[1], null)).toBeNull();
  });
});
