import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";
import type { IPoint, ISize } from "@satd/viewport";

import type { IClickArea } from "../types/play.type.ts";

import { isNil } from "@eoussama/core";



/*
 * Where the keyboard points. A player has a mouse alone, so the keyboard stands in for one: it puts the cursor on a pixel at which
 * a click names what has the focus. What lies under other TextDraws is not hit in its middle then, and something no pixel is left of
 * can be clicked by nobody.
 *
 * The edges of the rectangles cut the screen into cells, and all of a cell is hit by the same ones. The rectangles are laid on the cells
 * from the one with the highest id down, each on those that are still free, so that every cell ends up with the one that wins the click there.
 * A cell is taken once and stepped over from then on, which keeps this quick for a screen full of them.
 */

/**
 * @description
 * Cut a rectangle at the edges of the game's screen, beyond which there is no cursor
 *
 * @param rectangle - The rectangle, in pixels of the screen
 * @param screen - The size of the screen
 * @returns What of it is on the screen, which has no size or is turned around when nothing is
 */
export function cutToScreen(rectangle: IRectangle, screen: ISize): IRectangle {
  const { left, top, right, bottom } = rectangle;

  return { left: Math.max(left, 0), top: Math.max(top, 0), right: Math.min(right, screen.width), bottom: Math.min(bottom, screen.height) };
}

/**
 * @description
 * Check if a rectangle can hold the cursor: it has a width and a height, and is not turned around
 *
 * @param rectangle - The rectangle
 * @returns True if it holds a pixel, false otherwise
 */
export function hasRoom(rectangle: IRectangle): boolean {
  return rectangle.left < rectangle.right && rectangle.top < rectangle.bottom;
}

/**
 * @description
 * Tell the lines the edges of some rectangles draw along one axis
 *
 * @param edges - Where the edges are
 * @returns Each place once, in order, and which of them each is
 */
function toLines(edges: ReadonlyArray<number>): readonly [lines: ReadonlyArray<number>, places: ReadonlyMap<number, number>] {
  const lines = [...new Set(edges)].sort((first, second) => first - second);

  return [lines, new Map(lines.map((line, index) => [line, index]))];
}

/**
 * @description
 * Find the pixel in the middle between two lines
 *
 * @param from - The one line
 * @param to - The other, at least a pixel further
 * @returns The pixel
 */
function toMiddle(from: number, to: number): number {
  return Math.floor((from + to) / 2);
}

/**
 * @description
 * Find for each TextDraw a player can select a pixel at which a click names it: the middle of its rectangle where it wins the click there,
 * and otherwise the middle of the first cell of it that no other takes
 *
 * @param areas - Where the cursor is tested, in the order of the ids
 * @param screen - The size of the game's screen, in pixels
 * @returns The pixels, by the id of the TextDraw. One that wins no click anywhere on the screen has none.
 */
export function findPlaces(areas: ReadonlyArray<IClickArea>, screen: ISize): Map<string, IPoint> {
  const shown = areas.map(({ id, rectangle }) => ({ id, ...cutToScreen(rectangle, screen) })).filter(hasRoom);
  const [xs, columnOf] = toLines(shown.flatMap(({ left, right }) => [left, right]));
  const [ys, rowOf] = toLines(shown.flatMap(({ top, bottom }) => [top, bottom]));
  const width = xs.length;

  // Who has each cell, and the next free one from each on along its row. There is one more than there are cells in a row, to stop at.
  const owners = new Int32Array(width * ys.length).fill(-1);
  const free = Int32Array.from(owners, (_, index) => index);

  /**
   * @description
   * Find the first free cell from one on, and shorten the way there for the next who asks
   *
   * @param cell - The cell
   * @returns The first free one in its row, or the end of the row
   */
  const findFree = (cell: number): number => {
    let found = cell;

    while (free[found] !== undefined && free[found] !== found) {
      found = free[found] ?? found;
    }

    for (let next = cell; next !== found;) {
      const after = free[next] ?? found;

      free[next] = found;
      next = after;
    }

    return found;
  };

  const firsts = shown.map((): TNullable<number> => null);

  for (const [index, { left, top, right, bottom }] of [...shown.entries()].reverse()) {
    const [from = 0, to = 0] = [columnOf.get(left), columnOf.get(right)];

    for (let row = rowOf.get(top) ?? 0; row < (rowOf.get(bottom) ?? 0); row++) {
      const end = row * width + to;

      for (let cell = findFree(row * width + from); cell < end; cell = findFree(cell)) {
        owners[cell] = index;
        free[cell] = cell + 1;
        firsts[index] ??= cell;
      }
    }
  }

  const places = shown.flatMap(({ id, left, top, right, bottom }, index): Array<readonly [string, IPoint]> => {
    const first = firsts[index];

    if (isNil(first)) {
      return [];
    }

    const middle = { x: toMiddle(left, right), y: toMiddle(top, bottom) };
    const column = xs.findLastIndex(x => x <= middle.x);
    const row = ys.findLastIndex(y => y <= middle.y);

    if (owners[row * width + column] === index) {
      return [[id, middle]];
    }

    const [x, y] = [first % width, Math.floor(first / width)];

    return [[id, { x: toMiddle(xs[x] ?? left, xs[x + 1] ?? right), y: toMiddle(ys[y] ?? top, ys[y + 1] ?? bottom) }]];
  });

  return new Map(places);
}

/**
 * @description
 * Tell where the middle of a rectangle is, down the screen
 *
 * @param rectangle - The rectangle
 * @returns The place, in pixels from the top
 */
function toCenter(rectangle: IRectangle): number {
  return (rectangle.top + rectangle.bottom) / 2;
}

/**
 * @description
 * Check if two rectangles stand beside one another in a row: the middle of each is level with some of the other.
 * A button and the tall panel it lies on are not in one.
 *
 * @param first - A rectangle
 * @param second - Another
 * @returns True if they do, false otherwise
 */
function isLevel(first: IRectangle, second: IRectangle): boolean {
  return [[first, second] as const, [second, first] as const].every(([one, other]) => one.top <= toCenter(other) && toCenter(other) <= one.bottom);
}

/**
 * @description
 * Put what is on the screen in the order it is read in: row by row from the top, and each row from the left.
 * What is level with the first of a row is in that row, so that buttons beside one another stay together when one stands a little higher.
 *
 * @param items - What is on the screen
 * @param toRectangle - Tells the rectangle of each, the right way around
 * @returns The same items, in that order
 */
export function toReadingOrder<T>(items: ReadonlyArray<T>, toRectangle: (item: T) => IRectangle): Array<T> {
  const waiting = items.map(item => ({ item, rectangle: toRectangle(item) })).sort((first, second) => first.rectangle.top - second.rectangle.top);
  const rows: Array<typeof waiting> = [];

  for (const entry of waiting) {
    const row = rows.at(-1);
    const first = row?.[0];

    if (row !== undefined && first !== undefined && isLevel(first.rectangle, entry.rectangle)) {
      row.push(entry);
    }
    else {
      rows.push([entry]);
    }
  }

  return rows.flatMap(row => row.toSorted((first, second) => first.rectangle.left - second.rectangle.left)).map(({ item }) => item);
}
