import { describe, expect, it } from "vitest";

import { SLOT_COUNT } from "../../src/consts/font-data.const.ts";
import {
  CELL_HEIGHT,
  CELL_INSET_BOTTOM,
  CELL_INSET_RIGHT,
  CELL_INSET_TOP,
  CELL_WIDTH,
  FIRST_SHORT_SLOT,
  SHEET_COLUMNS,
  SHEET_ROWS,
  SHEET_SIZE,
  SHORT_CELL_HEIGHT,
  SHORT_CELL_INSET_BOTTOM_LEFT,
  SHORT_CELL_INSET_BOTTOM_RIGHT,
} from "../../src/consts/sheet.const.ts";



describe("the sheet", () => {
  it("should be 16 columns of 32 texels wide", () => {
    expect(SHEET_COLUMNS).toBe(16);
    expect(CELL_WIDTH).toBe(32);
    expect(SHEET_COLUMNS * CELL_WIDTH).toBe(SHEET_SIZE);
  });

  it("should be twelve rows of 40 texels and a last row of 32 high", () => {
    expect(CELL_HEIGHT).toBe(40);
    expect(SHORT_CELL_HEIGHT).toBe(32);
    expect(12 * CELL_HEIGHT + SHORT_CELL_HEIGHT).toBe(SHEET_SIZE);
  });

  it("should hold 12.8 rows, as the game counts them", () => {
    expect(SHEET_ROWS).toBe(12.8);
    expect(SHEET_ROWS).toBe(SHEET_SIZE / CELL_HEIGHT);
  });

  it("should start its short row at slot 192 and end it at the last slot", () => {
    expect(FIRST_SHORT_SLOT).toBe(12 * SHEET_COLUMNS);
    expect(FIRST_SHORT_SLOT + SHEET_COLUMNS).toBe(SLOT_COUNT);
  });

  it("should leave out of a cell what the game leaves out", () => {
    expect(CELL_INSET_RIGHT).toBe(0.001);
    expect(CELL_INSET_TOP).toBe(0.0021);
    expect(CELL_INSET_BOTTOM).toBe(0.0021);
    expect(SHORT_CELL_INSET_BOTTOM_LEFT).toBe(0.016);
    expect(SHORT_CELL_INSET_BOTTOM_RIGHT).toBe(0.015);
  });
});
