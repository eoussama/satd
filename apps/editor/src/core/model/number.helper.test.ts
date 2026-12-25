import { describe, expect, it } from "vitest";

import { formatModel, isCustomNumber, isCustomSkinNumber, isObjectNumber, isVehicleNumber } from "./number.helper.ts";



describe("what a model number is", () => {
  it("should be a vehicle from 400 to 611", () => {
    expect([399, 400, 611, 612].map(isVehicleNumber)).toEqual([false, true, true, false]);
  });

  it("should be a skin of a server from 20001 to 30000", () => {
    expect([20000, 20001, 30000, 30001, -1000].map(isCustomSkinNumber)).toEqual([false, true, true, false, false]);
  });

  it("should be a model of a server for those, and for an object from -1000 down to -30000", () => {
    expect([411, 20001, -999, -1000, -30000, -30001].map(isCustomNumber)).toEqual([false, true, false, true, true, false]);
  });

  it("should be an object among the weapons, above the vehicles and below 0", () => {
    expect([7, 320, 321, 373, 374, 411, 614, 615, 19000, -1000].map(isObjectNumber)).toEqual([false, false, true, true, false, false, false, true, true, true]);
  });

  it("should be written with its number, or be its number alone when nothing names it", () => {
    expect(formatModel(411, "Infernus")).toBe("Infernus (411)");
    expect(formatModel(12345, null)).toBe("Model 12345");
  });
});
