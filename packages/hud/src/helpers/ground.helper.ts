import type { TCommand } from "@satd/layout";
import type { IVector2 } from "@satd/model";
import type { ISurface } from "@satd/raster";

import type { IMapLayout } from "../types/index.ts";

import { MAP_RANGE, PLAYER_PLACE, TILE_COUNT, TILE_NAME, TILE_SIZE } from "../consts/index.ts";
import { EHudPart } from "../enums/index.ts";
import { createSprite } from "./sprite.helper.ts";



/**
 * @description
 * How many bytes a pixel of a surface takes
 */
const PIXEL_BYTES = 4;

/**
 * @description
 * List the tiles the map shows around a player, each where it lies on the screen. The camera looks north, so none is turned.
 * They reach past the map, which cutToMap then cuts them to.
 * See "What the map shows" in docs/rendering/hud.md.
 *
 * @param map - Where the map is
 * @param place - Where the player is, in meters
 * @returns A sprite for each tile, row by row
 */
export function listTiles(map: IMapLayout, place: IVector2 = PLAYER_PLACE): Array<TCommand> {
  const { center, rectangle } = map;
  const scale = { x: (rectangle.right - rectangle.left) / 2 / MAP_RANGE, y: (rectangle.bottom - rectangle.top) / 2 / MAP_RANGE };
  // The tiles are counted from the upper left corner of the map, and the meters from its middle.
  const corner = { x: place.x + TILE_COUNT * TILE_SIZE / 2, y: TILE_COUNT * TILE_SIZE / 2 - place.y };
  const span = (from: number): Array<number> => Array.from({ length: TILE_COUNT }, (_, index) => index)
    .filter(index => index * TILE_SIZE < from + MAP_RANGE && (index + 1) * TILE_SIZE > from - MAP_RANGE);

  return span(corner.y).flatMap(row => span(corner.x).flatMap((column) => {
    const name = `${TILE_NAME}${String(row * TILE_COUNT + column).padStart(2, "0")}`;
    const left = center.x + (column * TILE_SIZE - corner.x) * scale.x;
    const top = center.y + (row * TILE_SIZE - corner.y) * scale.y;

    return createSprite(EHudPart.MAP, `${name}:${name}`, { left, top, right: left + TILE_SIZE * scale.x, bottom: top + TILE_SIZE * scale.y });
  }));
}

/**
 * @description
 * Cut what is painted of the ground to the edge of the map: every pixel whose center lies outside it is emptied
 *
 * @param surface - What is painted, which is written over
 * @param outline - The corners of the edge, once around. It is bent outward everywhere.
 */
export function cutToMap(surface: ISurface, outline: ReadonlyArray<IVector2>): void {
  const { width, height, pixels } = surface;

  for (let y = 0; y < height; y++) {
    // Where the edge crosses the row of pixels, whose centers are at whole numbers. An edge bent outward crosses it twice or not at all.
    const crossings = outline.flatMap((from, index) => {
      const to = outline[(index + 1) % outline.length] ?? from;

      return (from.y <= y) === (to.y <= y) ? [] : [from.x + (y - from.y) * (to.x - from.x) / (to.y - from.y)];
    });
    const start = crossings.length === 0 ? width : Math.min(Math.max(Math.ceil(Math.min(...crossings)), 0), width);
    const end = crossings.length === 0 ? width : Math.min(Math.max(Math.ceil(Math.max(...crossings)), 0), width);
    const row = y * width * PIXEL_BYTES;

    pixels.fill(0, row, row + start * PIXEL_BYTES);
    pixels.fill(0, row + end * PIXEL_BYTES, row + width * PIXEL_BYTES);
  }
}
