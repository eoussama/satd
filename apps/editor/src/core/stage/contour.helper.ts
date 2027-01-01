import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { TContourKind } from "../enums/contour-kind.enum.ts";
import type { IContourShape, TContourLine } from "../types/contour.type.ts";

import { isSpriteFont } from "@satd/model";
import { DISC_SPRITE, FLAT_SPRITE } from "@satd/piece";
import { EContourKind } from "../enums/contour-kind.enum.ts";



/*
 * The line around several plain rectangles and discs of one group.
 *
 * A round corner is a disc and two rectangles across one another, and a window is nine of them. Each drawn by itself without the game's files, as a rectangle with
 * its diagonals and its name, they are a tangle nobody recognizes. So those that have one color are drawn as what they are together: one line around all of them.
 *
 * - An edge of one is no edge where another one of its color lies beyond it, or where one of another color is drawn over it.
 * - Discs as large as each other that stand in a ring are the ring, whatever color each has: one circle.
 *
 * All of it is worked out in the pixels of the display, where the rectangles are already, so that the lines are sharp.
 */

/**
 * @description
 * How many shapes of a group are taken together at the most. Beyond that it is somebody's mosaic, and nothing would be seen of one line around it.
 */
export const CONTOUR_MOST = 100;

/**
 * @description
 * How many discs make a ring at least
 */
const RING_LEAST = 8;

/**
 * @description
 * How far from an edge it is looked for what lies there, in device pixels: beyond one of a rectangle, and within that of a disc
 */
const BEYOND = 0.5;

/**
 * @description
 * How far the arc of a disc is off its circle at most as it is looked at step by step, in device pixels
 */
const CHORD = 0.2;

/**
 * @description
 * Tell which of the two shapes a TextDraw is, if any
 *
 * @param textdraw - The TextDraw
 * @returns The shape, or null for anything else
 */
export function readShape(textdraw: Pick<ITextDraw, "font" | "text">): TNullable<TContourKind> {
  const text = isSpriteFont(textdraw.font) ? textdraw.text.toLowerCase() : "";

  return text === FLAT_SPRITE.toLowerCase() ? EContourKind.FLAT : text === DISC_SPRITE.toLowerCase() ? EContourKind.DISC : null;
}

/**
 * @description
 * Check if a point lies in a shape
 *
 * @param shape - The shape
 * @param x - Where the point is
 * @param y - Where the point is
 * @returns True if it does, its edge included, false otherwise
 */
function isIn(shape: IContourShape, x: number, y: number): boolean {
  const { height, width, x: left, y: top } = shape.rect;

  if (x < left || y < top || x > left + width || y > top + height) {
    return false;
  }

  return shape.kind === EContourKind.FLAT || ((x - left - width / 2) / (width / 2)) ** 2 + ((y - top - height / 2) / (height / 2)) ** 2 <= 1;
}

/**
 * @description
 * Tell between which places of a line that runs across or down a shape lies
 *
 * @param shape - The shape
 * @param at - Where the line is on the other axis
 * @param isAcross - Whether it runs across
 * @returns Where the shape starts and ends on it, or null where it does not lie there
 */
function toSpan(shape: IContourShape, at: number, isAcross: boolean): TNullable<readonly [start: number, end: number]> {
  const { height, width, x, y } = shape.rect;
  const [start, size, across, deep] = isAcross ? [x, width, y, height] : [y, height, x, width];

  if (at < across || at > across + deep) {
    return null;
  }

  if (shape.kind === EContourKind.FLAT) {
    return [start, start + size];
  }

  const half = Math.sqrt(Math.max(0, 1 - ((at - across - deep / 2) / (deep / 2)) ** 2)) * size / 2;

  return [start + size / 2 - half, start + size / 2 + half];
}

/**
 * @description
 * Take some stretches out of one
 *
 * @param start - Where it starts
 * @param end - Where it ends
 * @param taken - The stretches
 * @returns What is left of it, from the start on
 */
