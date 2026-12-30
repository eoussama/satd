import type { ITextDraw } from "@satd/model";

import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { isAlike, isSameTextDraw } from "./same.helper.ts";



const DRAW = createTextDraw({ id: "a", name: "a" });

/**
 * @description
 * TextDraws that differ from the one above in one value each
 */
const OTHERS: ReadonlyArray<Partial<ITextDraw>> = [
  { scope: 1 },
  { text: "b" },
  { position: { x: 1, y: 0 } },
  { position: { x: 0, y: 1 } },
  { letterSize: { x: 9, y: DRAW.letterSize.y } },
  { letterSize: { x: DRAW.letterSize.x, y: 9 } },
  { textSize: { x: 9, y: DRAW.textSize.y } },
  { textSize: { x: DRAW.textSize.x, y: 9 } },
  { alignment: 3 },
  { color: 1 },
  { useBox: true },
  { boxColor: 1 },
  { shadow: 9 },
  { outline: 9 },
  { backgroundColor: 1 },
  { font: 3 },
  { proportional: false },
  { selectable: true },
  { preview: { ...DRAW.preview, model: 1 } },
  { preview: { ...DRAW.preview, zoom: 9 } },
  { preview: { ...DRAW.preview, rotation: { x: 1, y: 0, z: 0 } } },
  { preview: { ...DRAW.preview, rotation: { x: 0, y: 1, z: 0 } } },
  { preview: { ...DRAW.preview, rotation: { x: 0, y: 0, z: 1 } } },
  { preview: { ...DRAW.preview, vehicleColors: [1, -1] } },
  { preview: { ...DRAW.preview, vehicleColors: [-1, 1] } },
];

describe("two TextDraws", () => {
  it("should be the same when every value of theirs is, each written out anew", () => {
    expect(isSameTextDraw(DRAW, structuredClone(DRAW))).toBe(true);
    expect(isAlike(DRAW, { ...structuredClone(DRAW), id: "b", name: "b" })).toBe(true);
    expect(isSameTextDraw(DRAW, { ...DRAW, name: "b" })).toBe(false);
    expect(isSameTextDraw(DRAW, { ...DRAW, id: "b" })).toBe(false);
    expect(isSameTextDraw(DRAW, { ...DRAW, group: "b" })).toBe(false);
    expect(isAlike(DRAW, { ...DRAW, group: "b" })).toBe(true);
  });

  it("should not be the same once one value differs, whichever it is", () => {
    expect(OTHERS.filter(other => isAlike(DRAW, { ...DRAW, ...other }))).toEqual([]);
    expect(new Set(OTHERS.flatMap(Object.keys)).size + 3).toBe(Object.keys(DRAW).length);
  });
});
