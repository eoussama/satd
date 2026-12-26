import type { IClickArea } from "../types/play.type.ts";

import { describe, expect, it } from "vitest";

import { createRandom } from "../../test/random.ts";
import { findPointed } from "./area.helper.ts";
import { cutToScreen, findPlaces, hasRoom, toReadingOrder } from "./place.helper.ts";



const SCREEN = { width: 640, height: 480 };

/**
 * @description
 * Make a place the cursor is tested in
 *
 * @param id - The id of its TextDraw
 * @param left - Where its left edge is
 * @param top - Where its top edge is
 * @param right - Where its right edge is
 * @param bottom - Where its bottom edge is
 * @returns The place
 */
function area(id: string, left: number, top: number, right: number, bottom: number): IClickArea {
  return { id, rectangle: { left, top, right, bottom } };
}

describe("where the keyboard points", () => {
  it("should be the middle of what nothing lies over", () => {
    expect(findPlaces([area("a", 10, 20, 30, 41), area("b", 100, 20, 120, 40)], SCREEN)).toEqual(new Map([["a", { x: 20, y: 30 }], ["b", { x: 110, y: 30 }]]));
  });

  it("should be the middle of what shows on the screen of something that goes beyond its edge", () => {
    expect(findPlaces([area("a", 600, -100, 2000, 100)], SCREEN).get("a")).toEqual({ x: 620, y: 50 });
  });

  it("should be beside what wins the click in its middle", () => {
    const areas = [area("panel", 0, 0, 100, 100), area("button", 20, 20, 80, 80)];
    const place = findPlaces(areas, SCREEN).get("panel");

    expect(findPointed(areas, place ?? { x: -1, y: -1 })).toEqual(["panel"]);
  });

  it("should be nowhere for what others lie over all of, what is off the screen, and what has no size", () => {
    const areas = [
      area("under", 0, 0, 100, 100),
      area("beyond", 700, 0, 800, 50),
      area("flat", 200, 200, 300, 200),
      area("turned", 300, 200, 200, 300),
      area("left half", -10, 0, 50, 100),
      area("right half", 50, 0, 100, 200),
    ];

    expect([...findPlaces(areas, SCREEN).keys()]).toEqual(["left half", "right half"]);
  });

  it("should be a pixel at which a click names it, for each of them that has one, whatever lies over what", () => {
    const random = createRandom(7);
    const size = { width: 40, height: 30 };
    const number = (end: number): number => Math.floor(random() * end);

    for (let round = 0; round < 60; round++) {
      const areas = Array.from({ length: 1 + number(14) }, (_, index) => {
        const [left, top] = [number(40) - 5, number(30) - 5];

        return area(`${index}`, left, top, left + number(20) - 2, top + number(16) - 2);
      });
      const winners = new Set(Array.from({ length: size.width * size.height }, (_, pixel) => findPointed(areas, { x: pixel % size.width, y: Math.floor(pixel / size.width) }).at(-1)));
      const places = findPlaces(areas, size);

      expect([...places.keys()].sort()).toEqual([...winners].filter(id => id !== undefined).sort());
      expect([...places].filter(([id, place]) => findPointed(areas, place).at(-1) !== id)).toEqual([]);
    }
  });

  it("should be found in a moment for a screen full of them", () => {
    const random = createRandom(3);
    const areas = Array.from({ length: 2304 }, (_, index) => {
      const [left, top] = [Math.floor(random() * 1800), Math.floor(random() * 1000)];

      return area(`${index}`, left, top, left + Math.floor(random() * 900), top + Math.floor(random() * 500));
    });
    const start = performance.now();

    findPlaces(areas, { width: 1920, height: 1080 });

    // A tenth of that on a quiet machine.
    expect(performance.now() - start).toBeLessThan(2000);
  });
});

describe("what of a rectangle is on the screen", () => {
  it("should end at the edges of the screen", () => {
    expect(cutToScreen({ left: -5, top: 10, right: 700, bottom: 500 }, SCREEN)).toEqual({ left: 0, top: 10, right: 640, bottom: 480 });
  });

  it("should have room for the cursor only where it is wider and taller than nothing", () => {
    expect(hasRoom({ left: 0, top: 0, right: 1, bottom: 1 })).toBe(true);
    expect(hasRoom({ left: 1, top: 0, right: 1, bottom: 1 })).toBe(false);
    expect(hasRoom({ left: 0, top: 2, right: 1, bottom: 1 })).toBe(false);
  });
});

describe("the order of the screen", () => {
  const order = (...areas: ReadonlyArray<IClickArea>): Array<string> => toReadingOrder(areas, ({ rectangle }) => rectangle).map(({ id }) => id);

  it("should go row by row, and each row from the left, whatever the order of the ids", () => {
    expect(order(area("d", 200, 100, 300, 120), area("c", 0, 100, 100, 120), area("b", 200, 0, 300, 20), area("a", 0, 0, 100, 20))).toEqual(["a", "b", "c", "d"]);
  });

  it("should keep a row together when one in it stands a little higher", () => {
    expect(order(area("b", 200, 97, 300, 117), area("a", 0, 100, 100, 120))).toEqual(["a", "b"]);
  });

  it("should not take what lies on a tall panel for a row with it", () => {
    expect(order(area("second", 0, 60, 50, 80), area("first", 300, 10, 350, 30), area("panel", 100, 0, 640, 480))).toEqual(["panel", "first", "second"]);
  });
});
