import type { THandle } from "../../src/enums/handle.enum.ts";
import type { IPoint } from "../../src/types/point.type.ts";
import type { IRect } from "../../src/types/rect.type.ts";

import { describe, expect, it } from "vitest";

import { HANDLE_SIDES } from "../../src/consts/handle.const.ts";
import { EAxis } from "../../src/enums/axis.enum.ts";
import { EHandle } from "../../src/enums/handle.enum.ts";
import { createSnapTargets, toFrameCandidates, toGuideCandidates, toRectCandidates } from "../../src/helpers/candidate.helper.ts";
import { growRect, resizeRect } from "../../src/helpers/resize.helper.ts";
import { snapResize } from "../../src/helpers/snap.helper.ts";



/**
 * @description
 * A rectangle to resize, from 10 to 110 across and from 20 to 70 down, twice as wide as it is tall
 */
const RECT: IRect = { x: 10, y: 20, width: 100, height: 50 };

/**
 * @description
 * The eight handles
 */
const HANDLES: ReadonlyArray<THandle> = Object.values(EHandle);

/**
 * @description
 * The four handles on corners
 */
const CORNERS: ReadonlyArray<THandle> = [EHandle.TOP_LEFT, EHandle.TOP_RIGHT, EHandle.BOTTOM_RIGHT, EHandle.BOTTOM_LEFT];

/**
 * @description
 * Make a source of numbers that gives the same ones on every run
 *
 * @param seed - Where the sequence starts
 * @returns A function that gives the next number of the sequence, from 0 up to 1
 */
function createSource(seed: number): () => number {
  let state = seed;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return state / 2 ** 32;
  };
}

/**
 * @description
 * Read where the corner a rectangle is anchored by lies when a handle drags it: the one across from the handle.
 * On an axis the handle drags no edge of, it is the center.
 *
 * @param rect - The rectangle
 * @param handle - The handle
 * @returns The place that stays where it is, on each axis
 */
function getAnchor(rect: IRect, handle: THandle): IPoint {
  const { x, y } = HANDLE_SIDES[handle];

  return { x: rect.x + rect.width * (1 - x) / 2, y: rect.y + rect.height * (1 - y) / 2 };
}

/**
 * @description
 * Check that two rectangles are the same, but for the noise floats leave in a sum
 *
 * @param actual - The rectangle that was made
 * @param expected - The rectangle it should be
 */
function expectClose(actual: IRect, expected: IRect): void {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
  expect(actual.width).toBeCloseTo(expected.width, 6);
  expect(actual.height).toBeCloseTo(expected.height, 6);
}

describe("growRect", () => {
  it("should move the edge a rectangle ends with, and leave the one it starts with", () => {
    expect(growRect(RECT, EAxis.X, 1, 20)).toEqual({ x: 10, y: 20, width: 120, height: 50 });
    expect(growRect(RECT, EAxis.Y, 1, 20)).toEqual({ x: 10, y: 20, width: 100, height: 70 });
  });

  it("should move the edge a rectangle starts with, and leave the one it ends with", () => {
    expect(growRect(RECT, EAxis.X, -1, 20)).toEqual({ x: -10, y: 20, width: 120, height: 50 });
    expect(growRect(RECT, EAxis.Y, -1, 20)).toEqual({ x: 10, y: 0, width: 100, height: 70 });
  });

  it("should move both edges by half when neither is dragged, which leaves the center where it is", () => {
    expect(growRect(RECT, EAxis.X, 0, 20)).toEqual({ x: 0, y: 20, width: 120, height: 50 });
    expect(growRect(RECT, EAxis.Y, 0, 20)).toEqual({ x: 10, y: 10, width: 100, height: 70 });
  });

  it("should shrink a rectangle by a growth below zero, through itself if it is more than its size", () => {
    expect(growRect(RECT, EAxis.X, 1, -30)).toEqual({ x: 10, y: 20, width: 70, height: 50 });
    expect(growRect(RECT, EAxis.Y, 0, -60)).toEqual({ x: 10, y: 50, width: 100, height: -10 });
  });

  it("should leave a rectangle it grows by nothing as it is, and give a rectangle of its own", () => {
    expect(growRect(RECT, EAxis.X, 0, 0)).toEqual(RECT);
    expect(growRect(RECT, EAxis.X, 0, 0)).not.toBe(RECT);
  });
});

