import type { IGrid, IRepeated } from "../types/repeat.type.ts";

import { createTextDraw, EScope, validateDocument } from "@satd/model";
import { getBounds, tidy } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { NO_GRID } from "../consts/repeat.const.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { countCells, countGridTextDraws, describeGrid, describeKept, findExcess, getGapLimits, holdGrid, readRepeated, repeatInGrid, toGridOffsets, toStartGrid } from "./grid.helper.ts";



/**
 * @description
 * Make what is repeated: one global TextDraw of 50 by 40 units at the corner of the canvas, on a screen where a unit is a pixel
 *
 * @param change - What differs from that
 * @returns What is repeated
 */
function repeated(change: Partial<IRepeated> = {}): IRepeated {
  return {
    ids: ["slot"],
    selection: ["slot"],
    groups: [],
    position: { x: 0, y: 0 },
    start: { x: 0, y: 0 },
    size: { x: 50, y: 40 },
    unit: { x: 1, y: 1 },
    own: { [EScope.GLOBAL]: 1, [EScope.PLAYER]: 0 },
    total: { [EScope.GLOBAL]: 1, [EScope.PLAYER]: 0 },
    ...change,
  };
}

/**
 * @description
 * Make a grid with gaps of 10
 *
 * @param columns - How many columns it has
 * @param rows - How many rows it has
 * @returns The grid
 */
function grid(columns: number, rows: number): IGrid {
  return { columns, rows, gap: { x: 10, y: 10 } };
}

describe("what a grid is made of", () => {
  it("should be what is selected and shows, with the room the game draws it in", () => {
    editNest("a", { slot: ["b", "c", "p"] });
    selectUnits([toGroupUnit("slot")]);
    useDocumentStore.getState().setHidden(["c"], true);

    expect(readRepeated()).toMatchObject({
      ids: ["b", "p"],
      selection: ["b", "c", "p"],
      groups: ["slot"],
      position: { x: 100, y: 100 },
      own: { [EScope.GLOBAL]: 1, [EScope.PLAYER]: 1 },
      total: { [EScope.GLOBAL]: 3, [EScope.PLAYER]: 1 },
    });

    const { size, start, unit } = readRepeated()!;
    const bounds = getBounds(useDocumentStore.getState().history.present.state.textdraws.filter(({ id }) => id === "b" || id === "p").map(textdraw => getTextDrawBounds(textdraw, readScreenLayout())))!;

    expect([start.x * unit.x, start.y * unit.y, size.x * unit.x, size.y * unit.y].map(value => tidy(value))).toEqual([bounds.x, bounds.y, bounds.width, bounds.height].map(value => tidy(value)));
  });

  it("should be nothing while nothing that shows is selected", () => {
    editNest("a");
    expect(readRepeated()).toBeNull();

    useDocumentStore.getState().select(["a"]);
    useDocumentStore.getState().setHidden(["a"], true);
    expect(readRepeated()).toBeNull();
  });
});

describe("the numbers a grid starts with", () => {
  it("should be four columns and three rows with gaps of 8, or as many as the canvas has room for from where it stands", () => {
    expect(toStartGrid(repeated(), null)).toEqual({ columns: 4, rows: 3, gap: { x: 8, y: 8 } });
    expect(toStartGrid(repeated({ size: { x: 204, y: 14 }, start: { x: 230, y: 164 } }), null)).toMatchObject({ columns: 1, rows: 3 });
    expect(toStartGrid(repeated({ start: { x: 640 - 50 * 3 - 8 * 2, y: 448 - 40 * 2 - 8 } }), null)).toMatchObject({ columns: 3, rows: 2 });
    expect(toStartGrid(repeated({ start: { x: 700, y: -500 } }), null)).toMatchObject({ columns: 1, rows: 3 });
    expect(toStartGrid(repeated({ size: { x: 0, y: 0 } }), null)).toMatchObject({ columns: 4, rows: 3 });
  });

  it("should be no more than a server holds", () => {
    expect(toStartGrid(repeated({ total: { [EScope.GLOBAL]: 2040, [EScope.PLAYER]: 0 } }), null)).toMatchObject({ columns: 4, rows: 2 });
    expect(toStartGrid(repeated({ total: { [EScope.GLOBAL]: 2046, [EScope.PLAYER]: 0 } }), null)).toMatchObject({ columns: 3, rows: 1 });
    expect(toStartGrid(repeated({ total: { [EScope.GLOBAL]: 2304, [EScope.PLAYER]: 0 } }), null)).toMatchObject({ columns: 1, rows: 1 });
  });

  it("should be those that were used last, with gaps that leave something of each to be seen", () => {
    expect(toStartGrid(repeated({ start: { x: 600, y: 400 } }), { columns: 7, rows: 9, gap: { x: -45, y: -45 } })).toEqual({ columns: 7, rows: 9, gap: { x: -45, y: -39 } });
  });
});

