import type { IFontData } from "@satd/fonts";
import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { ICutLine } from "../../src/types/cut-line.type.ts";
import type { ITextLayout } from "../../src/types/layout.type.ts";
import type { IScreen } from "../../src/types/screen.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { createTextDraw, EAlignment } from "@satd/model";
import { describe, expect, it } from "vitest";

import { ELayoutKind } from "../../src/enums/layout-kind.enum.ts";
import { EPrintKind } from "../../src/enums/print-kind.enum.ts";
import { toFontState } from "../../src/helpers/font-state.helper.ts";
import { layoutTextDraw } from "../../src/helpers/layout.helper.ts";
import { readCut, readPens } from "../../src/helpers/pen.helper.ts";
import { isOnScreen } from "../../src/helpers/screen.helper.ts";
import { createRandom, FONT_DATA, pick, randomTextDraw, SCREENS } from "../builders/random.builder.ts";



/**
 * @description
 * A screen the size of the canvas. With a letter size of 1 by 1 the scale across is 1 and a button is 8.5 wide, so every number can be worked out by hand.
 */
const CANVAS: IScreen = { width: 640, height: 448 };

/**
 * @description
 * Font data with made-up widths, which are nothing like the game's.
 * In the second table, which font 1 reads: a space is 6, and A, B, C and D are 19, 24, 10 and 15.
 */
const DATA: IFontData = {
  tables: [
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 7) % 23 + 4), unproportional: 26, replacementSpace: 9 },
    { widths: Array.from({ length: 208 }, (_, slot) => (slot * 5) % 19 + 6), unproportional: 21, replacementSpace: 14 },
  ],
};

/**
 * @description
 * Lay out a text with a letter size of 1 by 1 and no shadow, which is too wide for no line, unless told otherwise
 *
 * @param text - What it says
 * @param x - Where it is across
 * @param init - Whatever differs from that
 * @returns The layout
 */
function lay(text: string, x: number, init: Partial<TTextDrawInit> = {}): ITextLayout {
  const layout = layoutTextDraw(createTextDraw({ id: "a", name: "a", text, position: { x, y: 50 }, letterSize: { x: 1, y: 1 }, textSize: { x: 1280, y: 1280 }, shadow: 0, ...init }), DATA, CANVAS);

  invariant(layout?.kind === ELayoutKind.TEXT, "it is a text");

  return layout;
}

/**
 * @description
 * Tell what there is to the lines of a text beside what is drawn of it, as far as the tests compare it
 *
 * @param layout - The text
 * @returns For each line that is cut: its left and its right edge, and what of it is drawn. It is null for any other.
 */
function readCuts(layout: ITextLayout): Array<readonly [left: number, right: number, said: string] | null> {
  return layout.extent.cuts.map((cut, index) => cut === null ? null : [cut.left, cut.right, String.fromCharCode(...(layout.lines[index]?.bytes ?? []).slice(cut.start, cut.end))]);
}

describe("where the pen is along a line", () => {
  it("should be before each byte and after the last, with all of a token where the pen comes to it, and a button as wide as it is", () => {
    const layout = lay("A~r~B~u~C", 100);
    const state = toFontState(createTextDraw({ id: "a", name: "a", letterSize: { x: 1, y: 1 } }), DATA, CANVAS);
    const [line] = layout.lines;

    invariant(isDefined(line) && isDefined(state), "there is a line");
    expect(readPens({ ...state, outline: 0 }, line)).toEqual([100, 119, 119, 119, 119, 143, 143, 143, 151.5, 161.5]);
  });
});

