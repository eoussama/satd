import type { ITextDraw, TTextDrawInit } from "@satd/model";

import type { IMoveSubject, ISnapping } from "../types/move.type.ts";

import { createDocument, createTextDraw, EAlignment, EFont } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { DEFAULT_CANVAS_SETTINGS } from "../consts/settings.const.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { findMove, getMainAxis, getPixelStep, shiftTextDraw, shiftTextDraws } from "./move.helper.ts";
import { createTargets, tidyRect } from "./snapping.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const UNIT = { x: 3, y: 1080 / 448 };

/**
 * @description
 * Create a sprite of 40 by 40 units, which is where its position says and nowhere else
 *
 * @param init - What differs from that
 * @returns The sprite
 */
function sprite(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "A", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 40, y: 40 }, ...init });
}

/**
 * @description
 * Take hold of a TextDraw, to move it alone
 *
 * @param lead - The TextDraw
 * @returns What a drag of it moves
 */
function hold(lead: ITextDraw): IMoveSubject {
  return { rect: tidyRect(getTextDrawBounds(lead, layOut([lead]))), lead };
}

/**
 * @description
 * Have a drag catch on the screen and on other TextDraws, from 18 pixels of the screen, which is six units across
 *
 * @param others - The other TextDraws
 * @param grid - How large the grid is, in canvas units, or nothing for no grid
 * @returns What the drag can catch on
 */
function snapTo(others: ReadonlyArray<ITextDraw>, grid?: number): ISnapping {
  return {
    targets: createTargets(layOut(others), others, { x: 0, y: 0, ...SCREEN }, DEFAULT_CANVAS_SETTINGS.snapTargets),
    options: { threshold: 18, grid: grid === undefined ? undefined : { size: { x: grid * UNIT.x, y: grid * UNIT.y }, origin: { x: 0, y: 0 } } },
  };
}

describe("where a drag takes what it moves", () => {
  it("should be a round position while positions are rounded, whatever the pointer did", () => {
    const { offset } = findMove(hold(sprite({ position: { x: 100.4, y: 100 } })), { x: 31, y: -20 }, false, null, SCREEN, 1);

    expect(100.4 + offset.x).toBeCloseTo(111, 4);
    expect(100 + offset.y).toBeCloseTo(92, 4);
  });

  it("should be where it was once the pointer is back, also off a round position and near something", () => {
    const lead = sprite({ position: { x: 100.4, y: 101.5 } });

    expect(findMove(hold(lead), { x: 0, y: 0 }, false, snapTo([sprite({ id: "b", name: "B", position: { x: 300, y: 100 } })]), SCREEN, 1)).toEqual({ offset: { x: 0, y: 0 }, guides: null });
  });

  it("should be on the step asked for", () => {
    const { offset } = findMove(hold(sprite()), { x: 31, y: -20 }, false, null, SCREEN, 5);

    expect(offset).toEqual({ x: 10, y: -10 });
  });

  it("should be where the pointer has it while positions are not rounded, in no more decimals than show", () => {
    const { offset } = findMove(hold(sprite()), { x: 31, y: -20 }, false, null, SCREEN, null);

    expect(offset.x).toBeCloseTo(10.33, 6);
    expect(offset.y).toBeCloseTo(-8.3, 1);
  });

  it("should keep to the axis the pointer went the further along when it is kept straight", () => {
    expect(findMove(hold(sprite()), { x: 31, y: -20 }, true, null, SCREEN, 1).offset).toEqual({ x: 10, y: 0 });
    expect(findMove(hold(sprite()), { x: 14, y: -20 }, true, null, SCREEN, 1).offset).toEqual({ x: 0, y: -8 });
    expect(getMainAxis({ x: 5, y: -5 })).toBe(EAxis.X);
  });

  describe("near something to catch on", () => {
    it("should be right at the side of another TextDraw, whatever the number that makes", () => {
      const other = sprite({ id: "b", name: "B", position: { x: 250.33, y: 300 } });
      const { offset, guides } = findMove(hold(sprite()), { x: 147 * UNIT.x, y: 0 }, false, snapTo([other]), SCREEN, 1);

      expect(100 + offset.x).toBeCloseTo(250.33, 4);
      expect(offset.y).toBe(0);
      expect(guides?.lines.map(line => [line.axis, line.position / UNIT.x])).toEqual([
        [EAxis.X, expect.closeTo(250.33, 2)],
        [EAxis.X, expect.closeTo(270.33, 2)],
        [EAxis.X, expect.closeTo(290.33, 2)],
      ]);
    });

    it("should be at the middle of the screen", () => {
      const { offset, guides } = findMove(hold(sprite()), { x: 198 * UNIT.x, y: 105 * UNIT.y }, false, snapTo([]), SCREEN, 1);

      expect(offset).toEqual({ x: 200, y: 104 });
      expect(guides?.lines.map(line => line.position)).toEqual([960, 540]);
    });

    it("should have the same gap on both sides between two others, and show the gaps", () => {
      const others = [sprite({ id: "b", name: "B", position: { x: 40, y: 200 } }), sprite({ id: "c", name: "C", position: { x: 240, y: 200 } })];
      const { offset, guides } = findMove(hold(sprite({ position: { x: 100, y: 210 } })), { x: 38 * UNIT.x, y: 0 }, false, snapTo(others), SCREEN, 1);

      expect(offset.x).toBe(40);
      expect(guides?.gaps.map(gap => (gap.end - gap.start) / UNIT.x)).toEqual([expect.closeTo(60, 4), expect.closeTo(60, 4)]);
    });

    it("should be on the lines of the grid by its left and its top", () => {
      const { offset } = findMove(hold(sprite({ position: { x: 101, y: 102 } })), { x: 13 * UNIT.x, y: 14 * UNIT.y }, false, snapTo([], 10), SCREEN, 1);

      expect(offset).toEqual({ x: 9, y: 18 });
    });

    it("should be on the grid by what the game draws, for a box that starts before its position", () => {
      const box = createTextDraw({ id: "a", name: "A", text: "_", useBox: true, position: { x: 101, y: 100 }, letterSize: { x: 0, y: 5 }, textSize: { x: 200, y: 0 } });
      const { offset } = findMove(hold(box), { x: 12 * UNIT.x, y: 0 }, true, snapTo([], 10), SCREEN, 1);

      // The box starts 4 pixels before its position, which is a unit and a third.
      expect(101 + offset.x).toBeCloseTo(111.33, 4);
    });

    it("should not be pulled off the axis it keeps to", () => {
      const other = sprite({ id: "b", name: "B", position: { x: 300, y: 103 } });
      const { offset, guides } = findMove(hold(sprite()), { x: 60, y: 6 }, true, snapTo([other], 10), SCREEN, 1);

      expect(offset).toEqual({ x: 20, y: 0 });
      expect(guides?.lines.every(line => line.axis === EAxis.X) ?? true).toBe(true);
    });

    it("should show no guide where it caught on nothing", () => {
      expect(findMove(hold(sprite()), { x: 30, y: 6 }, false, snapTo([]), SCREEN, 1).guides).toBeNull();
    });

    it("should show what it lies on without having been pulled there", () => {
      expect(findMove(hold(sprite({ position: { x: 300, y: 100 } })), { x: 0, y: 30 }, false, snapTo([]), SCREEN, 1).guides?.lines.map(line => line.position)).toEqual([960]);
    });
  });
});

