import type { ITextDraw, TTextDrawInit } from "@satd/model";

import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { describeMove, describeResize } from "./readout.helper.ts";



/**
 * @description
 * Create a text of the tests
 *
 * @param init - What differs from a text at (10, 20)
 * @returns The text
 */
function make(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "A", text: "Hello", position: { x: 10, y: 20 }, ...init });
}

describe("what a drag says of itself", () => {
  it("should be the position of the one TextDraw it moves, and how far several went", () => {
    expect(describeMove(make({ position: { x: 101.33, y: -4 } }), { x: 5, y: 5 }, 1)).toBe("X 101.33  Y -4");
    expect(describeMove(make(), { x: 5, y: -2.5 }, 3)).toBe("X +5  Y -2.5");
    expect(describeMove(make(), { x: 0, y: 0 }, 3)).toBe("X 0  Y 0");
  });

  it("should be the size of a picture", () => {
    const sprite = make({ font: EFont.SPRITE, textSize: { x: 64, y: 32 } });

    expect(describeResize(sprite, { ...sprite, textSize: { x: -70, y: 32 } })).toBe("-70 × 32");
  });

  it("should be what changes of a text, under the names the properties have for it", () => {
    const text = make({ letterSize: { x: 0.5, y: 2 }, textSize: { x: 200, y: 0 } });
    const centered = make({ alignment: EAlignment.CENTER, textSize: { x: 0, y: 200 } });

    expect(describeResize(text, { ...text, textSize: { x: 240, y: 0 } })).toBe("Right edge 240");
    expect(describeResize(text, { ...text, letterSize: { x: 0.6, y: 2.4 } })).toBe("Letters 0.6 × 2.4");
    expect(describeResize(text, { ...text, letterSize: { x: 0.6, y: 2.4 }, textSize: { x: 240, y: 0 } })).toBe("Letters 0.6 × 2.4   Right edge 240");
    expect(describeResize(centered, { ...centered, textSize: { x: 0, y: 220 } })).toBe("Width 220");
  });

  it("should be the position where nothing else changed, as when the left of a box is dragged", () => {
    const text = make({ textSize: { x: 200, y: 0 } });

    expect(describeResize(text, { ...text, position: { x: 14, y: 20 } })).toBe("X 14  Y 20");
  });
});
