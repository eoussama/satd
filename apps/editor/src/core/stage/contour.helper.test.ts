import type { TPieceKind, TPieceValues } from "@satd/model";

import type { IContourShape, TContourLine } from "../types/contour.type.ts";

import { createDocument, createTextDraw, EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { putPiece } from "../../test/pieces.ts";
import { EContourKind } from "../enums/contour-kind.enum.ts";
import { getLayoutBounds } from "../textdraw/bounds.helper.ts";
import { readShape, traceContours, traceLines } from "./contour.helper.ts";



const REACH = { x: 2, y: 2 };

/**
 * @description
 * Make a plain rectangle
 *
 * @param x - Where it starts
 * @param y - Where it starts
 * @param width - How wide it is
 * @param height - How high it is
 * @param color - Its color, one for all unless given
 * @returns The shape
 */
function flat(x: number, y: number, width: number, height: number, color: number = 0x112233FF): IContourShape {
  return { kind: EContourKind.FLAT, rect: { x, y, width, height }, color, size: `${width} ${height}` };
}

/**
 * @description
 * Make a disc
 *
 * @param x - Where it starts
 * @param y - Where it starts
 * @param size - How large it is
 * @param color - Its color, one for all unless given
 * @returns The shape
 */
function disc(x: number, y: number, size: number, color: number = 0x112233FF): IContourShape {
  return { ...flat(x, y, size, size, color), kind: EContourKind.DISC };
}

/**
 * @description
 * Say the straight lines among some in short
 *
 * @param lines - The lines
 * @returns Each as the way it runs, where it is and between which places, in the order of those
 */
function sayEdges(lines: ReadonlyArray<TContourLine>): ReadonlyArray<string> {
  return lines.flatMap(line => line.kind === EContourKind.FLAT ? [`${line.isAcross ? "across" : "down"} ${line.at} ${line.from}-${line.to}`] : []).toSorted();
}

/**
 * @description
 * List the arcs among some lines
 *
 * @param lines - The lines
 * @returns How far each goes around, in quarters of a circle
 */
function sayArcs(lines: ReadonlyArray<TContourLine>): ReadonlyArray<number> {
  return lines.flatMap(line => line.kind === EContourKind.DISC ? [(line.to - line.from) / (Math.PI / 2)] : []);
}

/**
 * @description
 * Take the shapes of something ready-made as the outline view has them at a zoom of 1
 *
 * @param kind - What it is
 * @param values - What of its settings is not as it starts
 * @returns The shapes
 */
function toShapes(kind: TPieceKind, values: TPieceValues = {}): ReadonlyArray<IContourShape> {
  const screen = { width: 1920, height: 1080 };

  useViewStore.setState({ screen });

  return putPiece(nest(), kind, values).textdraws.flatMap((textdraw) => {
    const shape = readShape(textdraw);
    const { height, width, x, y } = getLayoutBounds(textdraw, null, screen);
    const [left, top] = [Math.round(x), Math.round(y)];

    return shape === null ? [] : [{ kind: shape, rect: { x: left, y: top, width: Math.round(x + width) - left, height: Math.round(y + height) - top }, color: textdraw.color, size: `${textdraw.textSize.x} ${textdraw.textSize.y}` }];
  });
}

describe("the lines around what is made of plain rectangles and discs", () => {
  it("should be the four edges of one rectangle, and the circle of one disc", () => {
    expect(sayEdges(traceContours([flat(10, 20, 30, 40)], REACH))).toEqual(["across 20 10-40", "across 60 10-40", "down 10 20-60", "down 40 20-60"]);
    expect(sayArcs(traceContours([disc(10, 20, 30)], REACH))).toEqual([4]);
    expect(traceContours([], REACH)).toEqual([]);
  });

  it("should have none between two of one color that lie over one another or meet", () => {
    expect(sayEdges(traceContours([flat(0, 0, 10, 10), flat(10, 0, 10, 10)], REACH))).toEqual(["across 0 0-10", "across 0 10-20", "across 10 0-10", "across 10 10-20", "down 0 0-10", "down 20 0-10"]);
    expect(sayEdges(traceContours([flat(0, 0, 40, 40), flat(10, 10, 20, 20)], REACH))).toHaveLength(4);
  });

  it("should have one between two colors, and none that is drawn over", () => {
    const [red, blue] = [0xFF0000FF, 0x0000FFFF];

    expect(sayEdges(traceContours([flat(0, 0, 40, 10, red), flat(0, 10, 40, 30, blue)], REACH))).toEqual(["across 0 0-40", "across 10 0-40", "across 40 0-40", "down 0 0-10", "down 0 10-40", "down 40 0-10", "down 40 10-40"]);
    expect(sayEdges(traceContours([flat(0, 0, 40, 10, red), flat(20, 0, 40, 10, blue)], REACH))).not.toContain("down 40 0-10");
    // What is under something see-through is seen.
    expect(sayEdges(traceContours([flat(0, 0, 40, 10, red), flat(20, 0, 40, 10, 0x0000FF80)], REACH))).toContain("down 40 0-10");
  });

  it("should be one line with a quarter of a circle in each corner around what is rounded", () => {
    // A window has a line under its bar besides, and sides in two parts, one for each color.
    for (const [kind, places] of [[EPieceKind.PANEL, 4], [EPieceKind.BUTTON, 4], [EPieceKind.WINDOW, 5]] as const) {
      const lines = traceContours(toShapes(kind), REACH);

      expect(sayArcs(lines).map(Math.round)).toEqual([1, 1, 1, 1]);
      expect(new Set(sayEdges(lines).map(edge => edge.replace(/ [\d-]+$/, ""))).size).toBe(places);
    }
  });

  it("should be the edges outside and inside of a frame", () => {
    const edges = sayEdges(traceContours(toShapes(EPieceKind.FRAME), REACH));

    expect(edges.filter(edge => edge.startsWith("across"))).toHaveLength(4);
    expect(edges.every(edge => !/ (\d+)-\1$/.test(edge))).toBe(true);
  });

  it("should be one circle for the steps of a ring, lit or not, and one for its middle", () => {
    for (const dots of [8, 24, 40, "smooth"]) {
      expect(sayArcs(traceContours(toShapes(EPieceKind.RADIAL, { dots }), REACH))).toEqual([4, 4]);
      expect(sayArcs(traceContours(toShapes(EPieceKind.RADIAL, { dots, middle: 0 }), REACH))).toEqual([4]);
    }

    const row = Array.from({ length: 9 }, (_, index) => disc(index * 30, 0, 10));

    expect(sayArcs(traceContours(row, REACH))).toHaveLength(9);
  });

  it("should be drawn within what they are the edge of", () => {
    const calls: Array<string> = [];
    const context = { moveTo: (...at: ReadonlyArray<number>) => calls.push(`move ${at.join()}`), lineTo: (...at: ReadonlyArray<number>) => calls.push(`line ${at.join()}`), ellipse: (...at: ReadonlyArray<number>) => calls.push(`ellipse ${at.slice(0, 4).join()}`) } as unknown as CanvasRenderingContext2D;

    traceLines(context, traceContours([flat(10, 20, 30, 40)], REACH), 2);
    traceLines(context, traceContours([disc(0, 0, 10)], REACH), 2);

    expect(calls).toEqual(["move 10,21", "line 40,21", "move 10,59", "line 40,59", "move 11,20", "line 11,60", "move 39,20", "line 39,60", "move 9,5", "ellipse 5,5,4,4"]);
  });
});

describe("what goes together in one line", () => {
  it("should be told by the names of the two sprites, however they are written", () => {
    const sprite = (text: string): ReturnType<typeof readShape> => readShape(createTextDraw({ id: "a", name: "a", font: 4, text }));

    expect(["LD_SPAC:white", "ld_spac:WHITE", "LD_BEAT:chit", "ld_beat:up", "hud:radardisc"].map(sprite)).toEqual(["flat", "flat", "disc", null, null]);
    expect(readShape(createTextDraw({ id: "a", name: "a", text: "LD_SPAC:white" }))).toBeNull();
    expect(createDocument({ name: "" }).groups).toEqual([]);
  });
});
