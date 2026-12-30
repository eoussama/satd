import type { ITextDraw } from "@satd/model";

import type { ISnapping } from "../types/move.type.ts";

import { createTextDraw, EFont } from "@satd/model";
import { EAxis, ESnapSource } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { layOut } from "../../test/layout.ts";
import { DEFAULT_CANVAS_SETTINGS } from "../consts/settings.const.ts";
import { DEFAULT_VIEW_OPTIONS, RULER_SIZE } from "../consts/view.const.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { createTargets, getSnapOptions } from "../move/snapping.helper.ts";
import { findGuidePlace, findRuler, getShownPlace, isGuideLost } from "./place.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const CAMERA = { x: 0, y: 0, zoom: 1 };
const STAGE = { width: 1000, height: 800 };

/**
 * @description
 * Create a sprite of 50 by 50 units at 100.4, 100.4
 *
 * @returns The sprite
 */
function sprite(): ITextDraw {
  return createTextDraw({ id: "a", name: "a", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100.4, y: 100.4 }, textSize: { x: 50, y: 50 } });
}

/**
 * @description
 * Lay out what a guide catches on: the screen and the sprite
 *
 * @param options - What differs from the view options as they come
 * @returns What it catches on, and how
 */
function snapping(options: Partial<typeof DEFAULT_VIEW_OPTIONS> = {}): ISnapping {
  const others = [sprite()];

  return {
    targets: createTargets(layOut(others), [], [others], { x: 0, y: 0, ...SCREEN }, DEFAULT_CANVAS_SETTINGS.snapTargets),
    options: getSnapOptions(CAMERA, SCREEN, { ...DEFAULT_VIEW_OPTIONS, ...options }, DEFAULT_CANVAS_SETTINGS),
  };
}

describe("where a guide goes", () => {
  it("should be the nearest whole unit where nothing else is near, on its own axis alone", () => {
    expect(findGuidePlace(EAxis.X, { x: 601, y: 7 }, snapping(), SCREEN, CAMERA)).toEqual({ position: 200, guides: null });
    expect(findGuidePlace(EAxis.Y, { x: 3, y: 121 }, snapping(), SCREEN, CAMERA)).toEqual({ position: 50, guides: null });
  });

  it("should be right on an edge or the middle of the screen that is near", () => {
    const caught = findGuidePlace(EAxis.X, { x: 956, y: 700 }, snapping(), SCREEN, CAMERA);

    expect(caught.position).toBe(320);
    expect(caught.guides?.lines).toMatchObject([{ axis: EAxis.X, position: 960, source: ESnapSource.FRAME }]);
    expect(findGuidePlace(EAxis.Y, { x: 5, y: 1083 }, snapping(), SCREEN, CAMERA).position).toBe(448);
  });

  it("should be right on an edge or the middle of a TextDraw that is near, whatever the number that makes, with a line that reaches it", () => {
    const edge = findGuidePlace(EAxis.X, { x: 299, y: 700 }, snapping(), SCREEN, CAMERA);

    expect(edge.position).toBe(100.4);
    expect(edge.guides?.lines[0]).toMatchObject({ axis: EAxis.X, end: 700, id: "a", source: ESnapSource.RECT });
    expect(findGuidePlace(EAxis.X, { x: 378, y: 700 }, snapping(), SCREEN, CAMERA).position).toBe(125.4);
  });

  it("should be the nearest line of the grid while that shows", () => {
    expect(findGuidePlace(EAxis.X, { x: 610, y: 7 }, snapping({ grid: true, gridSize: 16 }), SCREEN, CAMERA)).toEqual({ position: 208, guides: null });
  });

  it("should be where the pointer is while it catches on nothing, as fine as the display shows", () => {
    expect(findGuidePlace(EAxis.X, { x: 956, y: 0 }, null, SCREEN, CAMERA)).toEqual({ position: 318.7, guides: null });
    expect(findGuidePlace(EAxis.X, { x: 956, y: 0 }, null, SCREEN, { ...CAMERA, zoom: 32 }).position).toBe(318.67);
  });

  it("should be drawn where the frames are, which is where the game fills the pixels in the game view", () => {
    expect(getShownPlace({ axis: EAxis.X, position: 100.4 }, SCREEN, EViewMode.OUTLINE)).toBeCloseTo(301.2);
    expect(getShownPlace({ axis: EAxis.X, position: 100.4 }, SCREEN, EViewMode.GAME)).toBe(302);
    expect(getShownPlace({ axis: EAxis.Y, position: 224 }, SCREEN, EViewMode.GAME)).toBe(540);
  });
});

