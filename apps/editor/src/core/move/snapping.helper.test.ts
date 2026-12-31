import type { ITextDraw } from "@satd/model";

import { createTextDraw, EFont, EPieceKind } from "@satd/model";
import { EAxis, ESnapSource } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { layOut } from "../../test/layout.ts";
import { putPiece } from "../../test/pieces.ts";
import { DEFAULT_CANVAS_SETTINGS } from "../consts/settings.const.ts";
import { DEFAULT_VIEW_OPTIONS } from "../consts/view.const.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { createTargets, getSnapOptions, isTouching, tidyRect } from "./snapping.helper.ts";



const SCREEN = { width: 1920, height: 1080 };
const VIEW = { x: 0, y: 0, width: 1920, height: 1080 };
const ALL = DEFAULT_CANVAS_SETTINGS.snapTargets;

/**
 * @description
 * Create a sprite of 10 by 10 units
 *
 * @param id - Its id
 * @param x - Where it is across the canvas
 * @returns The sprite
 */
function sprite(id: string, x: number): ITextDraw {
  return createTextDraw({ id, name: id, font: EFont.SPRITE, text: "hud:radardisc", position: { x, y: 100 }, textSize: { x: 10, y: 10 } });
}

describe("what a drag can catch on", () => {
  it("should be the edges and the middle of the screen, and the sides and the middles of the others", () => {
    const others = [sprite("b", 100)];
    const { candidates, neighbors } = createTargets(layOut(others), [], others.map(other => [other]), VIEW, ALL);

    expect(candidates.x.map(candidate => [candidate.position, candidate.source])).toEqual([
      [0, ESnapSource.FRAME],
      [300, ESnapSource.RECT],
      [315, ESnapSource.RECT],
      [330, ESnapSource.RECT],
      [960, ESnapSource.FRAME],
      [1920, ESnapSource.FRAME],
    ]);
    expect(neighbors.x).toHaveLength(1);
  });

  it("should leave out what the settings turn off", () => {
    const others = [sprite("b", 100)];
    const screenOnly = createTargets(layOut(others), [], others.map(other => [other]), VIEW, { ...ALL, [ESnapTarget.TEXTDRAWS]: false });
    const othersOnly = createTargets(layOut(others), [], others.map(other => [other]), VIEW, { ...ALL, [ESnapTarget.SCREEN]: false });

    expect(screenOnly.candidates.x.map(candidate => candidate.position)).toEqual([0, 960, 1920]);
    expect(screenOnly.neighbors.x).toEqual([]);
    expect(othersOnly.candidates.x.map(candidate => candidate.position)).toEqual([300, 315, 330]);
  });

  it("should be the guides too, where they are in the world, but for those that are not in view and unless the settings turn them off", () => {
    const guides = [{ id: "one", axis: EAxis.X, position: 100 }, { id: "two", axis: EAxis.Y, position: 112 }, { id: "far", axis: EAxis.X, position: 900 }];
    const { candidates } = createTargets(layOut([]), guides, [], VIEW, { ...ALL, [ESnapTarget.SCREEN]: false });
    const none = createTargets(layOut([]), guides, [], VIEW, { ...ALL, [ESnapTarget.SCREEN]: false, [ESnapTarget.GUIDES]: false });

    expect(candidates.x).toEqual([{ axis: EAxis.X, position: 300, start: null, end: null, source: ESnapSource.GUIDE, id: "one" }]);
    expect(candidates.y).toMatchObject([{ position: 270, id: "two" }]);
    expect(none.candidates).toEqual({ x: [], y: [] });
  });

  it("should be the frame of a group, and what is in it by itself too, while its neighbor is the group alone", () => {
    const group = [sprite("b", 100), sprite("c", 140)];
    const { candidates, neighbors } = createTargets(layOut(group), [], [group], VIEW, { ...ALL, [ESnapTarget.SCREEN]: false });

    // The middle of the group is at 125 units, where nothing of what is in it is.
    expect(new Set(candidates.x.map(({ position }) => position))).toEqual(new Set([300, 315, 330, 375, 420, 435, 450]));
    expect(neighbors.x).toMatchObject([{ start: 300, end: 450 }]);
  });

  it("should be the frame alone of what is ready-made, and no step of a ring or strip of a gradient, by itself as in a group", () => {
    const { groups, textdraws } = putPiece(putPiece(nest(), EPieceKind.GRADIENT, {}, { x: 100, y: 100 }, { x: 40, y: 40 }), EPieceKind.BUTTON, { text: "Longer than the button is wide" }, { x: 200, y: 100 }, { x: 20, y: 24 });
    const read = (things: Parameters<typeof createTargets>[2]): ReadonlySet<number> => new Set(createTargets(layOut(textdraws), [], things, VIEW, { ...ALL, [ESnapTarget.SCREEN]: false }, groups).candidates.x.map(({ position }) => position));

    expect(read([textdraws.slice(0, 12), textdraws.slice(12)])).toEqual(new Set([300, 360, 420, 600, 630, 660]));
    // What the group both are in has more is its own middle.
    expect(read([textdraws])).toEqual(new Set([300, 360, 420, 480, 600, 630, 660]));
    expect(createTargets(layOut(textdraws), [], [textdraws.slice(0, 12)], VIEW, { ...ALL, [ESnapTarget.SCREEN]: false }, groups).candidates.y).toHaveLength(3);
  });

  it("should leave out a TextDraw that is not in view", () => {
    const others = [sprite("b", 100), sprite("c", 400)];
    const { neighbors } = createTargets(layOut(others), [], others.map(other => [other]), { x: 0, y: 0, width: 600, height: 600 }, ALL);

    expect(neighbors.x.map(neighbor => neighbor.start)).toEqual([300]);
  });
});