describe("moving TextDraws", () => {
  it("should move each by as much, and carry the wrap edge of a text along", () => {
    const text = createTextDraw({ id: "b", name: "B", text: "Hello", position: { x: 10.1, y: 20 }, textSize: { x: 200, y: 30 } });
    const document = createDocument({ name: "Test", textdraws: [sprite(), text, sprite({ id: "c", name: "C" })] });
    const moved = shiftTextDraws(document, ["a", "b"], { x: 1.1, y: -2 });

    expect(moved.textdraws.map(textdraw => textdraw.position)).toEqual([{ x: Math.fround(101.1), y: 98 }, { x: Math.fround(11.2), y: 18 }, { x: 100, y: 100 }]);
    expect(moved.textdraws[1]?.textSize).toEqual({ x: Math.fround(201.1), y: 30 });
    expect(moved.textdraws[2]).toBe(document.textdraws[2]);
  });

  it("should leave the axis it does not move on exactly as it was", () => {
    const { position } = shiftTextDraw(sprite({ position: { x: 100.1234567, y: 1 } }), { x: 0, y: 4 });

    expect(position).toEqual({ x: Math.fround(100.1234567), y: 5 });
  });

  it("should be the same document when nothing goes anywhere", () => {
    const document = createDocument({ name: "Test", textdraws: [sprite({ alignment: EAlignment.CENTER })] });

    expect(shiftTextDraws(document, ["a"], { x: 0, y: 0 })).toBe(document);
  });
});

describe("a step of one pixel", () => {
  it("should add up to whole units, and come home, however short the numbers are written", () => {
    const places = [100];

    for (const way of [1, 1, 1, -1, -1, -1]) {
      const place = places.at(-1) ?? 0;

      places.push(Number((place + getPixelStep(place, way, UNIT.x)).toFixed(4)));
    }

    expect(places).toEqual([100, 100.33, 100.67, 101, 100.67, 100.33, 100]);
  });

  it("should go as far from a place between two pixels", () => {
    expect(getPixelStep(100.2, 1, 3)).toBeCloseTo(0.33, 2);
  });

  it("should be the size of a pixel down the screen, where a unit is less tall", () => {
    expect(getPixelStep(0, 1, UNIT.y) * UNIT.y).toBeCloseTo(1, 1);
  });
});
