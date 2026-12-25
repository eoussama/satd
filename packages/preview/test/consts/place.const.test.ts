import { describe, expect, it } from "vitest";

import { BOAT_MARGIN, BOAT_RADIUS_SCALE, CLUMP_RADIUS, MAX_CUSTOM_COLLISION_SIZE, OBJECT_MARGIN, OBJECT_RADIUS_SCALE, PLACEHOLDER_TURN, RAISED_SKIN_HEIGHT, RAISED_SKIN_MODEL, SKIN_DISTANCE, SKIN_HEIGHT, SKIN_LIMIT_SQUARED, VEHICLE_MARGIN, WEAPON_RADIUS } from "../../src/consts/place.const.ts";



describe("the places of a preview", () => {
  it("should stand a skin 2.25 units away, a little above the camera's height", () => {
    expect(SKIN_DISTANCE).toBe(2.25);
    expect(SKIN_HEIGHT).toBeCloseTo(50.05, 5);
    expect(SKIN_HEIGHT).toBe(Math.fround(SKIN_HEIGHT));
  });

  it("should stand skin 162 higher", () => {
    expect(RAISED_SKIN_MODEL).toBe(162);
    expect(new Float32Array([RAISED_SKIN_HEIGHT])).toEqual(new Float32Array(new Uint32Array([0x42489999]).buffer));
  });

  it("should stop drawing a skin from 84.9 units on", () => {
    expect(Math.sqrt(SKIN_LIMIT_SQUARED)).toBeCloseTo(84.85, 2);
  });

  it("should stand a vehicle one unit and a boat five and a half beyond their spheres", () => {
    expect(VEHICLE_MARGIN).toBe(1);
    expect(BOAT_MARGIN).toBe(5.5);
    expect(BOAT_RADIUS_SCALE).toBe(2.5);
  });

  it("should stand an object a tenth of a unit and two and a quarter radii away", () => {
    expect(OBJECT_MARGIN).toBe(0.1);
    expect(OBJECT_RADIUS_SCALE).toBe(2.25);
  });

  it("should give all weapons a sphere of 0.25 and all other clumps one of 2", () => {
    expect(WEAPON_RADIUS).toBe(0.25);
    expect(CLUMP_RADIUS).toBe(2);
  });

  it("should turn the placeholder half a turn", () => {
    expect(PLACEHOLDER_TURN).toBe(180);
  });

  it("should take a custom collision model of 262,144 bytes at most", () => {
    expect(MAX_CUSTOM_COLLISION_SIZE).toBe(262144);
  });
});
