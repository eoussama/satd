import { describe, expect, it } from "vitest";

import { ESuspension } from "../../src/enums/suspension.enum.ts";



describe("the suspensions", () => {
  it("should name the rules the game sets a vehicle on its wheels by", () => {
    expect(ESuspension).toEqual({ NONE: "none", CAR: "car", PLANE: "plane", MONSTER_TRUCK: "monster-truck", TRAILER: "trailer", BIKE: "bike" });
  });
});
