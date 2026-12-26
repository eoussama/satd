import type { ISpriteCommand } from "@satd/layout";

import { ECommandKind } from "@satd/layout";
import { createSurface } from "@satd/raster";
import { describe, expect, it } from "vitest";
import { cutToMap, EHudClient, layoutMap, listTiles } from "../../src/index.ts";



/**
 * @description
 * The map of SA-MP 0.3.7 at 1920 by 1080
 */
const MAP = layoutMap({ width: 1920, height: 1080 }, EHudClient.CURRENT);

/**
 * @description
 * List the tiles around a place as sprites
 *
 * @param place - The place, in meters
 * @param place.x - How far east it is
 * @param place.y - How far north it is
 * @returns The tiles
 */
function listSprites(place?: { x: number; y: number }): Array<ISpriteCommand> {
  return listTiles(MAP, place).flatMap(command => command.kind === ECommandKind.SPRITE ? [command] : []);
}

describe("the tiles of the map", () => {
  it("should be the two around Grove Street unless another place is given", () => {
    expect(listSprites().map(tile => tile.name.texture)).toEqual(["radar118", "radar119"]);
    expect(listSprites().every(tile => tile.name.library === tile.name.texture)).toBe(true);
  });

  it("should be counted from the upper left corner of San Andreas, with two digits at the least", () => {
    expect(listSprites({ x: -2750, y: 2750 }).map(tile => tile.name.texture)).toEqual(["radar00"]);
    expect(listSprites({ x: 2750, y: -2750 }).map(tile => tile.name.texture)).toEqual(["radar143"]);
    expect(listSprites({ x: 0, y: 0 }).map(tile => tile.name.texture)).toEqual(["radar65", "radar66", "radar77", "radar78"]);
  });

  it("should leave out what lies past the edge of San Andreas", () => {
    expect(listSprites({ x: -2990, y: 2990 }).map(tile => tile.name.texture)).toEqual(["radar00"]);
  });

  it("should have the place of the player in the middle of the map, and 180 meters to each side of it", () => {
    const [west, east] = listSprites({ x: 0, y: 250 });
    const { center, rectangle } = MAP;

    expect(west?.rectangle.right).toBeCloseTo(center.x, 6);
    expect(east?.rectangle.left).toBeCloseTo(center.x, 6);
    expect((east?.rectangle.right ?? 0) - center.x).toBeCloseTo(500 / 180 * (rectangle.right - rectangle.left) / 2, 6);
    expect(center.y - (east?.rectangle.top ?? 0)).toBeCloseTo(250 / 180 * (rectangle.bottom - rectangle.top) / 2, 6);
  });
});

describe("the edge of the map", () => {
  it("should empty every pixel whose center lies outside it, and leave the ones inside", () => {
    const [, surface] = createSurface(9, 9, 0xFFFFFFFF);

    if (surface === null) {
      throw new Error("A surface of 9 by 9 can be made");
    }

    cutToMap(surface, [{ x: 4, y: 0.5 }, { x: 7.5, y: 4 }, { x: 4, y: 7.5 }, { x: 0.5, y: 4 }]);

    const rows = Array.from({ length: 9 }, (_, y) => Array.from({ length: 9 }, (_unused, x) => (surface.pixels[(y * 9 + x) * 4 + 3] === 255 ? "#" : ".")).join(""));

    expect(rows).toEqual([
      ".........",
      "....#....",
      "...###...",
      "..#####..",
      ".#######.",
      "..#####..",
      "...###...",
      "....#....",
      ".........",
    ]);
  });
});
