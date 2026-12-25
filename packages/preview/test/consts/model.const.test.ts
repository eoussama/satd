import { describe, expect, it } from "vitest";

import { FIRST_OBJECT_MODEL, FIRST_VEHICLE_MODEL, FIRST_WEAPON_MODEL, LAST_VEHICLE_MODEL, LAST_WEAPON_MODEL, MAX_SKIN_MODEL, PLACEHOLDER_MODEL, REPLACED_OBJECT_MODELS, REPLACED_VEHICLE_MODELS, VEHICLE_DICTIONARY } from "../../src/consts/model.const.ts";



describe("the model numbers of a preview", () => {
  it("should take a skin from 0 to 30000", () => {
    expect(MAX_SKIN_MODEL).toBe(30000);
  });

  it("should take a vehicle from 400 to 611", () => {
    expect(FIRST_VEHICLE_MODEL).toBe(400);
    expect(LAST_VEHICLE_MODEL).toBe(611);
  });

  it("should take an object from 321 to 373 and from 615", () => {
    expect(FIRST_WEAPON_MODEL).toBe(321);
    expect(LAST_WEAPON_MODEL).toBe(373);
    expect(FIRST_OBJECT_MODEL).toBe(615);
  });

  it("should show model 18631 for an object that cannot be shown", () => {
    expect(PLACEHOLDER_MODEL).toBe(18631);
  });

  it("should replace four objects by the placeholder", () => {
    expect([...REPLACED_OBJECT_MODELS]).toEqual([1373, 3118, 3552, 3553]);
  });

  it("should show the two carriages as their engines", () => {
    expect([...REPLACED_VEHICLE_MODELS]).toEqual([[569, 537], [570, 538]]);
  });

  it("should name the dictionary all vehicles share", () => {
    expect(VEHICLE_DICTIONARY).toBe("vehicle");
  });
});
