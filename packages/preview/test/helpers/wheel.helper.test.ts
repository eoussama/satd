import type { IVehicleDefinition } from "@satd/models";

import { EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { transformPoint, transformVector } from "../../src/helpers/matrix.helper.ts";
import { findVehicleRadius, findWheelHeight, toWheelMatrix } from "../../src/helpers/wheel.helper.ts";
import { buildClump, buildFrame } from "../builders/clump.builder.ts";
import { buildVehicle } from "../builders/definition.builder.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";
import { buildCollisionBytes } from "../builders/source.builder.ts";
import { buildCar, HANDLING } from "../builders/vehicle.builder.ts";



const ORIGIN = { x: 0, y: 0, z: 0 };
const FRAME = moveTo(1, 1.5, -0.4);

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
 * Give the three numbers a wheel is scaled by: along its axle, and the two across it
 *
 * @param definition - The definition of the vehicle
 * @param name - The name of the wheel frame
 * @param handlingFlags - The handling flags of the vehicle
 * @returns How many times wider the wheel is, and how many times larger
 */
function toScale(definition: IVehicleDefinition, name: string, handlingFlags: number = 0): ReadonlyArray<number> {
  const matrix = toWheelMatrix(FRAME, name, definition, { ...HANDLING, handlingFlags }, -0.35);

  return [Math.abs(transformVector({ x: 1, y: 0, z: 0 }, matrix).x), transformVector({ x: 0, y: 0, z: 1 }, matrix).z].map(round);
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

describe("toWheelMatrix", () => {
  it("should put a wheel at the x and the y of its frame, at the height the suspension gives", () => {
    const matrix = toWheelMatrix(FRAME, "wheel_rf_dummy", buildVehicle(411), HANDLING, -0.35);

    // "Wheels" in docs/models.md: h is -0.35 + 0.25 - 0.35 * (1 - 1 / 4.8), which is -0.3771.
    expect(toList(transformPoint(ORIGIN, matrix)).map(round)).toEqual([1, 1.5, -0.3771]);
  });

  it("should not turn a wheel on the right side, and turn one on the left side half a turn about z", () => {
    const right = toWheelMatrix(FRAME, "wheel_rf_dummy", buildVehicle(411), HANDLING, -0.35);
    const left = toWheelMatrix(FRAME, "wheel_lf_dummy", buildVehicle(411), HANDLING, -0.35);

    expect(toList(transformVector({ x: 1, y: 2, z: 3 }, right)).map(round)).toEqual([1, 2, 3]);
    expect(toList(transformVector({ x: 1, y: 2, z: 3 }, left)).map(round)).toEqual([-1, -2, 3]);
  });

  it("should not use the matrix of the frame beyond its position", () => {
    const tilted = { ...FRAME, right: { x: 0, y: 1, z: 0 }, up: { x: -1, y: 0, z: 0 } };

    expect(toWheelMatrix(tilted, "wheel_rf_dummy", buildVehicle(411), HANDLING, -0.35)).toEqual(toWheelMatrix(FRAME, "wheel_rf_dummy", buildVehicle(411), HANDLING, -0.35));
  });

  it("should keep the size of a front wheel of the vehicle's own file and make a rear one a tenth wider for model 411", () => {
    expect(toScale(buildVehicle(411), "wheel_rf_dummy", 0xC04000)).toEqual([1, 1]);
    expect(toScale(buildVehicle(411), "wheel_rb_dummy", 0xC04000)).toEqual([1.1, 1]);
    expect(toScale(buildVehicle(411), "wheel_lm_dummy", 0xC04000)).toEqual([1.1, 1]);
  });

  it("should make a rear wheel as many times larger as the rear size is the front one, and both as many times wider as the front size is 0.7", () => {
    const definition = buildVehicle(500, EVehicleKind.CAR, { model: -1, frontSize: 0.84, rearSize: 1.05 });

    expect(toScale(definition, "wheel_lf_dummy")).toEqual([1.2, 1]);
    expect(toScale(definition, "wheel_lb_dummy")).toEqual([1.5, 1.25]);
  });

  it("should set a rear wheel higher or lower by half of what it is larger or smaller", () => {
    const definition = buildVehicle(500, EVehicleKind.CAR, { model: -1, frontSize: 0.7, rearSize: 0.9 });
    const front = toWheelMatrix(FRAME, "wheel_rf_dummy", definition, HANDLING, -0.35);
    const rear = toWheelMatrix(FRAME, "wheel_rb_dummy", definition, HANDLING, -0.35);

    expect(round(transformPoint(ORIGIN, rear).z - transformPoint(ORIGIN, front).z)).toBe(0.1);
  });

  it("should give a wheel of a wheel model of its own the size of its definition, both ways", () => {
    const definition = buildVehicle(500, EVehicleKind.CAR, { model: 1025, frontSize: 0.8, rearSize: 0.9 });

    expect(toScale(definition, "wheel_rf_dummy")).toEqual([0.8, 0.8]);
    expect(toScale(definition, "wheel_rb_dummy")).toEqual([0.9, 0.9]);
  });

  it("should make a wheel narrower or wider by the first of its four handling flags that is set", () => {
    const definition = buildVehicle(500);

    expect([0x100, 0x200, 0x400, 0x800, 0x300, 0xF000].map(flags => toScale(definition, "wheel_rf_dummy", flags)[0])).toEqual([0.65, 0.8, 1.1, 1.25, 0.65, 1]);
    expect([0x1000, 0x2000, 0x4000, 0x8000, 0xA000, 0xF00].map(flags => toScale(definition, "wheel_rb_dummy", flags)[0])).toEqual([0.65, 0.8, 1.1, 1.25, 0.8, 1]);
  });

  it("should keep the width of the wheels of a monster truck and of a quad bike", () => {
    const wide = { model: -1, frontSize: 1.4, rearSize: 1.4 };

    expect(toScale(buildVehicle(444, EVehicleKind.MONSTER_TRUCK, wide), "wheel_rf_dummy", 0x800)).toEqual([1, 1]);
    expect(toScale(buildVehicle(471, EVehicleKind.QUAD, wide), "wheel_rb_dummy", 0x8000)).toEqual([1, 1]);
    expect(toScale(buildVehicle(500, EVehicleKind.CAR, wide), "wheel_rf_dummy", 0x800)).toEqual([2.5, 1]);
  });

  it("should make the wheels of the Kart three times as wide again", () => {
    expect(toScale(buildVehicle(571), "wheel_rf_dummy")).toEqual([3, 1]);
    expect(toScale(buildVehicle(571), "wheel_rb_dummy", 0x4000)).toEqual([3.3, 1]);
  });

  it("should give the middle wheels of the Combine Harvester a size and a height of their own", () => {
    const definition = buildVehicle(532, EVehicleKind.CAR, { model: -1, frontSize: 1, rearSize: 1.2 });
    const middle = toWheelMatrix(FRAME, "wheel_rm_dummy", definition, HANDLING, -0.35);
    const rear = toWheelMatrix(FRAME, "wheel_rb_dummy", definition, HANDLING, -0.35);

    // The size is 1.7 over the front size, and the wheel sits (1.7 - 1.2) * 0.45 higher than a rear wheel.
    expect(toScale(definition, "wheel_rm_dummy")).toEqual([round(1.7 / 0.7), 1.7]);
    expect(toScale(definition, "wheel_rb_dummy")).toEqual([round(1.2 / 0.7), 1.2]);
    expect(round(transformPoint(ORIGIN, middle).z - transformPoint(ORIGIN, rear).z)).toBe(0.225);
  });

  it("should take the height of the frame itself when the model has no frame of a front left wheel", () => {
    const matrix = toWheelMatrix(FRAME, "wheel_rf_dummy", buildVehicle(411), HANDLING, null);

    expect(round(transformPoint(ORIGIN, matrix).z)).toBe(round(-0.4 + 0.25 - 0.35 * (1 - 1 / 4.8)));
  });

  it("should leave the wheels of a monster truck and of a trailer at the height of their frames", () => {
    for (const kind of [EVehicleKind.MONSTER_TRUCK, EVehicleKind.TRAILER]) {
      expect(transformPoint(ORIGIN, toWheelMatrix(FRAME, "wheel_rf_dummy", buildVehicle(500, kind), HANDLING, -0.35)).z).toBe(-0.4);
    }
  });

  it("should leave a wheel at the height of its frame when the suspension gives no number", () => {
    const matrix = toWheelMatrix(FRAME, "wheel_rf_dummy", buildVehicle(411), { ...HANDLING, suspensionForce: 0 }, -0.35);

    expect(transformPoint(ORIGIN, matrix).z).toBe(-0.4);
  });

  it("should leave a wheel frame as the file has it when the definition gives no wheels", () => {
    expect(toWheelMatrix(FRAME, "wheel_lf_dummy", buildVehicle(411, EVehicleKind.CAR, null), HANDLING, -0.35)).toBe(FRAME);
  });
});
