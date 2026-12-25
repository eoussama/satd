import { describe, expect, it } from "vitest";

import { EVehicleKind } from "../../src/enums/vehicle-kind.enum.ts";



describe("the kinds of vehicle", () => {
  it("should name each kind as the definition line of a vehicle writes it", () => {
    expect(EVehicleKind).toEqual({
      CAR: "car",
      MONSTER_TRUCK: "mtruck",
      QUAD: "quad",
      HELICOPTER: "heli",
      PLANE: "plane",
      BOAT: "boat",
      TRAIN: "train",
      FAKE_HELICOPTER: "f_heli",
      FAKE_PLANE: "f_plane",
      BIKE: "bike",
      BMX: "bmx",
      TRAILER: "trailer",
    });
  });

  it("should give no two kinds the same name", () => {
    const kinds = Object.values(EVehicleKind);

    expect(new Set(kinds).size).toBe(kinds.length);
  });
});
