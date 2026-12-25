import { toChannels } from "@satd/model";
import { describe, expect, it } from "vitest";

import { VEHICLE_COLORS } from "../../src/consts/vehicle-color.const.ts";



describe("the colors of vehicles", () => {
  it("should be 256, which is as many as a number of one byte tells apart", () => {
    expect(VEHICLE_COLORS).toHaveLength(256);
  });

  it("should each be opaque, and a color of 32 bits", () => {
    for (const color of VEHICLE_COLORS) {
      expect(Number.isInteger(color)).toBe(true);
      expect(color).toBeGreaterThanOrEqual(0);
      expect(color).toBeLessThanOrEqual(0xFFFFFFFF);
      expect(toChannels(color).alpha).toBe(255);
    }
  });

  it("should start with black and white, and have the red of the reference as number 3", () => {
    expect(VEHICLE_COLORS.slice(0, 2)).toEqual([0x000000FF, 0xF5F5F5FF]);
    expect(VEHICLE_COLORS[3]).toBe(0x840410FF);
  });

  it("should have the color the game makes of the slip in its own file as number 98", () => {
    expect(toChannels(VEHICLE_COLORS[98] ?? 0)).toEqual({ red: 77, green: 132, blue: 149, alpha: 255 });
  });

  it("should end the colors of the game's file with 126, and go on with black and then the ones SA-MP adds", () => {
    expect(VEHICLE_COLORS.slice(126, 129)).toEqual([0xEC6AAEFF, 0x000000FF, 0x177517FF]);
    expect(VEHICLE_COLORS[255]).toBe(0x28344EFF);
  });

  it("should hold two pairs of numbers of one color, and no other", () => {
    const pairs = VEHICLE_COLORS.flatMap((color, number) => {
      const first = VEHICLE_COLORS.indexOf(color);

      return first === number ? [] : [[first, number]];
    });

    expect(pairs).toEqual([[0, 127], [152, 162]]);
  });
});