describe("resizeRect", () => {
  it("should move the edges each handle drags by how far the pointer went, and leave the others", () => {
    const delta = { x: 5, y: -3 };

    expect(resizeRect(RECT, EHandle.TOP_LEFT, delta)).toEqual({ x: 15, y: 17, width: 95, height: 53 });
    expect(resizeRect(RECT, EHandle.TOP, delta)).toEqual({ x: 10, y: 17, width: 100, height: 53 });
    expect(resizeRect(RECT, EHandle.TOP_RIGHT, delta)).toEqual({ x: 10, y: 17, width: 105, height: 53 });
    expect(resizeRect(RECT, EHandle.RIGHT, delta)).toEqual({ x: 10, y: 20, width: 105, height: 50 });
    expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, delta)).toEqual({ x: 10, y: 20, width: 105, height: 47 });
    expect(resizeRect(RECT, EHandle.BOTTOM, delta)).toEqual({ x: 10, y: 20, width: 100, height: 47 });
    expect(resizeRect(RECT, EHandle.BOTTOM_LEFT, delta)).toEqual({ x: 15, y: 20, width: 95, height: 47 });
    expect(resizeRect(RECT, EHandle.LEFT, delta)).toEqual({ x: 15, y: 20, width: 95, height: 50 });
  });

  it("should leave a rectangle as it is when the pointer has not moved, the ratio kept or not", () => {
    for (const handle of HANDLES) {
      expect(resizeRect(RECT, handle, { x: 0, y: 0 })).toEqual(RECT);
      expect(resizeRect(RECT, handle, { x: 0, y: 0 }, { keepRatio: true })).toEqual(RECT);
      expect(resizeRect(RECT, handle, { x: 0, y: 0 })).not.toBe(RECT);
    }
  });

  it("should not keep the ratio unless it is asked to", () => {
    expect(resizeRect(RECT, EHandle.RIGHT, { x: 20, y: 0 })).toEqual({ x: 10, y: 20, width: 120, height: 50 });
    expect(resizeRect(RECT, EHandle.RIGHT, { x: 20, y: 0 }, {})).toEqual({ x: 10, y: 20, width: 120, height: 50 });
    expect(resizeRect(RECT, EHandle.RIGHT, { x: 20, y: 0 }, { keepRatio: false })).toEqual({ x: 10, y: 20, width: 120, height: 50 });
  });

  it("should leave a rectangle dragged through itself with a negative size, and its other edge where it was", () => {
    expect(resizeRect(RECT, EHandle.RIGHT, { x: -150, y: 0 })).toEqual({ x: 10, y: 20, width: -50, height: 50 });
    expect(resizeRect(RECT, EHandle.TOP, { x: 0, y: 80 })).toEqual({ x: 10, y: 100, width: 100, height: -30 });
    expect(resizeRect(RECT, EHandle.BOTTOM_LEFT, { x: 130, y: -70 })).toEqual({ x: 140, y: 20, width: -30, height: -20 });
  });

  it("should resize a rectangle that came with a negative size by the same edges", () => {
    expect(resizeRect({ x: 110, y: 20, width: -100, height: 50 }, EHandle.RIGHT, { x: 5, y: 0 })).toEqual({ x: 110, y: 20, width: -95, height: 50 });
    expect(resizeRect({ x: 110, y: 20, width: -100, height: 50 }, EHandle.LEFT, { x: 5, y: 0 })).toEqual({ x: 115, y: 20, width: -105, height: 50 });
  });

  describe("with the ratio kept, by a handle on a side", () => {
    it("should follow the edge the handle drags, and grow the other axis by the ratio, centered", () => {
      expect(resizeRect(RECT, EHandle.RIGHT, { x: 20, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 15, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.LEFT, { x: -20, y: 0 }, { keepRatio: true })).toEqual({ x: -10, y: 15, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.BOTTOM, { x: 0, y: 10 }, { keepRatio: true })).toEqual({ x: 0, y: 20, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.TOP, { x: 0, y: -10 }, { keepRatio: true })).toEqual({ x: 0, y: 10, width: 120, height: 60 });
    });

    it("should not mind how far the pointer goes along the edge", () => {
      expect(resizeRect(RECT, EHandle.RIGHT, { x: 20, y: 999 }, { keepRatio: true })).toEqual({ x: 10, y: 15, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.TOP, { x: -999, y: -10 }, { keepRatio: true })).toEqual({ x: 0, y: 10, width: 120, height: 60 });
    });

    it("should shrink the other axis as the edge comes in, and turn it over as the edge goes through", () => {
      expect(resizeRect(RECT, EHandle.RIGHT, { x: -50, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 32.5, width: 50, height: 25 });
      expect(resizeRect(RECT, EHandle.RIGHT, { x: -150, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 57.5, width: -50, height: -25 });
    });
  });

  describe("with the ratio kept, by a handle on a corner", () => {
    it("should follow the edge the pointer takes the further for the size of the rectangle on its axis", () => {
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 20, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 0, y: 10 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 20, y: 30 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 160, height: 80 });
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 80, y: 30 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 180, height: 90 });
    });

    it("should follow the edge of the x axis when the pointer takes both as far", () => {
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 20, y: 10 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 20, y: -10 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 120, height: 60 });
    });

    it("should leave the corner across from each handle where it is", () => {
      expect(resizeRect(RECT, EHandle.TOP_LEFT, { x: -20, y: 0 }, { keepRatio: true })).toEqual({ x: -10, y: 10, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.TOP_RIGHT, { x: 20, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 10, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.BOTTOM_LEFT, { x: -20, y: 0 }, { keepRatio: true })).toEqual({ x: -10, y: 20, width: 120, height: 60 });
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: 20, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 120, height: 60 });
    });

    it("should shrink the rectangle as the corner comes in, and turn it over as the corner goes through the one across", () => {
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: -50, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 50, height: 25 });
      expect(resizeRect(RECT, EHandle.BOTTOM_RIGHT, { x: -150, y: 0 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: -50, height: -25 });
      expect(resizeRect(RECT, EHandle.TOP_LEFT, { x: 150, y: 0 }, { keepRatio: true })).toEqual({ x: 160, y: 95, width: -50, height: -25 });
    });
  });

  it("should keep the ratio of every rectangle that has one, whatever the handle and wherever the pointer goes", () => {
    const next = createSource(0x5EED);

    for (let index = 0; index < 2000; index++) {
      const rect = { x: next() * 600 - 100, y: next() * 400 - 100, width: (next() - 0.3) * 300, height: (next() - 0.3) * 200 };
      const handle = HANDLES[Math.floor(next() * 8)]!;
      const resized = resizeRect(rect, handle, { x: (next() - 0.5) * 400, y: (next() - 0.5) * 400 }, { keepRatio: true });
      const anchor = getAnchor(rect, handle);

      expect(resized.width * rect.height).toBeCloseTo(resized.height * rect.width, 5);
      expect(getAnchor(resized, handle).x).toBeCloseTo(anchor.x, 6);
      expect(getAnchor(resized, handle).y).toBeCloseTo(anchor.y, 6);
    }
  });

  it("should bring the corner at least as far as the pointer on both axes, when the pointer pulls it out", () => {
    const next = createSource(0xC0DE);

    for (let index = 0; index < 500; index++) {
      const pointer = { x: next() * 300, y: next() * 300 };
      const resized = resizeRect(RECT, EHandle.BOTTOM_RIGHT, pointer, { keepRatio: true });

      expect(resized.width).toBeGreaterThanOrEqual(RECT.width + pointer.x - 1e-9);
      expect(resized.height).toBeGreaterThanOrEqual(RECT.height + pointer.y - 1e-9);
    }
  });

  it("should resize a rectangle without a width or a height freely, since it has no ratio to keep", () => {
    const flat = { x: 10, y: 20, width: 100, height: 0 };
    const thin = { x: 10, y: 20, width: 0, height: 50 };

    expect(resizeRect(flat, EHandle.BOTTOM_RIGHT, { x: 20, y: 30 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 120, height: 30 });
    expect(resizeRect(thin, EHandle.RIGHT, { x: 20, y: 30 }, { keepRatio: true })).toEqual({ x: 10, y: 20, width: 20, height: 50 });
    expect(resizeRect({ ...flat, width: 0 }, EHandle.TOP_LEFT, { x: -5, y: -5 }, { keepRatio: true })).toEqual({ x: 5, y: 15, width: 5, height: 5 });
  });

  it("should change nothing of what it is given", () => {
    const rect = Object.freeze({ ...RECT });
    const delta = Object.freeze({ x: 5, y: 5 });
    const options = Object.freeze({ keepRatio: true });

    expect(() => resizeRect(rect, EHandle.TOP_LEFT, delta, options)).not.toThrow();
    expect(rect).toEqual(RECT);
  });
});

