import type { IClump, IMatrix, IVehicleDefinition } from "@satd/models";

import type { IVehicleHandling } from "../../src/types/source.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { transformPoint, transformVector } from "../../src/helpers/matrix.helper.ts";
import { findVehicleRadius, findWheelHeight, listRoadWheels, toWheelMatrix } from "../../src/helpers/wheel.helper.ts";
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
 * Place the wheel of a frame of a vehicle the way the game does. The frame stands 0.4 below its parent,
 * and the small car the vehicle is made from has the frame of its front left wheel 0.35 below.
 *
 * @param name - The name of the wheel frame
 * @param definition - The definition of the vehicle
 * @param handling - Its handling line
 * @param clump - The model file of the vehicle
 * @returns Where the wheel is in the parent of its frame
 */
function place(name: string, definition: IVehicleDefinition, handling: IVehicleHandling = HANDLING, clump: IClump = buildCar()): IMatrix {
  return toWheelMatrix(clump, buildFrame(name, 1, FRAME), definition, handling);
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
  const matrix = place(name, definition, { ...HANDLING, handlingFlags });

  return [Math.abs(transformVector({ x: 1, y: 0, z: 0 }, matrix).x), transformVector({ x: 0, y: 0, z: 1 }, matrix).z].map(round);
}

/**
 * @description
 * Find how high the game puts a wheel
 *
 * @param matrix - Where the wheel is in the parent of its frame
 * @returns The height of the wheel, to four decimals
 */