describe("where a guide is gone once it is let go of", () => {
  it("should be over the ruler it comes from, and not over the other one", () => {
    expect(isGuideLost(EAxis.Y, { x: 300, y: RULER_SIZE - 1 }, STAGE, DEFAULT_VIEW_OPTIONS)).toBe(true);
    expect(isGuideLost(EAxis.Y, { x: 5, y: 300 }, STAGE, DEFAULT_VIEW_OPTIONS)).toBe(false);
    expect(isGuideLost(EAxis.X, { x: RULER_SIZE - 1, y: 300 }, STAGE, DEFAULT_VIEW_OPTIONS)).toBe(true);
    expect(isGuideLost(EAxis.X, { x: 300, y: 5 }, STAGE, DEFAULT_VIEW_OPTIONS)).toBe(false);
  });

  it("should be off the canvas, on every side, and nowhere on it while the rulers are hidden", () => {
    for (const place of [{ x: -1, y: 300 }, { x: 300, y: -1 }, { x: 1000, y: 300 }, { x: 300, y: 800 }]) {
      expect(isGuideLost(EAxis.X, place, STAGE, DEFAULT_VIEW_OPTIONS)).toBe(true);
      expect(isGuideLost(EAxis.Y, place, STAGE, DEFAULT_VIEW_OPTIONS)).toBe(true);
    }

    expect(isGuideLost(EAxis.Y, { x: 300, y: 1 }, STAGE, { ...DEFAULT_VIEW_OPTIONS, rulers: false })).toBe(false);
  });
});

describe("the ruler at a place", () => {
  it("should be the one level guides come out of at the top, and the one upright guides do at the left", () => {
    expect(findRuler({ x: 300, y: 5 }, DEFAULT_VIEW_OPTIONS)).toBe(EAxis.Y);
    expect(findRuler({ x: 5, y: 300 }, DEFAULT_VIEW_OPTIONS)).toBe(EAxis.X);
    expect(findRuler({ x: 300, y: 300 }, DEFAULT_VIEW_OPTIONS)).toBeNull();
  });

  it("should be neither in the corner, nor while the rulers are hidden", () => {
    expect(findRuler({ x: 5, y: 5 }, DEFAULT_VIEW_OPTIONS)).toBeNull();
    expect(findRuler({ x: 300, y: 5 }, { ...DEFAULT_VIEW_OPTIONS, rulers: false }, 8)).toBeNull();
  });

  it("should be found a little past its edge by whoever asks for that, and be the same one beside the corner", () => {
    expect(findRuler({ x: 300, y: RULER_SIZE + 6 }, DEFAULT_VIEW_OPTIONS, 8)).toBe(EAxis.Y);
    expect(findRuler({ x: RULER_SIZE + 6, y: 300 }, DEFAULT_VIEW_OPTIONS, 8)).toBe(EAxis.X);
    expect(findRuler({ x: 5, y: RULER_SIZE + 2 }, DEFAULT_VIEW_OPTIONS, 8)).toBe(EAxis.X);
    expect(findRuler({ x: 300, y: RULER_SIZE + 8 }, DEFAULT_VIEW_OPTIONS, 8)).toBeNull();
  });
});
