import type { TTextDrawInit } from "@satd/model";

import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IShownText } from "../types/typing.type.ts";

import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { layOut } from "../../test/layout.ts";
import { typed } from "../../test/typing.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { toDocumentText } from "./break.helper.ts";
import { toDrawn } from "./drawn.helper.ts";
import { findLetterAt, findLine, findLineEnd, findOnLine, findPlaceAt, standAt, traceShown } from "./place.helper.ts";



/**
 * @description
 * A screen as large as the canvas. With a letter size of 1 by 1 a unit of a glyph is a pixel, the pitch is 9 and a button is 8.5 wide.
 */
const SCREEN = { width: 640, height: 448 };

/**
 * @description
 * Tell where a caret stands in a text at (100, 50) that is typed, with made-up widths:
 * a space is 8, and A, B, C, D and E are 21, 26, 12, 17 and 22 wide
 *
 * @param marked - What its field holds, with a bar where the caret is. It is at the end without one.
 * @param init - What else differs from a text with a letter size of 1 by 1 that is too wide for no line
 * @param mode - The view
 * @returns Where a caret stands
 */
function show(marked: string, init: Partial<TTextDrawInit> = {}, mode: TViewMode = EViewMode.GAME): IShownText {
  const caret = toDocumentText(marked).indexOf("|");
  const value = marked.replace("|", "");
  const text = toDocumentText(value);
  const place = caret === -1 ? text.length : caret;
  const textdraw = createTextDraw({ id: "a", name: "a", text: toDrawn(value, place).drawn ?? text, position: { x: 100, y: 50 }, letterSize: { x: 1, y: 1 }, textSize: { x: 1280, y: 1280 }, shadow: 0, ...init });
  const shown = traceShown(textdraw, typed(value, place), layOut([textdraw], { screen: SCREEN, data: TEST_FONT_DATA }), mode, words => words.length);

  if (shown === null) {
    throw new Error("There is nowhere for a caret to stand");
  }

  return shown;
}

/**
 * @description
 * Write the lines down: where each starts and ends, whether it wrapped, and where a caret stands at each of its places
 *
 * @param shown - Where a caret stands
 * @returns The lines
 */
function list(shown: IShownText): Array<readonly [start: number, end: number, isWrapped: boolean, stops: ReadonlyArray<number>]> {
  return shown.lines.map(({ end, isWrapped, start, toX }) => [start, end, isWrapped, Array.from({ length: end - start + 1 }, (_, place) => toX(start + place))]);
}

describe("where a caret stands in a text that is typed", () => {
  it("should be before each letter and after the last one, line by line", () => {
    expect(list(show("AB\nC"))).toEqual([[0, 2, false, [100, 121, 147]], [5, 6, false, [100, 112]]]);
    expect(show("AB\nC").lines.map(({ top }) => top)).toEqual([50, 59]);
    expect(list(show("AB CD", { textSize: { x: 160, y: 0 } }))).toEqual([[0, 3, true, [100, 121, 147, 155]], [3, 5, false, [100, 112, 129]]]);
  });

  it("should be on the anchor of a text that says nothing, and on the next line once one is begun", () => {
    expect(list(show(""))).toEqual([[0, 0, false, [100]]]);
    expect(list(show("A\n"))).toEqual([[0, 1, false, [100, 121]], [4, 4, false, [100]]]);
    expect(list(show("", { alignment: EAlignment.CENTER }))).toEqual([[0, 0, false, [100]]]);
  });

  it("should go on with each space at the end, which the game is not sent", () => {
    expect(list(show("A  "))).toEqual([[0, 3, false, [100, 121, 129, 137]]]);
    expect(list(show("  "))).toEqual([[0, 2, false, [100, 108, 116]]]);
    expect(list(show("A\n  "))[1]).toEqual([4, 6, false, [100, 108, 116]]);
    expect(list(show("A \u{1F642} "))[0]?.[3]).toEqual([100, 121, 129, 129, 129, 137]);
  });

  it("should be where the letter after it is for a code that is only begun", () => {
    expect(list(show("A~y|B"))).toEqual([[0, 4, false, [100, 121, 121, 121, 147]]]);
    expect(list(show("AB ~|CD", { textSize: { x: 160, y: 0 } }))).toEqual([[0, 3, true, [100, 121, 147, 155]], [3, 6, false, [100, 100, 112, 129]]]);
    expect(list(show("A~|\nB"))).toEqual([[0, 2, false, [100, 121, 121]], [5, 6, false, [100, 126]]]);
  });

  it("should be at the end of what the game takes for all that comes after that", () => {
    const { lines } = show("A".repeat(802));

    expect(lines[0]?.end).toBe(802);
    expect(lines[0]?.toX(802)).toBe(lines[0]?.toX(799));
  });

  it("should be nowhere in a sprite", () => {
    const sprite = createTextDraw({ id: "a", name: "a", text: "LD_SPAC:white", font: EFont.SPRITE });

    expect(traceShown(sprite, typed("LD_SPAC:white"), layOut([sprite]), EViewMode.GAME, () => 1)).toBeNull();
  });

  describe("in the outline view", () => {
    const across = (marked: string, init: Partial<TTextDrawInit> = {}): Array<ReadonlyArray<number>> => list(show(marked, init, EViewMode.OUTLINE)).map(([,,, stops]) => stops.map(stop => Math.round(stop * 100) / 100));

    it("should be as far along the letters that are written there as those before it reach", () => {
      // The words are measured as one for each letter here, and the line is as wide as the glyphs of the game: 21, 26, 12 and 17.
      expect(across("ABCD")).toEqual([[100, 119, 138, 157, 176]]);
      expect(across("~r~AB~w~CD")).toEqual([[100, 100, 100, 100, 119, 138, 138, 138, 138, 157, 176]]);
      expect(across("A\u{1F642}BCD")).toEqual([[100, 119, 119, 119, 138, 157, 176]]);
    });

    it("should be where the game has it beside the spaces that are not written", () => {
      expect(across(" AB ")).toEqual([[100, 108, 131.5, 155, 163]]);
      expect(across("AB CD", { textSize: { x: 160, y: 0 } })).toEqual([[100, 123.5, 147, 155], [100, 114.5, 129]]);
    });

    it("should be on both sides of a button, and among the letters up to it and after it", () => {
      expect(across("AB~u~CD")).toEqual([[100, 123.5, 147, 147, 147, 155.5, 170, 184.5]]);
      expect(across("~u~~d~")).toEqual([[100, 100, 100, 108.5, 108.5, 108.5, 117]]);
    });

    it("should go by what is drawn where a key has no name, and where the game cuts a line within a token", () => {
      expect(across("A~k~~NETWORK_TALK~B")[0]?.slice(-3)).toEqual([123.5, 123.5, 147]);
      expect(across("A~k~ B")).toEqual(list(show("A~k~ B")).map(([,,, stops]) => stops));
      expect(across("AB~up~CD", { textSize: { x: 160, y: 0 } })).toHaveLength(2);
    });

    it("should be where the game has it on a line it draws nothing of", () => {
      expect(across("A\n")).toEqual([[100, 121], [100]]);
      expect(across("*A")[0]?.[0]).toBe(100);
    });
  });
});