function withoutSpans(start: number, end: number, taken: ReadonlyArray<readonly [start: number, end: number]>): Array<readonly [start: number, end: number]> {
  const left: Array<readonly [number, number]> = [];
  let from = start;

  for (const [first, last] of taken.toSorted(([one], [other]) => one - other)) {
    if (first > from) {
      left.push([from, Math.min(first, end)]);
    }

    from = Math.max(from, last);
  }

  if (from < end) {
    left.push([from, end]);
  }

  // What is less than a pixel is what a corner leaves that meets its edge a hair off.
  return left.filter(([first, last]) => first < end && last - first > 1);
}

/**
 * @description
 * Find what is seen of the edges of a shape among others
 *
 * @param shape - The shape
 * @param others - What it is one with, and what is drawn over it
 * @returns The lines
 */
function traceShape(shape: IContourShape, others: ReadonlyArray<IContourShape>): Array<TContourLine> {
  const { rect } = shape;
  const { height, width, x, y } = rect;

  if (shape.kind === EContourKind.FLAT) {
    const sides = [[y, -1, true], [y + height, 1, true], [x, -1, false], [x + width, 1, false]] as const;

    return sides.flatMap(([at, way, isAcross]) => {
      const taken = others.flatMap((other) => {
        const span = toSpan(other, at + way * BEYOND, isAcross);

        return span === null ? [] : [span];
      });
      const [start, end] = isAcross ? [x, x + width] : [y, y + height];

      return withoutSpans(start, end, taken).map(([from, to]): TContourLine => ({ kind: EContourKind.FLAT, isAcross, at, inward: way === 1 ? -1 : 1, from, to }));
    });
  }

  const radius = Math.max(width, height) / 2;
  const count = Math.min(256, Math.max(16, Math.ceil(Math.PI * Math.sqrt(radius / (2 * CHORD)))));
  const isSeen = Array.from({ length: count }, (_, step) => {
    const angle = (step + 0.5) / count * 2 * Math.PI;
    // It is looked at from within: where the disc touches the edge of a rectangle the line of that goes on in its place.
    const [left, top] = [x + width / 2 + Math.cos(angle) * (width / 2 - BEYOND), y + height / 2 + Math.sin(angle) * (height / 2 - BEYOND)];

    return !others.some(other => isIn(other, left, top));
  });
  const toAngle = (step: number): number => step / count * 2 * Math.PI;

  if (!isSeen.includes(false)) {
    return [{ kind: EContourKind.DISC, rect, from: 0, to: 2 * Math.PI }];
  }

  const arcs: Array<TContourLine> = [];
  const begin = isSeen.indexOf(false);

  for (let step = begin; step < begin + count; step++) {
    if (isSeen[step % count] === true && isSeen[(step - 1 + count) % count] === false) {
      let last = step;

      while (isSeen[last % count] === true) {
        last++;
      }

      // It is hidden from somewhere in the step before, and to somewhere in the one after.
      arcs.push({ kind: EContourKind.DISC, rect, from: toAngle(step - 0.5), to: toAngle(last + 0.5) });
    }
  }

  return arcs;
}

/**
 * @description
 * Bring a disc to the edges of the rectangles it goes with, where it is off them by no more than a pixel or what rounding a corner takes
 *
 * @param disc - The disc
 * @param flats - The rectangles of its color
 * @param reach - How far off it can be on each axis, in device pixels
 * @returns The disc
 */
function holdDisc(disc: IContourShape, flats: ReadonlyArray<IContourShape>, reach: Readonly<Record<"x" | "y", number>>): IContourShape {
  const { rect } = disc;
  const near = (own: number, edges: ReadonlyArray<number>, most: number): number => edges.find(edge => Math.abs(edge - own) <= most) ?? own;
  const [x, y] = [near(rect.x, flats.map(flat => flat.rect.x), reach.x), near(rect.y, flats.map(flat => flat.rect.y), reach.y)];
  const right = near(rect.x + rect.width, flats.map(flat => flat.rect.x + flat.rect.width), reach.x);
  const bottom = near(rect.y + rect.height, flats.map(flat => flat.rect.y + flat.rect.height), reach.y);

  return { ...disc, rect: { x, y, width: Math.max(1, right - x), height: Math.max(1, bottom - y) } };
}

/**
 * @description
 * Find the ring that discs stand in
 *
 * @param discs - Discs that are as large as each other
 * @param pixel - How large the pixels are that their edges are at, in device pixels
 * @returns The rectangle around all of them where they stand in a ring, or null where they do not
 */