describe("what the numbers of a grid are kept within", () => {
  it("should be a step of one unit at least, and a gap as wide as the canvas at most", () => {
    expect(getGapLimits(repeated({ size: { x: 46.666, y: 0.4 } }), "x")).toEqual({ min: -45.66, max: 640 });
    expect(getGapLimits(repeated({ size: { x: 46.666, y: 0.4 } }), "y")).toEqual({ min: 0.6, max: 448 });
    expect(getGapLimits(repeated({ size: { x: 1, y: 1 } }), "x")).toEqual({ min: 0, max: 640 });
  });

  it("should be whole columns and rows, one of each at least, and gaps with two decimals", () => {
    expect(holdGrid({ columns: 3.6, rows: -2, gap: { x: 1.23456, y: -4000 } }, repeated())).toEqual({ columns: 4, rows: 1, gap: { x: 1.23, y: -39 } });
    expect(holdGrid({ columns: 1e9, rows: 5, gap: { x: 1e9, y: 0.1 + 0.2 } }, repeated())).toEqual({ columns: 2048, rows: 5, gap: { x: 640, y: 0.3 } });
  });
});

describe("how much is in a grid", () => {
  it("should be told as how many there are, and of how many TextDraws", () => {
    const slot = repeated({ ids: ["a", "b", "c", "d"] });

    expect([countCells(grid(4, 3)), countGridTextDraws(grid(4, 3), slot)]).toEqual([12, 48]);
    expect(describeGrid(grid(4, 3), slot)).toBe("12 in all, 48 TextDraws");
    expect(describeGrid(NO_GRID, repeated())).toBe("1 in all, 1 TextDraw");
  });

  it("should be told as too much where a server does not hold it with what else there is, by the scope there would be too many of", () => {
    const slot = repeated({ own: { [EScope.GLOBAL]: 4, [EScope.PLAYER]: 0 }, total: { [EScope.GLOBAL]: 4, [EScope.PLAYER]: 300 } });

    expect(findExcess(grid(32, 16), slot)).toBeNull();
    expect(findExcess(grid(32, 17), slot)).toEqual({ scope: EScope.GLOBAL, count: 2176 });
    expect(describeGrid(grid(32, 17), slot)).toBe("That makes 2176 global TextDraws. A server holds 2048.");
    expect(describeGrid(grid(30, 10), repeated({ own: { [EScope.GLOBAL]: 0, [EScope.PLAYER]: 1 }, total: { [EScope.GLOBAL]: 9, [EScope.PLAYER]: 1 } }))).toBe("That makes 300 per-player TextDraws. A player has room for 256.");
  });

  it("should be no more than there is for a grid of one, however much that is", () => {
    expect(findExcess(NO_GRID, repeated({ total: { [EScope.GLOBAL]: 2304, [EScope.PLAYER]: 0 } }))).toBeNull();
  });
});

