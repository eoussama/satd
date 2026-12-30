import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { placeParts, scaleNumbers, shiftCopies, shiftPart, stretchCopies } from "../../src/index.ts";
import { BUTTON, draw, put } from "../fixtures/prefab.fixture.ts";



const TWICE = { x: { from: 100, to: 50, factor: 2 }, y: { from: 0, to: 0, factor: 3 } };

describe("where a copy stands", () => {
  it("should leave no noise of floats in what is moved, and move nothing that goes nowhere", () => {
    const textdraw = createTextDraw({ id: "a", name: "a", position: { x: 100.1, y: 0.2 }, textSize: { x: 200.2, y: 5 } });

    expect(shiftPart(textdraw, { x: 0.2, y: 0 })).toMatchObject({ position: { x: Math.fround(100.3), y: Math.fround(0.2) } });
    expect(shiftPart(textdraw, { x: 0, y: 0 })).toBe(textdraw);
  });

  it("should go along with what its TextDraws are moved by, and be left where a group is no copy", () => {
    const { groups } = put(draw(), BUTTON);

    expect(shiftCopies(groups, { x: 5, y: 0.1 })).toEqual([{ ...groups[0], copy: { ...groups[0]!.copy, place: { x: 105, y: Math.fround(200.1) } } }, groups[1]]);
  });

  it("should be where the prefab is, moved as far as the copy is", () => {
    expect(placeParts(BUTTON, { place: { x: 0, y: 0 }, scale: { x: 1, y: 1 } }, scaleNumbers).map(({ position }) => position)).toEqual([{ x: 0, y: 0 }, { x: 10, y: 4 }, { x: 60, y: 2 }]);
  });
});

describe("scaling a copy", () => {
  it("should scale places from where they are held, and sizes by themselves, as each kind has them", () => {
    const init = { id: "a", name: "a", position: { x: 110, y: 10 }, letterSize: { x: 0.5, y: 1 }, textSize: { x: 160, y: 20 } };
    const scale = (change: Parameters<typeof createTextDraw>[0]) => scaleNumbers([createTextDraw(change)], TWICE)[0];

    expect(scale(init)).toMatchObject({ position: { x: 70, y: 30 }, letterSize: { x: 1, y: 3 }, textSize: { x: 170, y: 60 } });
    expect(scale({ ...init, alignment: EAlignment.CENTER })?.textSize).toEqual({ x: 480, y: 40 });
    expect(scale({ ...init, font: EFont.SPRITE })).toMatchObject({ letterSize: { x: 0.5, y: 1 }, textSize: { x: 320, y: 60 } });
    expect(scale({ id: "a", name: "a" })?.textSize).toEqual({ x: 1280, y: 1280 });
  });

  it("should be noted on the copies that were scaled whole, on top of what they were scaled by before", () => {
    const document = put(draw({ id: "a", name: "a" }), BUTTON);
    const ids = document.textdraws.map(({ id }) => id);
    const once = stretchCopies(document, ids, { ...TWICE, y: null });

    expect(once.groups[0]?.copy).toMatchObject({ place: { x: 50, y: 200 }, scale: { x: 2, y: 1 } });
    expect(stretchCopies(once, ids, TWICE).groups[0]?.copy).toMatchObject({ place: { x: -50, y: 600 }, scale: { x: 4, y: 3 } });
    expect(stretchCopies(document, ids.slice(0, 3), TWICE)).toBe(document);
    expect(stretchCopies(document, ids, { x: null, y: null })).toBe(document);
  });
});