describe("a line that goes past an edge of the screen", () => {
  it("should be told of with where all of it would be, and with what the pen comes to on the screen", () => {
    // The pen is at 600, 619, 643 and 653: the C and the D start right of the screen.
    expect(readCuts(lay("ABCD", 600))).toEqual([[600, 668, "AB"]]);
    // It is at -30, -11, 13 and 23.
    expect(readCuts(lay("ABCD", -30))).toEqual([[-30, 38, "CD"]]);
    expect(lay("ABCD", -30).extent.lines).toEqual([{ left: 13, top: 50, right: 38, bottom: 60 }]);
    expect(lay("ABCD", 600).extent.cuts[0]?.pens).toEqual([600, 619, 643, 653, 668]);
  });

  it("should be no line that is there whole, though its last letter sticks out, nor one that is not there at all", () => {
    expect(readCuts(lay("AB", 620))).toEqual([null]);
    expect(readCuts(lay("AB", 700))).toEqual([null]);
    expect(readCuts(lay("AB", 600, { position: { x: 600, y: -5 } }))).toEqual([null]);
    expect(readCuts(lay("AB", 100))).toEqual([null]);
    expect(readCuts(lay("", 620))).toEqual([]);
  });

  it("should not be one for a space that is off the screen, which draws nothing", () => {
    expect(readCuts(lay("A _", 620))).toEqual([null]);
    expect(readCuts(lay(" A", -3))).toEqual([null]);
  });

  it("should have its tokens and its buttons where they are", () => {
    expect(readCuts(lay("~r~AB~g~CD", 600))).toEqual([[600, 668, "AB"]]);
    // A button that starts on the screen is there, and one that does not is not.
    expect(readCuts(lay("AB~u~C", 590))).toEqual([[590, 651.5, "AB~u~"]]);
    expect(readCuts(lay("AB~u~C", 600))).toEqual([[600, 661.5, "AB"]]);
    expect(readCuts(lay("AB~u~", 500))).toEqual([null]);
  });

  it("should be told of line by line, and by the line itself where it has copies", () => {
    expect(readCuts(lay("A~n~ABCD~n~B", 600, { outline: 1 })).map(cut => cut?.[2])).toEqual([undefined, "AB", undefined]);
    // The shadow of the first letter is on the screen, and the letter is not.
    expect(readCuts(lay("AB", -1, { shadow: 2 }))).toEqual([[-1, 42, "B"]]);
  });

  it("should be cut at the left where the text is centered or aligned to the right", () => {
    for (const alignment of [EAlignment.CENTER, EAlignment.RIGHT]) {
      const [cut] = readCuts(lay("ABCD", 20, { alignment, textSize: { x: 0, y: 1280 } }));

      expect(cut?.[0]).toBeLessThan(0);
      expect("ABCD".endsWith(cut?.[2] ?? "-")).toBe(true);
    }
  });

  it("should hold what is drawn of it and nothing else, for texts of every kind", () => {
    const random = createRandom(20_270_101);
    let cuts = 0;

    for (let count = 0; count < 3000; count++) {
      const base = randomTextDraw(random, "a");
      const screen = pick(random, SCREENS);
      const data = pick(random, FONT_DATA);
      const textdraw: ITextDraw = { ...base, position: { x: pick(random, [-40, -5, 300, 600, 630]), y: 100 } };
      const layout = layoutTextDraw(textdraw, data, screen);
      const state = toFontState(textdraw, data, screen);

      if (layout?.kind !== ELayoutKind.TEXT || !isDefined(state)) {
        continue;
      }

      const prints = layout.prints.filter(({ kind }) => kind === EPrintKind.LINE);

      layout.extent.cuts.forEach((cut: ICutLine | null, index) => {
        const line = layout.lines[index];
        const print = prints[index];

        invariant(isDefined(line) && isDefined(print), "every line is printed");

        const pens = readPens(state, line);
        const drawn = [...print.glyphs, ...print.buttons].map(({ rectangle }) => rectangle.left);

        expect(cut).toEqual(drawn.length === 0 ? null : readCut(state, line));

        if (cut === null) {
          // What the pen comes to off the screen is a space or a token then.
          return;
        }

        const inside = pens.slice(cut.start, cut.end);

        cuts++;
        expect(drawn.every(left => inside.includes(left) || left === pens.at(-1))).toBe(true);
        expect(drawn).toContain(pens[cut.start]);
        expect(pens.every(pen => isOnScreen(pen, line.y, screen))).toBe(false);
        expect(cut.left).toBeLessThanOrEqual(layout.extent.lines[index]?.left ?? -Infinity);
        expect(cut.right).toBeGreaterThanOrEqual(layout.extent.lines[index]?.right ?? Infinity);
      });
    }

    expect(cuts).toBeGreaterThan(100);
  });
});