describe("where the copies of a grid go", () => {
  it("should be row after row from the left, each as far on as what is repeated is large, with the gap", () => {
    expect(toGridOffsets(grid(3, 2), repeated())).toEqual([{ x: 60, y: 0 }, { x: 120, y: 0 }, { x: 0, y: 50 }, { x: 60, y: 50 }, { x: 120, y: 50 }]);
    expect(toGridOffsets(NO_GRID, repeated())).toEqual([]);
  });

  it("should be over one another in part where the gap is below zero", () => {
    expect(toGridOffsets({ columns: 3, rows: 1, gap: { x: -45, y: 0 } }, repeated())).toEqual([{ x: 5, y: 0 }, { x: 10, y: 0 }]);
  });

  it("should be worked out from the first one each, for nothing to add up over a long row, with places that read well", () => {
    const { size, unit } = { size: { x: 140 / 3, y: 40 }, unit: { x: 3, y: 1080 / 448 } };
    const offsets = toGridOffsets({ columns: 200, rows: 1, gap: { x: 10, y: 0 } }, repeated({ position: { x: 200, y: 140 }, size, unit }));
    const places = offsets.map(({ x }) => 200 + x);

    expect(places.slice(0, 3).map(place => tidy(place))).toEqual([256.67, 313.33, 370]);
    places.forEach((place, index) => {
      expect(Math.abs(place - (200 + (index + 1) * (140 / 3 + 10)))).toBeLessThan(0.01);
      expect(Number(place.toFixed(2))).toBeCloseTo(place, 9);
    });
  });
});

describe("something that is repeated in a grid", () => {
  beforeEach(() => {
    useViewStore.getState().setScreen({ width: 1920, height: 1080 });
  });

  it("should be there with its copies after it, the first row from the left first, all of them as far apart as was asked for", () => {
    const before = editNest("under", { slot: ["back", "icon"] }, "over");

    selectUnits([toGroupUnit("slot")]);

    const slot = readRepeated()!;
    const { copies, document, groups } = repeatInGrid(before, { columns: 2, rows: 2, gap: { x: 10, y: 5 } }, slot);

    expect(toNest(document)).toEqual(["under", { slot: ["back", "icon"] }, { "slot 2": ["back2", "icon2"] }, { "slot 3": ["back3", "icon3"] }, { "slot 4": ["back4", "icon4"] }, "over"]);
    expect(copies).toHaveLength(6);
    expect(groups).toEqual(["slot 2", "slot 3", "slot 4"]);
    expect(validateDocument(document)).toEqual([]);

    const at = (name: string): { x: number; y: number } => document.textdraws.find(textdraw => textdraw.name === name)!.position;

    // The two are 100 units apart and 50 wide, so they take 150.
    expect(at("back2").x - at("back").x).toBeCloseTo(slot.size.x + 10, 1);
    expect(at("back3").y - at("back").y).toBeCloseTo(slot.size.y + 5, 1);
    expect(at("icon4").x - at("back4").x).toBeCloseTo(100, 3);
  });

  it("should take the right edge of a box along", () => {
    const box = createTextDraw({ id: "box", name: "box", text: "_", useBox: true, position: { x: 20, y: 20 }, textSize: { x: 120, y: 0 } });

    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [box] }), null, ["box"]);

    const { document } = repeatInGrid(useDocumentStore.getState().history.present.state, { columns: 3, rows: 1, gap: { x: 0, y: 0 } }, readRepeated()!);

    expect(document.textdraws.map(({ position, textSize }) => tidy(Math.round((textSize.x - position.x) * 100) / 100))).toEqual([100, 100, 100]);
  });

  it("should be told as what it was repeated in, one column as one", () => {
    expect(describeKept(grid(4, 3))).toBe("Repeated in 4 columns and 3 rows, 12 in all");
    expect(describeKept(grid(1, 2))).toBe("Repeated in 1 column and 2 rows, 2 in all");
    expect(describeKept(grid(2, 1))).toBe("Repeated in 2 columns and 1 row, 2 in all");
  });
});
