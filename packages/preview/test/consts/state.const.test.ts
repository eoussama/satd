import { describe, expect, it } from "vitest";

import { BOAT_GROUND_LIGHT, CLIENT_LIGHT, DAY_GROUND_LIGHT, DEFAULT_GAME_STATE, ENTITY_ALPHA_REFERENCE, NIGHT_GROUND_LIGHT, OBJECT_ALPHA_REFERENCE, SKIN_GROUND_LIGHT, SUN_DIRECTION } from "../../src/consts/state.const.ts";



describe("the state a preview is drawn in", () => {
  it("should have the client's white ambient light", () => {
    expect(CLIENT_LIGHT).toEqual({ red: 1, green: 1, blue: 1 });
  });

  it("should test the alpha of an object against 0, and that of a vehicle or a skin against 1", () => {
    expect(OBJECT_ALPHA_REFERENCE).toBe(0);
    expect(ENTITY_ALPHA_REFERENCE).toBe(1);
  });

  it("should have the game's sun in the south-west, halfway up the sky, as a direction of length 1", () => {
    // The game takes a turn of -135 degrees around the horizon and one of 45 degrees up from it.
    const flat = Math.cos(Math.PI / 4);

    expect(SUN_DIRECTION.x).toBeCloseTo(Math.cos(-0.75 * Math.PI) * flat, 12);
    expect(SUN_DIRECTION.y).toBeCloseTo(Math.sin(-0.75 * Math.PI) * flat, 12);
    expect(SUN_DIRECTION.z).toBeCloseTo(Math.sin(Math.PI / 4), 12);
    expect(Math.hypot(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z)).toBeCloseTo(1, 12);
  });

  it("should take the ground under a new vehicle to be half as lit by night as by day, and that under a boat and a skin to be brighter", () => {
    expect(NIGHT_GROUND_LIGHT).toBeCloseTo(DAY_GROUND_LIGHT / 2, 12);
    expect(DAY_GROUND_LIGHT).toBeCloseTo(4 / 15, 12);
    expect(BOAT_GROUND_LIGHT).toBe(0.5);
    expect(SKIN_GROUND_LIGHT).toBe(1);
  });

  it("should be a clear midday without the sun when no state is given", () => {
    const { ambient, entityAmbient, sun, night } = DEFAULT_GAME_STATE;

    expect(ambient).toEqual({ red: 0.05, green: 0.05, blue: 0.05 });
    expect(entityAmbient).toEqual({ red: 0.75, green: 0.75, blue: 0.75 });
    expect(sun).toBe(0);
    expect(night).toBe(0);
  });
});