function findRing(discs: ReadonlyArray<IContourShape>, pixel: number): TNullable<IRect> {
  if (discs.length < RING_LEAST) {
    return null;
  }

  const middles = discs.map(({ rect }) => [rect.x + rect.width / 2, rect.y + rect.height / 2] as const);
  const [left, right] = [Math.min(...middles.map(([x]) => x)), Math.max(...middles.map(([x]) => x))];
  const [top, bottom] = [Math.min(...middles.map(([, y]) => y)), Math.max(...middles.map(([, y]) => y))];
  const [across, down] = [(right - left) / 2, (bottom - top) / 2];
  const { height = 0, width = 0 } = discs[0]?.rect ?? {};

  // Each stands as far from the middle as the others, give or take the pixel each edge is rounded to.
  const isRing = across > 0 && down > 0 && middles.every(([x, y]) => Math.abs(Math.hypot((x - left - across) / across, (y - top - down) / down) - 1) * Math.min(across, down) < 2 * pixel);

  return isRing ? { x: left - width / 2, y: top - height / 2, width: right - left + width, height: bottom - top + height } : null;
}

/**
 * @description
 * Find the lines around the plain rectangles and the discs of a group
 *
 * @param shapes - The shapes, in the order they are drawn
 * @param reach - How far off the edge of a rectangle a disc can be that goes with it, on each axis, in device pixels
 * @param pixel - How large the pixels are that the edges of the shapes are at, in device pixels: one of the display unless given, and one of the game's screen over what the game view painted
 * @returns The lines, which lie inside of what they are the edge of
 */
export function traceContours(shapes: ReadonlyArray<IContourShape>, reach: Readonly<Record<"x" | "y", number>>, pixel: number = 1): ReadonlyArray<TContourLine> {
  const sizes = new Map<string, Array<IContourShape>>();

  for (const shape of shapes.length < RING_LEAST ? [] : shapes) {
    if (shape.kind === EContourKind.DISC) {
      sizes.set(shape.size, [...sizes.get(shape.size) ?? [], shape]);
    }
  }

  const rings = [...sizes.values()].flatMap((discs) => {
    const rect = findRing(discs, pixel);

    return rect === null ? [] : [{ discs, rect }];
  });
  const ringed = new Set(rings.flatMap(({ discs }) => discs));
  const rest = shapes.filter(shape => !ringed.has(shape));
  const flats = rest.filter(({ kind }) => kind === EContourKind.FLAT);
  const held = rest.map(shape => shape.kind === EContourKind.FLAT ? shape : holdDisc(shape, flats.filter(({ color }) => color === shape.color), reach));
  const lines = held.flatMap((shape, index) => traceShape(shape, held.filter((other, place) => other !== shape && (other.color === shape.color || (place > index && (other.color & 0xFF) === 0xFF)))));

  return [...lines, ...rings.map(({ rect }): TContourLine => ({ kind: EContourKind.DISC, rect, from: 0, to: 2 * Math.PI }))];
}

/**
 * @description
 * Add lines of a contour to the path of a context, each as wide as it is within what it is the edge of
 *
 * @param context - The context
 * @param lines - The lines
 * @param thick - How thick they are drawn, in device pixels
 */
export function traceLines(context: CanvasRenderingContext2D, lines: ReadonlyArray<TContourLine>, thick: number): void {
  for (const line of lines) {
    if (line.kind === EContourKind.FLAT) {
      const at = line.at + line.inward * thick / 2;

      context.moveTo(...line.isAcross ? [line.from, at] as const : [at, line.from] as const);
      context.lineTo(...line.isAcross ? [line.to, at] as const : [at, line.to] as const);

      continue;
    }

    const { from, rect: { height, width, x, y }, to } = line;
    const [across, down] = [Math.max(0, width / 2 - thick / 2), Math.max(0, height / 2 - thick / 2)];

    context.moveTo(x + width / 2 + Math.cos(from) * across, y + height / 2 + Math.sin(from) * down);
    context.ellipse(x + width / 2, y + height / 2, across, down, 0, from, to);
  }
}
