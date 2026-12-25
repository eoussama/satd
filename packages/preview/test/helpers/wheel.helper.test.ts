import type { IFrame, IMatrix } from "@satd/models";

import { invariant, isDefined } from "@eoussama/core";
import { EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { transformVector } from "../../src/helpers/matrix.helper.ts";
import { findVehicleRadius, findWheelHeight, listRoadWheels } from "../../src/helpers/wheel.helper.ts";
import { buildClump, buildFrame } from "../builders/clump.builder.ts";
import { buildVehicle } from "../builders/definition.builder.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";
import { buildCollisionBytes } from "../builders/source.builder.ts";
import { buildCar, HANDLING } from "../builders/vehicle.builder.ts";



/**
 * @description
 * The collision model the reference works the sphere of model 411 out from
 */
const INFERNUS = buildCollisionBytes({ min: [-1.1953, -2.6602, -0.6155], max: [1.1870, 2.8903, 0.6859], radius: 2.7614 });

/**
 * @description
 * A collision model whose box is as wide and as long as it is low, so that its bottom corners are the far ones
 * once the game lowers them
 */
const LOW = buildCollisionBytes({ min: [-1, -1, -0.5], max: [1, 1, 0.5], radius: 1 });

/**
 * @description
 * Round a number to four decimals
 *
 * @param value - The number
 * @returns The rounded number
 */
function round(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}

/**
 * @description
 * Find how large and how wide a road wheel is drawn: where its matrix takes a step along its axle and one up
 *
 * @param wheel - The road wheel
 * @returns The two steps together, to four decimals
 */
function toShape(wheel: readonly [IFrame, IMatrix] | undefined): ReadonlyArray<number> {
  invariant(isDefined(wheel), "the tank has the road wheel");

  return toList(transformVector({ x: 1, y: 0, z: 1 }, wheel[1])).map(round);
}

describe("findWheelHeight", () => {
  it("should give the height of the frame of the front left wheel in its parent", () => {
    expect(findWheelHeight(buildCar())).toBe(-0.35);
  });

  it("should give nothing for a model without that frame", () => {
    expect(findWheelHeight(buildClump([buildFrame("boat")], []))).toBeNull();
  });
});

describe("findVehicleRadius", () => {
  const infernus = { ...buildCar(INFERNUS) };

  it("should grow the sphere of a car to the far corners of its box, lowered for the wheels at their lowest", () => {
    // "The collision sphere of a vehicle" in docs/models.md: the radius of model 411 goes from 2.7614 to 3.1989.
    expect(round(findVehicleRadius(infernus, buildVehicle(411), HANDLING))).toBe(3.1989);
  });

  it("should lower the box only as far as the wheels reach", () => {
    // The box of this car is as wide and as long as it is low: the bottom corner, lowered to -0.8, is the far one.
    const low = buildCar(LOW);

    expect(round(findVehicleRadius(low, buildVehicle(411), HANDLING))).toBe(round(Math.hypot(1, 1, 0.8)));
    expect(round(findVehicleRadius(low, buildVehicle(411, EVehicleKind.CAR, { model: -1, frontSize: 0.1, rearSize: 0.1 }), HANDLING))).toBe(round(Math.hypot(1, 1, 0.5)));
  });

  it("should keep a sphere that already reaches the corners of the box", () => {
    expect(findVehicleRadius(buildCar(buildCollisionBytes({ min: [-1, -1, -1], max: [1, 1, 1], radius: 5 })), buildVehicle(411), HANDLING)).toBe(5);
  });

  it("should not lower the box without the handling line, the wheels of the definition or the frame of the front left wheel", () => {
    const higher = round(Math.hypot(1.1870, 2.8903, 0.6859));
    const bare = { ...infernus, frames: infernus.frames.filter(frame => frame.name === "cart") };

    expect(round(findVehicleRadius(infernus, buildVehicle(411), null))).toBe(higher);
    expect(round(findVehicleRadius(infernus, buildVehicle(411, EVehicleKind.CAR, null), HANDLING))).toBe(higher);
    expect(round(findVehicleRadius(bare, buildVehicle(411), HANDLING))).toBe(higher);
  });

  it("should grow the sphere of a quad bike, a helicopter and a trailer as that of a car", () => {
    for (const kind of [EVehicleKind.QUAD, EVehicleKind.HELICOPTER, EVehicleKind.TRAILER]) {
      expect(round(findVehicleRadius(infernus, buildVehicle(500, kind), HANDLING))).toBe(3.1989);
      expect(round(findVehicleRadius(buildCar(LOW), buildVehicle(500, kind), HANDLING))).toBe(round(Math.hypot(1, 1, 0.8)));
    }
  });

  it("should measure the front left wheel of a plane in the space of its model, through every frame above its own", () => {
    // The wheel frame hangs 0.35 below a leg that hangs 0.2 below a root the file puts 0.05 down: 0.6 below the origin.
    // The wheel reaches 0.1 and half its size of 0.7 lower, which is 1.05.
    const frames = [buildFrame("jet", null, moveTo(0, 0, -0.05)), buildFrame("gear_l", 0, moveTo(0, 0, -0.2)), buildFrame("wheel_lf_dummy", 1, moveTo(-1, 1.5, -0.35))];
    const jet = buildClump(frames, [], [], { collision: LOW });

    expect(round(findVehicleRadius(jet, buildVehicle(519, EVehicleKind.PLANE), HANDLING))).toBe(round(Math.hypot(1, 1, 1.05)));
    expect(round(findVehicleRadius(jet, buildVehicle(500, EVehicleKind.CAR), HANDLING))).toBe(round(Math.hypot(1, 1, 0.8)));
  });

  it("should grow the sphere of a bike and of a bicycle by the front wheel, in the space of the model below its root", () => {
    // The front wheel is 0.6 below a fork that is 0.2 above a chassis that is 0.1 above the root: 0.3 below the origin.
    // It reaches 0.1 and half its size of 0.7 lower, which is 0.75. The matrix the file gives the root plays no part.
    const frames = [buildFrame("bike", null, moveTo(9, 9, 9)), buildFrame("chassis_dummy", 0, moveTo(0, 0, 0.1)), buildFrame("forks_front", 1, moveTo(0, 0.6, 0.2)), buildFrame("wheel_front", 2, moveTo(0, 0.1, -0.6))];
    const bike = buildClump(frames, [], [], { collision: LOW });

    for (const kind of [EVehicleKind.BIKE, EVehicleKind.BMX]) {
      expect(round(findVehicleRadius(bike, buildVehicle(500, kind), HANDLING))).toBe(round(Math.hypot(1, 1, 0.75)));
      expect(round(findVehicleRadius({ ...bike, frames: frames.slice(0, 3) }, buildVehicle(500, kind), HANDLING))).toBe(round(Math.hypot(1, 1, 0.5)));
    }

    // Model 461, the PCJ-600: the sphere of its file has a radius of 1.0561, which leaves out the far corners of its box.
    const sport = buildClump(frames, [], [], { collision: buildCollisionBytes({ min: [-0.4, -1.1, -0.6], max: [0.4, 1.2, 0.7], radius: 1.0561 }) });

    expect(round(findVehicleRadius(sport, buildVehicle(461, EVehicleKind.BIKE), HANDLING))).toBe(round(Math.hypot(0.4, 1.2, 0.7)));
  });

  it("should grow the sphere of a monster truck to the corners of its box, lowered only for a body that stands below its wheels", () => {
    // The body stands (1 - 1 / 4.8) * 0.35 above the top of the travel of a wheel, which is 0.1 below the origin: 0.3771 up.
    const monster = buildVehicle(444, EVehicleKind.MONSTER_TRUCK);
    const raised = buildClump([buildFrame("truck"), buildFrame("wheel_lf_dummy", 0, moveTo(-1, 1.5, 2))], [], [], { collision: LOW });

    expect(round(findVehicleRadius(buildCar(LOW), monster, HANDLING))).toBe(round(Math.hypot(1, 1, 0.5)));
    expect(round(findVehicleRadius(infernus, monster, HANDLING))).toBe(3.1989);

    // With the wheel frame 2 above the origin, that is (1 - 1 / 4.8) * 0.35 - 2.25, which is 1.9729 down.
    expect(round(findVehicleRadius(raised, monster, HANDLING))).toBe(round(Math.hypot(1, 1, 2.25 - 0.35 * (1 - 1 / 4.8))));
  });

  it("should keep the radius of the file for the kinds that are not set on wheels", () => {
    for (const kind of [EVehicleKind.BOAT, EVehicleKind.TRAIN, EVehicleKind.FAKE_HELICOPTER, EVehicleKind.FAKE_PLANE]) {
      expect(round(findVehicleRadius(infernus, buildVehicle(500, kind), HANDLING))).toBe(2.7614);
    }
  });

  it("should not lower the box to a height that is not a number", () => {
    expect(round(findVehicleRadius(buildCar(LOW), buildVehicle(411), { ...HANDLING, suspensionLowerLimit: Number.NaN }))).toBe(round(Math.hypot(1, 1, 0.5)));
  });

  it("should give the RC Bandit a radius of 2, whatever its file says", () => {
    expect(findVehicleRadius(infernus, buildVehicle(441), HANDLING)).toBe(2);
    expect(findVehicleRadius(buildCar(null), buildVehicle(441), null)).toBe(2);
  });

  it("should give a model with no collision data a radius of 0", () => {
    expect(findVehicleRadius(buildCar(null), buildVehicle(411), HANDLING)).toBe(0);
    expect(findVehicleRadius(buildCar(new Uint8Array(5)), buildVehicle(411), HANDLING)).toBe(0);
    expect(findVehicleRadius(buildCar(null), buildVehicle(446, EVehicleKind.BOAT), null)).toBe(0);
  });
});

describe("listRoadWheels", () => {
  const LEFT_SIDE = ["wheel_lb_dummy", "wheel_lb_dummy", "wheel_lb_dummy", "wheel_lb_dummy"];
  const RIGHT_SIDE = ["wheel_rb_dummy", "wheel_rb_dummy", "wheel_rb_dummy", "wheel_rb_dummy"];
  const frames = [
    buildFrame("tank"),
    buildFrame("wheel_lf_dummy", 0, moveTo(-1.5, 3, -0.35)),
    buildFrame("wheel_lb_dummy", 0, moveTo(-1.5, -3, -0.35)),
    buildFrame("wheel_rf_dummy", 0, moveTo(1.5, 3, -0.35)),
    buildFrame("wheel_rb_dummy", 0, moveTo(1.5, -3, -0.35)),
  ];
  const tank = buildClump(frames, []);
  const rhino = buildVehicle(432);

  it("should give the Rhino four road wheels a side, a fifth of the way from the front wheel to the rear one apart", () => {
    const wheels = listRoadWheels(tank, rhino, HANDLING);

    // A wheel travels 0.35 and is 0.7 across, so a road wheel hangs half of 0.7 below the top of the travel: at -0.45.
    expect(wheels.map(([frame]) => frame.name)).toEqual([...LEFT_SIDE, ...RIGHT_SIDE]);
    expect(wheels.map(([, matrix]) => toList(matrix.position).map(round))).toEqual([
      [-1.5, 1.8, -0.45],
      [-1.5, 0.6, -0.45],
      [-1.5, -0.6, -0.45],
      [-1.5, -1.8, -0.45],
      [1.5, 1.8, -0.45],
      [1.5, 0.6, -0.45],
      [1.5, -0.6, -0.45],
      [1.5, -1.8, -0.45],
    ]);
  });

  it("should make a road wheel as many times larger and wider as the definition has it, and turn one on the left side round", () => {
    // A rear wheel of twice the front size is twice as large, a front size of 0.84 makes both a fifth wider,
    // and the handling flags make a rear one a tenth wider again.
    const large = buildVehicle(432, EVehicleKind.CAR, { model: -1, frontSize: 0.84, rearSize: 1.68 });
    const [left, , , , right] = listRoadWheels(tank, large, HANDLING);

    expect(toShape(left)).toEqual([-2.64, 0, 2]);
    expect(toShape(right)).toEqual([2.64, 0, 2]);
  });

  it("should not use the turn the file gives a wheel frame", () => {
    const tilted = { ...tank, frames: frames.map(frame => ({ ...frame, matrix: { ...frame.matrix, right: { x: 0, y: 1, z: 0 }, up: { x: -1, y: 0, z: 0 } } })) };

    expect(listRoadWheels(tilted, rhino, HANDLING).map(([, matrix]) => matrix)).toEqual(listRoadWheels(tank, rhino, HANDLING).map(([, matrix]) => matrix));
  });

  it("should give a road wheel of a wheel model of its own the rear size of the definition, both ways", () => {
    const [, , , , right] = listRoadWheels(tank, buildVehicle(432, EVehicleKind.CAR, { model: 1025, frontSize: 0.8, rearSize: 0.9 }), { ...HANDLING, handlingFlags: 0 });

    expect(toShape(right)).toEqual([0.9, 0, 0.9]);
  });

  it("should make a road wheel narrower or wider by the first of the four handling flags of a rear wheel that is set", () => {
    const widths = [0x1000, 0x2000, 0x4000, 0x8000, 0xA000, 0xF00].map(handlingFlags => toShape(listRoadWheels(tank, rhino, { ...HANDLING, handlingFlags })[4])[0]);

    expect(widths).toEqual([0.65, 0.8, 1.1, 1.25, 0.8, 1]);
  });

  it("should hang a road wheel lower the nearer it is to a rear wheel that is larger", () => {
    // A front wheel reaches 0.7 below the top of its travel and a rear one of 0.9 across reaches 0.8: a road wheel
    // hangs half of what lies between the two for its place below that top, which is 0.36 for the first and 0.39 for the last.
    const heights = listRoadWheels(tank, buildVehicle(432, EVehicleKind.CAR, { model: -1, frontSize: 0.7, rearSize: 0.9 }), HANDLING).map(([, matrix]) => round(matrix.position.z));

    expect(heights.slice(0, 4)).toEqual([-0.46, -0.47, -0.48, -0.49]);
  });

  it("should leave a road wheel at the top of its travel when the suspension has its limits the wrong way round", () => {
    const [first] = listRoadWheels(tank, rhino, { ...HANDLING, suspensionUpperLimit: -0.1, suspensionLowerLimit: 0.25 });

    expect(round(first?.[1].position.z ?? 0)).toBe(-0.45);
  });

  it("should give a side that lacks a wheel frame no road wheels", () => {
    const wheels = listRoadWheels({ ...tank, frames: frames.filter(frame => frame.name !== "wheel_lb_dummy") }, rhino, HANDLING);

    expect(wheels.map(([frame]) => frame.name)).toEqual(RIGHT_SIDE);
    expect(listRoadWheels({ ...tank, frames: frames.filter(frame => frame.name !== "wheel_rf_dummy") }, rhino, HANDLING)).toHaveLength(4);
  });

  it("should give no other model road wheels, nor a Rhino whose definition gives no wheels", () => {
    expect(listRoadWheels(tank, buildVehicle(411), HANDLING)).toEqual([]);
    expect(listRoadWheels(tank, buildVehicle(432, EVehicleKind.CAR, null), HANDLING)).toEqual([]);
  });
});