describe("a place of the text on the canvas", () => {
  const shown = show("AB CD\nE", { textSize: { x: 160, y: 0 } });

  it("should be on the last line that starts before it", () => {
    expect([0, 2, 3, 5, 8, 9].map(place => findLine(shown, place))).toEqual([0, 0, 1, 1, 2, 2]);
    expect(standAt(shown, 4)).toEqual({ line: 1, x: 112, top: 59 });
    expect(standAt(shown, 9)).toEqual({ line: 2, x: 122, top: 68 });
  });

  it("should be the nearest one on its line, and not the one a wrapped line ends at, which is on the next", () => {
    expect([90, 109, 112, 140, 500].map(x => findOnLine(shown, 0, x))).toEqual([0, 0, 1, 2, 2]);
    expect(findOnLine(shown, 1, 500)).toBe(5);
    expect(findOnLine(shown, 9, 500)).toBe(0);
  });

  it("should be before a code, where that and what is after it are one spot", () => {
    expect(findOnLine(show("A~r~B"), 0, 121)).toBe(1);
    expect(findOnLine(show("~r~B"), 0, 90)).toBe(0);
  });

  it("should be on the line the pointer is on, on the first one above them all and on the last one below", () => {
    expect([10, 55, 60, 70, 300].map(y => findPlaceAt(shown, { x: 120, y }))).toEqual([1, 1, 4, 9, 9]);
    expect([60, 45, 30].map(y => findPlaceAt(show("A\nB", { letterSize: { x: 1, y: -1 } }), { x: 0, y }))).toEqual([0, 0, 4]);
  });

  it("should be the letter the pointer is on for a word, or the one next to it", () => {
    expect([90, 110, 120, 122, 150, 300].map(x => findLetterAt(shown, { x, y: 55 }))).toEqual([0, 0, 0, 1, 2, 2]);
    expect(findLetterAt(show("~r~AB"), { x: 90, y: 55 })).toBe(3);
    expect(findLetterAt(show(""), { x: 100, y: 55 })).toBeNull();
  });
});

describe("the end of a line", () => {
  it("should be before the space or the code the line wrapped at, and the end of it otherwise", () => {
    const narrow = { textSize: { x: 160, y: 0 } };
    const end = (value: string, index: number): number => findLineEnd(show(value, narrow), typed(value).codes, index);

    expect(end("AB CD", 0)).toBe(2);
    expect(end("AB CD", 1)).toBe(5);
    expect(end("AB~r~CD", 0)).toBe(2);
    expect(end("AB~new~CD", 0)).toBe(2);
    expect(end("AB\nCD", 0)).toBe(2);
    expect(end("AB", 9)).toBe(0);
  });
});
