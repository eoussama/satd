import { describe, expect, it } from "vitest";

import { RAISED_SKIN_HEIGHT } from "../../src/consts/place.const.ts";
import { transformPoint, transformVector } from "../../src/helpers/matrix.helper.ts";
import { placeObject, placeSkin, placeVehicle, toPlacement } from "../../src/helpers/place.helper.ts";
import { toList } from "../builders/matrix.builder.ts";



const NO_TURN = { x: 0, y: 0, z: 0 };
const PLACE = { x: 0, y: -4, z: 50 };

describe("toPlacement", () => {
  it("should put the origin of the model in its place, whatever the rotation", () => {
    expect(toList(transformPoint({ x: 0, y: 0, z: 0 }, toPlacement(PLACE, { x: 30, y: 40, z: 50 })))).toEqual([0, -4, 50]);
  });

  it("should turn nothing with no rotation: the front of the model, which faces +y, faces the camera", () => {
    expect(toList(transformPoint({ x: 1, y: 2, z: 3 }, toPlacement(PLACE, NO_TURN)))).toEqual([1, -2, 53]);
  });

  it("should swing the front toward -x for a positive z, the right of the picture", () => {
    expect(toList(transformVector({ x: 0, y: 1, z: 0 }, toPlacement(PLACE, { x: 0, y: 0, z: 90 })))).toEqual([-1, 0, 0]);
  });

  it("should lean the model back for a positive x: the front goes up", () => {
    expect(toList(transformVector({ x: 0, y: 1, z: 0 }, toPlacement(PLACE, { x: 90, y: 0, z: 0 })))).toEqual([0, 0, 1]);
  });

  it("should show the top for a negative x: the top comes toward the camera", () => {
    expect(toList(transformVector({ x: 0, y: 0, z: 1 }, toPlacement(PLACE, { x: -90, y: 0, z: 0 })))).toEqual([0, 1, 0]);
  });

  it("should roll the top toward +x for a positive y", () => {
    expect(toList(transformVector({ x: 0, y: 0, z: 1 }, toPlacement(PLACE, { x: 0, y: 90, z: 0 })))).toEqual([1, 0, 0]);
  });

  it("should take a point through z first, then y, then x", () => {
    // The front, (0, 1, 0), goes to (-1, 0, 0) about z, then to (0, 0, 1) about y, where a turn about x takes it to (0, -1, 0).
    expect(toList(transformVector({ x: 0, y: 1, z: 0 }, toPlacement(PLACE, { x: 90, y: 90, z: 90 })))).toEqual([0, -1, 0]);

    // In the other order it would go to (0, 0, 1) about x and stay there about z.
    expect(toList(transformVector({ x: 0, y: 1, z: 0 }, toPlacement(PLACE, { x: 90, y: 0, z: 90 })))).toEqual([-1, 0, 0]);
  });
});

describe("placeSkin", () => {
  it("should stand a skin 2.25 units away at a zoom of 1", () => {
    expect(placeSkin(7, 1)).toEqual({ x: 0, y: -2.25, z: Math.fround(50.05) });
  });

  it("should multiply the distance by the zoom", () => {
    expect(placeSkin(7, 2).y).toBe(-4.5);
    expect(placeSkin(7, 0.5).y).toBe(-1.125);
  });

  it("should stand skin 162 higher", () => {
    expect(placeSkin(162, 1)).toEqual({ x: 0, y: -2.25, z: RAISED_SKIN_HEIGHT });
  });
});

describe("placeVehicle", () => {
  it("should stand a vehicle one unit further than the width of its sphere", () => {
    expect(placeVehicle(2, 1, false)).toEqual({ x: 0, y: -5, z: 50 });
  });

  it("should stand model 411 where the reference works it out", () => {
    // "Where a vehicle stands" in docs/models.md: a radius of 3.1989 puts the origin at (0, -7.3978, 50).
    expect(placeVehicle(3.1989, 1, false).y).toBeCloseTo(-7.3978, 4);
    expect(placeVehicle(2.7614, 1, false).y).toBeCloseTo(-6.5228, 4);
  });

  it("should multiply the distance of a vehicle by the zoom", () => {
    expect(placeVehicle(2, 3, false).y).toBe(-15);
  });

  it("should stand a boat five and a half units and two and a half radii away, whatever the zoom", () => {
    expect(placeVehicle(2, 1, true)).toEqual({ x: 0, y: -10.5, z: 50 });
    expect(placeVehicle(2, 3, true)).toEqual({ x: 0, y: -10.5, z: 50 });
  });

  it("should work the distance out in 32-bit floats", () => {
    expect(placeVehicle(3.1989, 1, false).y).toBe(Math.fround(-1 - Math.fround(Math.fround(3.1989) + Math.fround(3.1989))));
  });
});

describe("placeObject", () => {
  it("should put the center of the sphere on the camera's axis, and leave its y in", () => {
    // "Where an object stands" in docs/models.md: a center of (0.5, 0.2, 1.0) and a radius of 2 give (-0.5, -4.6, 49).
    const place = placeObject({ x: 0.5, y: 0.2, z: 1 }, 2, 1);

    expect(place.x).toBe(-0.5);
    expect(place.y).toBeCloseTo(-4.6, 6);
    expect(place.z).toBe(49);
  });

  it("should stand a weapon 0.6625 units away and a clump 4.6", () => {
    expect(placeObject({ x: 0, y: 0, z: 0 }, 0.25, 1).y).toBeCloseTo(-0.6625, 6);
    expect(placeObject({ x: 0, y: 0, z: 0 }, 2, 1).y).toBeCloseTo(-4.6, 6);
  });

  it("should stand an object with no collision data a tenth of a unit away", () => {
    expect(placeObject({ x: 0, y: 0, z: 0 }, 0, 1)).toEqual({ x: 0, y: Math.fround(-Math.fround(0.1)), z: 50 });
  });

  it("should multiply the distance by the zoom, and not the two sideways terms", () => {
    const place = placeObject({ x: 0.5, y: 0.2, z: 1 }, 2, 2);

    expect(place.x).toBe(-0.5);
    expect(place.y).toBeCloseTo(-9.2, 5);
    expect(place.z).toBe(49);
  });
});