describe("resizeRect and snapResize", () => {
  /**
   * @description
   * Lay out something to snap to at random: a frame, a few rectangles and a few guides
   *
   * @param next - The source of numbers
   * @returns What a rectangle can snap to
   */
  function createTargets(next: () => number): ReturnType<typeof createSnapTargets> {
    const rects = Array.from({ length: 1 + Math.floor(next() * 6) }, (_, index) => toRectCandidates({ x: Math.round(next() * 500), y: Math.round(next() * 300), width: Math.round(next() * 120), height: Math.round(next() * 80) }, `r${index}`));
    const guides = toGuideCandidates(Array.from({ length: Math.floor(next() * 4) }, (_, index) => ({ id: `g${index}`, axis: next() < 0.5 ? EAxis.X : EAxis.Y, position: Math.round(next() * 500) })));

    return createSnapTargets([...toFrameCandidates({ x: 0, y: 0, width: 640, height: 448 }), ...rects.flat(), ...guides]);
  }

  /**
   * @description
   * Pick how a rectangle snaps at random: a threshold, a grid one time in three, and the ratio kept one time in two
   *
   * @param next - The source of numbers
   * @returns The options
   */
  function createOptions(next: () => number): Parameters<typeof snapResize>[3] {
    const threshold = 1 + next() * 12;
    const keepRatio = next() < 0.5;

    return next() < 0.33
      ? { threshold, keepRatio, grid: { size: { x: 4 + Math.floor(next() * 12), y: 4 + Math.floor(next() * 12) }, origin: { x: Math.floor(next() * 8), y: Math.floor(next() * 8) } } }
      : { threshold, keepRatio };
  }

  it("should drag the same edges for every handle", () => {
    const targets = createSnapTargets(toGuideCandidates([{ id: "left", axis: EAxis.X, position: 7 }, { id: "top", axis: EAxis.Y, position: 17 }, { id: "right", axis: EAxis.X, position: 113 }, { id: "bottom", axis: EAxis.Y, position: 73 }]));

    for (const handle of HANDLES) {
      const dragged = resizeRect(RECT, handle, { x: 1, y: 1 });
      const { rect: snapped } = snapResize(RECT, handle, targets, { threshold: 10 });

      expect([dragged.x !== RECT.x, dragged.y !== RECT.y, dragged.x + dragged.width !== RECT.x + RECT.width, dragged.y + dragged.height !== RECT.y + RECT.height])
        .toEqual([snapped.x !== RECT.x, snapped.y !== RECT.y, snapped.x + snapped.width !== RECT.x + RECT.width, snapped.y + snapped.height !== RECT.y + RECT.height]);
    }
  });

  it("should make of a rectangle, for the delta a snap reports, what the snap made of it, whatever the rectangle, the handle and the options", () => {
    const next = createSource(0xA11CE);
    let snaps = 0;

    for (let index = 0; index < 6000; index++) {
      const degenerate = next();
      const rect = {
        x: Math.round(next() * 600 - 50),
        y: Math.round(next() * 400 - 50),
        width: degenerate < 0.05 ? 0 : Math.round((next() - 0.2) * 300),
        height: degenerate > 0.95 ? 0 : Math.round((next() - 0.2) * 200),
      };
      const handle = HANDLES[Math.floor(next() * 8)]!;
      const options = createOptions(next);
      const result = snapResize(rect, handle, createTargets(next), options);

      snaps += result.delta.x !== 0 || result.delta.y !== 0 ? 1 : 0;

      expectClose(resizeRect(rect, handle, result.delta, { keepRatio: options.keepRatio === true }), result.rect);
    }

    expect(snaps).toBeGreaterThan(1500);
  });

  describe("for rectangles of every ratio, a millionth of a unit to a thousand units wide and tall", () => {
    /**
     * @description
     * The sizes a side is picked around, from a millionth of a unit to a thousand units
     */
    const SIZES: ReadonlyArray<number> = [1e-6, 1e-3, 1, 100, 1000];

    /**
     * @description
     * Snap rectangles of every ratio by their handles, and measure how far what resizeRect makes of each one,
     * for the delta the snap reports, is from what the snap made of it
     *
     * @param count - How many rectangles to snap
     * @returns For each rectangle, whether its ratio was kept, how many times longer it is on one axis than on the other,
     * and the furthest any of its four numbers is off
     */
    function measure(count: number): Array<readonly [keepRatio: boolean, ratio: number, off: number]> {
      const next = createSource(0xFEED);

      return Array.from({ length: count }, () => {
        const rect = {
          x: next() * 600 - 50,
          y: next() * 400 - 50,
          width: SIZES[Math.floor(next() * SIZES.length)]! * (0.5 + next()),
          height: SIZES[Math.floor(next() * SIZES.length)]! * (0.5 + next()),
        };
        const handle = HANDLES[Math.floor(next() * 8)]!;
        const options = createOptions(next);
        const keepRatio = options.keepRatio === true;
        const snapped = snapResize(rect, handle, createTargets(next), options);
        const resized = resizeRect(rect, handle, snapped.delta, { keepRatio });
        const off = Math.max(
          Math.abs(resized.x - snapped.rect.x),
          Math.abs(resized.y - snapped.rect.y),
          Math.abs(resized.width - snapped.rect.width),
          Math.abs(resized.height - snapped.rect.height),
        );

        return [keepRatio, Math.max(rect.width / rect.height, rect.height / rect.width), off] as const;
      });
    }

    it("should be off the snap by the last digits of a coordinate at most, without the ratio kept", () => {
      const free = measure(20_000).filter(([keepRatio]) => !keepRatio);

      expect(free.length).toBeGreaterThan(5000);
      expect(Math.max(...free.map(([, , off]) => off))).toBeLessThanOrEqual(1e-12);
    });

    it("should be off the snap by what floats round off times the ratio of the rectangle at most, with the ratio kept", () => {
      const kept = measure(20_000).filter(([keepRatio]) => keepRatio);

      expect(kept.length).toBeGreaterThan(5000);

      for (const [, ratio, off] of kept) {
        expect(off).toBeLessThanOrEqual(1e-12 * ratio);
      }
    });

    it("should be off the snap by more than a millionth of a unit for some rectangle ten million times longer than it is wide, with the ratio kept", () => {
      const long = measure(20_000).filter(([keepRatio, ratio]) => keepRatio && ratio >= 1e7);
      const usual = measure(20_000).filter(([keepRatio, ratio]) => keepRatio && ratio <= 1e4);

      expect(Math.max(...long.map(([, , off]) => off))).toBeGreaterThan(1e-6);
      expect(Math.max(...usual.map(([, , off]) => off))).toBeLessThan(1e-8);
    });
  });

  it("should leave a rectangle it resized, once snapped, the first rectangle resized by the same handle", () => {
    const next = createSource(0xB0B);

    for (let index = 0; index < 4000; index++) {
      const rect = { x: Math.round(next() * 500), y: Math.round(next() * 300), width: 20 + Math.round(next() * 200), height: 20 + Math.round(next() * 150) };
      const handle = HANDLES[Math.floor(next() * 8)]!;
      const options = createOptions(next);
      const keepRatio = options.keepRatio === true;
      const dragged = resizeRect(rect, handle, { x: (next() - 0.4) * 150, y: (next() - 0.4) * 150 }, { keepRatio });
      const { rect: snapped } = snapResize(dragged, handle, createTargets(next), options);
      const anchor = getAnchor(rect, handle);
      const reach = { x: snapped.x + snapped.width * (1 + HANDLE_SIDES[handle].x) / 2 - (rect.x + rect.width * (1 + HANDLE_SIDES[handle].x) / 2), y: snapped.y + snapped.height * (1 + HANDLE_SIDES[handle].y) / 2 - (rect.y + rect.height * (1 + HANDLE_SIDES[handle].y) / 2) };

      if (dragged.width !== 0 && dragged.height !== 0) {
        expectClose(resizeRect(rect, handle, reach, { keepRatio }), snapped);
      }

      if (keepRatio || CORNERS.includes(handle)) {
        expect(getAnchor(snapped, handle).x).toBeCloseTo(anchor.x, 6);
        expect(getAnchor(snapped, handle).y).toBeCloseTo(anchor.y, 6);
      }
    }
  });

  it("should have nothing to add to what the pointer made when nothing is near", () => {
    const nothing = createSnapTargets([]);

    for (const handle of HANDLES) {
      for (const keepRatio of [false, true]) {
        const dragged = resizeRect(RECT, handle, { x: 13.5, y: -7.25 }, { keepRatio });

        expect(snapResize(dragged, handle, nothing, { threshold: 5, keepRatio })).toEqual({ rect: dragged, delta: { x: 0, y: 0 }, lines: [], gaps: [] });
      }
    }
  });

  it("should grow the axis a side handle does not drag about the same center, the pointer first and the snap after", () => {
    const guide = createSnapTargets(toGuideCandidates([{ id: "x", axis: EAxis.X, position: 140 }]));
    const dragged = resizeRect(RECT, EHandle.RIGHT, { x: 27, y: 0 }, { keepRatio: true });
    const { rect: snapped } = snapResize(dragged, EHandle.RIGHT, guide, { threshold: 5, keepRatio: true });

    expect(dragged).toEqual({ x: 10, y: 13.25, width: 127, height: 63.5 });
    expect(snapped).toEqual({ x: 10, y: 12.5, width: 130, height: 65 });
    expect(snapped).toEqual(resizeRect(RECT, EHandle.RIGHT, { x: 30, y: 0 }, { keepRatio: true }));
  });
});
