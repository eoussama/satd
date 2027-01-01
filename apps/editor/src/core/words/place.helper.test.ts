import type { IShownText } from "../types/typing.type.ts";

import { describe, expect, it } from "vitest";

import { DOTS_GAP, DOTS_MARGIN } from "../consts/words.const.ts";
import { findWordsReach, findWordsRect, placeDots } from "./place.helper.ts";



/**
 * @description
 * What is seen of a stage with rulers
 */
const ROOM = { x: 20, y: 20, width: 800, height: 600 };

/**
 * @description
 * A row with nothing said under it
 */
const SIZE = { width: 200, height: 32 };

/**
 * @description
 * Three lines of a text, ten units for each letter and twenty from one to the next: "one two", "three" and "four"
 */
const SHOWN: IShownText = {
  pitch: 20,
  lines: [[0, 7], [10, 15], [18, 22]].map(([start = 0, end = 0], index) => ({ start, end, isWrapped: false, top: 100 + index * 20, toX: place => 50 + (place - start) * 10 })),
};

describe("where the selected words are", () => {
  it("should be across what they take of their first line, and down to the end of their last", () => {
    expect(findWordsRect(SHOWN, [4, 7])).toEqual({ x: 90, y: 100, width: 30, height: 20 });
    expect(findWordsRect(SHOWN, [4, 20])).toEqual({ x: 90, y: 100, width: 30, height: 60 });
    expect(findWordsRect(SHOWN, [10, 15])).toEqual({ x: 50, y: 120, width: 50, height: 20 });
  });

  it("should not take a line whose start alone is the end of what is selected", () => {
    expect(findWordsRect(SHOWN, [4, 10])).toEqual({ x: 90, y: 100, width: 30, height: 20 });
  });

  it("should be the right way around for letters that are mirrored and lines that go up", () => {
    const mirrored: IShownText = { pitch: -20, lines: [{ start: 0, end: 3, isWrapped: false, top: 100, toX: place => 50 - place * 10 }] };

    expect(findWordsRect(mirrored, [1, 3])).toEqual({ x: 20, y: 80, width: 20, height: 20 });
  });
});

describe("all that the selected words take", () => {
  it("should be as wide as they are on any of their lines", () => {
    expect(findWordsReach(SHOWN, [4, 20])).toEqual({ x: 50, y: 100, width: 70, height: 60 });
    expect(findWordsReach(SHOWN, [4, 7])).toEqual(findWordsRect(SHOWN, [4, 7]));
    expect(findWordsReach(SHOWN, [4, 10])).toEqual(findWordsRect(SHOWN, [4, 10]));
  });
});

describe("where the row of dots goes", () => {
  it("should be over the middle of the words", () => {
    expect(placeDots({ x: 300, y: 200, width: 60, height: 30 }, SIZE, ROOM)).toEqual({ x: 230, y: 200 - DOTS_GAP - 32, isUnder: false });
  });

  it("should be under all of them where there is no room over them", () => {
    expect(placeDots({ x: 300, y: 40, width: 60, height: 90 }, SIZE, ROOM)).toEqual({ x: 230, y: 130 + DOTS_GAP, isUnder: true });
  });

  it("should never go past the edge of what is seen", () => {
    expect(placeDots({ x: 10, y: 200, width: 60, height: 30 }, SIZE, ROOM)?.x).toBe(20 + DOTS_MARGIN);
    expect(placeDots({ x: 790, y: 200, width: 60, height: 30 }, SIZE, ROOM)?.x).toBe(820 - DOTS_MARGIN - 200);
  });

  it("should be at the top where the words fill all that is seen from top to bottom", () => {
    expect(placeDots({ x: 300, y: -100, width: 60, height: 900 }, SIZE, ROOM)).toEqual({ x: 230, y: 20 + DOTS_MARGIN, isUnder: false });
  });

  it("should be nowhere while none of the words is in view", () => {
    for (const away of [{ x: -100, y: 200 }, { x: 900, y: 200 }, { x: 300, y: -40 }, { x: 300, y: 700 }]) {
      expect(placeDots({ ...away, width: 60, height: 30 }, SIZE, ROOM)).toBeNull();
    }
  });

  it("should be at the edge the first line of the words is past while another of their lines is in view", () => {
    expect(placeDots({ x: 900, y: 200, width: 60, height: 60 }, SIZE, ROOM, { x: 300, y: 200, width: 660, height: 60 })).toEqual({ x: 820 - DOTS_MARGIN - 200, y: 158, isUnder: false });
    expect(placeDots({ x: 900, y: 200, width: 60, height: 60 }, SIZE, ROOM, { x: 840, y: 200, width: 120, height: 60 })).toBeNull();
  });

  it("should be on whole pixels, for its dots to be sharp", () => {
    expect(placeDots({ x: 300.4, y: 200.7, width: 61, height: 30 }, SIZE, ROOM)).toEqual({ x: 231, y: 159, isUnder: false });
  });
});