describe("how a drag catches", () => {
  it("should be from as far on the display at every zoom", () => {
    const canvas = { ...DEFAULT_CANVAS_SETTINGS, snapThreshold: 8 };

    expect(getSnapOptions({ x: 0, y: 0, zoom: 1 }, SCREEN, DEFAULT_VIEW_OPTIONS, canvas).threshold).toBe(8);
    expect(getSnapOptions({ x: 0, y: 0, zoom: 4 }, SCREEN, DEFAULT_VIEW_OPTIONS, canvas).threshold).toBe(2);
  });

  it("should be on the grid only while it shows, and the settings have things catch on it", () => {
    const camera = { x: 0, y: 0, zoom: 1 };
    const shown = { ...DEFAULT_VIEW_OPTIONS, grid: true, gridSize: 8 };

    expect(getSnapOptions(camera, SCREEN, DEFAULT_VIEW_OPTIONS, DEFAULT_CANVAS_SETTINGS).grid).toBeUndefined();
    expect(getSnapOptions(camera, SCREEN, shown, DEFAULT_CANVAS_SETTINGS).grid?.size).toEqual({ x: 24, y: 8 * 1080 / 448 });
    expect(getSnapOptions(camera, SCREEN, shown, { ...DEFAULT_CANVAS_SETTINGS, snapTargets: { ...ALL, [ESnapTarget.GRID]: false } }).grid).toBeUndefined();
  });
});

describe("a rectangle without its noise", () => {
  it("should have the edges it had, to what shows", () => {
    expect(tidyRect({ x: 750.99005, y: 241.07144, width: 119.99995, height: 96.42857 })).toEqual({ x: 750.99, y: 241.071, width: expect.closeTo(120, 9), height: expect.closeTo(96.429, 9) });
  });
});

describe("touching", () => {
  it("should count an edge, and a place with no size", () => {
    expect(isTouching({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 5, width: 5, height: 5 })).toBe(true);
    expect(isTouching({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 0, height: 0 })).toBe(true);
    expect(isTouching({ x: 0, y: 0, width: 10, height: 10 }, { x: 11, y: 5, width: 5, height: 5 })).toBe(false);
  });
});