function toHeight(matrix: IMatrix): number {
  return round(transformPoint(ORIGIN, matrix).z);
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
    // "Wheels" in docs/models.md: h is -0.35 + 0.25 - 0.35 * (1 - 1 / 4.8), which is -0.3771.
    expect(toList(transformPoint(ORIGIN, place("wheel_rf_dummy", buildVehicle(411)))).map(round)).toEqual([1, 1.5, -0.3771]);
  });

  it("should not turn a wheel on the right side, and turn one on the left side half a turn about z", () => {
    expect(toList(transformVector({ x: 1, y: 2, z: 3 }, place("wheel_rf_dummy", buildVehicle(411)))).map(round)).toEqual([1, 2, 3]);
    expect(toList(transformVector({ x: 1, y: 2, z: 3 }, place("wheel_lf_dummy", buildVehicle(411)))).map(round)).toEqual([-1, -2, 3]);
  });

  it("should not use the matrix of the frame beyond its position", () => {
    const tilted = buildFrame("wheel_rf_dummy", 1, { ...FRAME, right: { x: 0, y: 1, z: 0 }, up: { x: -1, y: 0, z: 0 } });

    expect(toWheelMatrix(buildCar(), tilted, buildVehicle(411), HANDLING)).toEqual(place("wheel_rf_dummy", buildVehicle(411)));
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

    expect(round(toHeight(place("wheel_rb_dummy", definition)) - toHeight(place("wheel_rf_dummy", definition)))).toBe(0.1);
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

    // The size is 1.7 over the front size, and the wheel sits (1.7 - 1.2) * 0.45 higher than a rear wheel.
    expect(toScale(definition, "wheel_rm_dummy")).toEqual([round(1.7 / 0.7), 1.7]);
    expect(toScale(definition, "wheel_rb_dummy")).toEqual([round(1.2 / 0.7), 1.2]);
    expect(round(toHeight(place("wheel_rm_dummy", definition)) - toHeight(place("wheel_rb_dummy", definition)))).toBe(0.225);
  });

  it("should take the height of the frame itself when the model has no frame of a front left wheel", () => {
    const bare = buildClump([buildFrame("cart")], []);

    expect(toHeight(place("wheel_rf_dummy", buildVehicle(411), HANDLING, bare))).toBe(round(-0.4 + 0.25 - 0.35 * (1 - 1 / 4.8)));
  });

  it("should set the wheels of a quad bike and of a helicopter as those of a car", () => {
    for (const kind of [EVehicleKind.QUAD, EVehicleKind.HELICOPTER]) {
      expect(toHeight(place("wheel_rb_dummy", buildVehicle(500, kind, { model: -1, frontSize: 0.7, rearSize: 0.9 })))).toBe(round(-0.3771 + 0.1));
    }
  });

  it("should set every wheel of a monster truck as a car sets its front ones, and hold each to the top of its own travel", () => {
    const monster = buildVehicle(444, EVehicleKind.MONSTER_TRUCK, { model: -1, frontSize: 1.4, rearSize: 1.8 });
    const sunk = buildClump([buildFrame("truck"), buildFrame("wheel_lf_dummy", 0, moveTo(-1, 1.5, -0.35)), buildFrame("wheel_rb_dummy", 0, moveTo(1, -1.5, -0.7))], []);

    expect(toHeight(place("wheel_rf_dummy", monster))).toBe(-0.3771);
    expect(toHeight(place("wheel_rb_dummy", monster))).toBe(-0.3771);

    // The rear frame of this one is 0.7 down, so the top of the travel of a rear wheel, 0.25 above it, is below -0.3771.
    // A middle wheel goes by the rear one of its side, and a front wheel by its own frame, 0.4 down.
    expect(toHeight(place("wheel_rb_dummy", monster, HANDLING, sunk))).toBe(-0.45);
    expect(toHeight(place("wheel_rm_dummy", monster, HANDLING, sunk))).toBe(-0.45);
    expect(toHeight(place("wheel_rf_dummy", monster, HANDLING, sunk))).toBe(-0.3771);
    expect(toHeight(place("wheel_lm_dummy", monster, HANDLING, sunk))).toBe(-0.3771);
  });

  it("should take the weight off the wheels of a trailer by how far its supports stand from them", () => {
    // The supports stand at the front of the box, 4 from the origin, and the wheels 2 behind it on average:
    // two thirds of the weight is on the wheels, and h is -0.35 + 0.25 - 0.35 * (1 - (2 / 3) / 4.8), which is -0.4014.
    const frames = [buildFrame("trailer"), buildFrame("wheel_lf_dummy", 0, moveTo(-1, -1, -0.35)), buildFrame("wheel_lb_dummy", 0, moveTo(-1, -3, -0.35))];
    const trailer = buildClump(frames, [], [], { collision: buildCollisionBytes({ min: [-1, -5, -1], max: [1, 4, 1], radius: 5 }) });
    const definition = buildVehicle(435, EVehicleKind.TRAILER, { model: -1, frontSize: 0.7, rearSize: 0.9 });

    expect(toHeight(place("wheel_rf_dummy", definition, HANDLING, trailer))).toBe(-0.4014);
    expect(toHeight(place("wheel_rb_dummy", definition, HANDLING, trailer))).toBe(-0.4014);
  });

  it("should set the two baggage trailers on their wheels as a car, and leave a trailer whose supports cannot be placed as its file has it", () => {
    const rear = { model: -1, frontSize: 0.7, rearSize: 0.9 };

    for (const id of [606, 607]) {
      expect(toHeight(place("wheel_rf_dummy", buildVehicle(id, EVehicleKind.TRAILER, rear)))).toBe(-0.3771);
      expect(toHeight(place("wheel_rb_dummy", buildVehicle(id, EVehicleKind.TRAILER, rear)))).toBe(round(-0.3771 + 0.1));
    }

    // No collision model, and then no frame of a rear left wheel.
    expect(toHeight(place("wheel_rf_dummy", buildVehicle(435, EVehicleKind.TRAILER), HANDLING, buildCar(null)))).toBe(-0.4);
    expect(toHeight(place("wheel_rf_dummy", buildVehicle(435, EVehicleKind.TRAILER), HANDLING, { ...buildCar(), frames: buildCar().frames.filter(frame => frame.name !== "wheel_lb_dummy") }))).toBe(-0.4);
    expect(toHeight(place("wheel_rf_dummy", buildVehicle(435, EVehicleKind.TRAILER), HANDLING, { ...buildCar(), frames: buildCar().frames.filter(frame => frame.name !== "wheel_lf_dummy") }))).toBe(-0.4);
  });

  it("should move a wheel of a plane by how much higher or lower its frame hangs than that of the front left wheel", () => {
    // The front left wheel is 0.4 below a nose leg 0.3 down: 0.7 below the origin. A rear wheel is 0.25 below a leg
    // 0.5 down: 0.75 below. The plane sets both 0.0271 below the height of the front one, in the space of the model,
    // so the rear wheel comes up by 0.05 in its own leg.
    const frames = [
      buildFrame("jet"),
      buildFrame("gear_n", 0, moveTo(0, 2, -0.3)),
      buildFrame("wheel_lf_dummy", 1, moveTo(0, 0, -0.4)),
      buildFrame("gear_r", 0, moveTo(1, -1, -0.5)),
      buildFrame("wheel_rb_dummy", 3, moveTo(0, 0, -0.25)),
    ];
    const jet = buildClump(frames, []);
    const plane = buildVehicle(519, EVehicleKind.PLANE);
    const [, , front, , rear] = frames;

    invariant(isDefined(front) && isDefined(rear), "the plane has its two wheel frames");

    expect(toHeight(toWheelMatrix(jet, front, plane, HANDLING))).toBe(-0.4271);
    expect(toHeight(toWheelMatrix(jet, rear, plane, HANDLING))).toBe(-0.2271);
    expect(toHeight(toWheelMatrix(jet, rear, buildVehicle(500), HANDLING))).toBe(-0.4271);

    // A plane without the frame of a front left wheel sets a wheel by its own frame.
    expect(toHeight(toWheelMatrix({ ...jet, frames: frames.map(frame => frame === front ? buildFrame("nose", 1) : frame) }, rear, plane, HANDLING))).toBe(-0.2771);
  });

  it("should leave a wheel at the height of its frame for a kind the game does not set on its wheels this way", () => {
    for (const kind of [EVehicleKind.BOAT, EVehicleKind.TRAIN, EVehicleKind.BIKE, EVehicleKind.BMX, EVehicleKind.FAKE_HELICOPTER, EVehicleKind.FAKE_PLANE]) {
      expect(toHeight(place("wheel_rf_dummy", buildVehicle(500, kind)))).toBe(-0.4);
    }
  });

  it("should leave a wheel at the height of its frame when the suspension gives no number", () => {
    expect(toHeight(place("wheel_rf_dummy", buildVehicle(411), { ...HANDLING, suspensionForce: 0 }))).toBe(-0.4);
    expect(toHeight(place("wheel_rf_dummy", buildVehicle(444, EVehicleKind.MONSTER_TRUCK), { ...HANDLING, suspensionUpperLimit: Number.NaN }))).toBe(-0.4);
  });

  it("should leave a wheel frame as the file has it when the definition gives no wheels", () => {
    expect(place("wheel_lf_dummy", buildVehicle(411, EVehicleKind.CAR, null))).toBe(FRAME);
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

  it("should draw a road wheel as the rear wheel of its side is drawn: turned round on the left, as large and as wide", () => {
    // A rear wheel of twice the front size is twice as large, and the handling flags make it a tenth wider.
    const large = buildVehicle(432, EVehicleKind.CAR, { model: -1, frontSize: 0.7, rearSize: 1.4 });
    const [left, , , , right] = listRoadWheels(tank, large, HANDLING);

    expect(toList(transformVector({ x: 1, y: 0, z: 1 }, left?.[1] ?? FRAME)).map(round)).toEqual([-2.2, 0, 2]);
    expect(toList(transformVector({ x: 1, y: 0, z: 1 }, right?.[1] ?? FRAME)).map(round)).toEqual([2.2, 0, 2]);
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
