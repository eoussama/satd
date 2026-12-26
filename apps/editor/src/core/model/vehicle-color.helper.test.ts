import { describe, expect, it } from "vitest";

import { formatVehicleColor, getPaletteOffset, getVehicleColor, isLightColor, movePaletteColor } from "./vehicle-color.helper.ts";



describe("the colors of a vehicle", () => {
  it("should be found by their numbers, and be none for -1 alone", () => {
    expect([0, 1, 3, 255].map(getVehicleColor)).toEqual([0x000000FF, 0xF5F5F5FF, 0x840410FF, expect.any(Number)]);
    expect(getVehicleColor(-1)).toBeNull();
  });

  it("should be the ones the client paints with for a number past the table, of which it takes one byte", () => {
    expect([256, 259, -253].map(getVehicleColor)).toEqual([0x000000FF, 0x840410FF, 0x840410FF]);
  });

  it("should tell which ones dark letters are read on", () => {
    expect([0xF5F5F5FF, 0xFFFF00FF, 0x000000FF, 0x840410FF, 0x0000FFFF].map(isLightColor)).toEqual([true, true, false, false, false]);

    // On the red of a warning light and on a middle gray black stands out more, by however little.
    expect([0xFF0000FF, 0x777777FF, 0x707070FF].map(isLightColor)).toEqual([true, true, false]);
  });

  it("should be told of by their red, green and blue", () => {
    expect([0x840410FF, 0x000000FF].map(formatVehicleColor)).toEqual(["#840410", "#000000"]);
  });

  it("should be gone through with the arrow keys, sixteen to a row, and no further than the ends", () => {
    expect(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].map(key => movePaletteColor(20, key))).toEqual([19, 21, 4, 36, 0, 255]);
    expect(["ArrowLeft", "ArrowUp"].map(key => movePaletteColor(0, key))).toEqual([0, 0]);
    expect(["ArrowRight", "ArrowDown"].map(key => movePaletteColor(255, key))).toEqual([255, 255]);
  });

  it("should be entered at the first one from none, and not be moved through by another key", () => {
    expect(movePaletteColor(-1, "ArrowDown")).toBe(0);
    expect(movePaletteColor(5, "a")).toBeNull();
  });

  it("should be shown beside the panel, and nearer to the swatch where the window is narrow", () => {
    expect([1285, 869, 484, 300].map(left => getPaletteOffset(left, 417))).toEqual([116, 116, 55, 12]);
  });
});
