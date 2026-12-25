import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IClump, IMatrix, IVehicleDefinition, IVehicleWheels, TVehicleKind } from "@satd/models";

import type { TAxis } from "../enums/index.ts";
import type { IVehicleHandling } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EVehicleKind } from "@satd/models";

import { AXLE_PARTS_BY_KIND, AXLE_PARTS_BY_MODEL, BAGGAGE_TRAILER_MODELS, SUPPORT_FORCE, SWINGING_CHASSIS_FLAG, TURNED_PARTS_BY_KIND, TURNED_PARTS_BY_MODEL, VEHICLE_LAYOUTS, WHEEL_ARMS } from "../consts/index.ts";
import { EAxis } from "../enums/index.ts";
import { findFrame } from "./frame.helper.ts";
import { toRotationMatrix, toTranslationMatrix } from "./matrix.helper.ts";
import { findFramePlace, findWheelShare, readVehicleBounds, toWheelMatrix } from "./wheel.helper.ts";



/**
 * @description
 * A frame the game moves, by the key of its name, with where the game puts it in the frame above it
 */
type TMovedFrame = readonly [string, IMatrix];

/**
 * @description
 * How many degrees a radian is
 */
const DEGREES = 180 / Math.PI;

/**
 * @description
 * The name of the frame of the front left wheel of what is built on a car
 */
const FRONT_LEFT_WHEEL = "wheel_lf_dummy";

/**
 * @description
 * The name of the frame of the rear left wheel of what is built on a car
 */
const REAR_LEFT_WHEEL = "wheel_lb_dummy";

/**
 * @description
 * The kinds of vehicle the game moves the parts of as it does those of a car. A helicopter and a plane have wheels too,
 * but nothing of theirs follows the wheels.
 */
const ROLLING_KINDS: ReadonlySet<TVehicleKind> = new Set([EVehicleKind.CAR, EVehicleKind.MONSTER_TRUCK, EVehicleKind.QUAD, EVehicleKind.TRAILER]);

/**
 * @description
 * Turn a frame about one axis, in the place of whatever turn its file gives it. It stays where it is.
 *
 * @param clump - The model file of the vehicle
 * @param name - The name of the frame
 * @param axis - The axis
 * @param degrees - The angle of the turn, in degrees
 * @returns The frame with its turn, or nothing for a model without the frame
 */
function turnFrame(clump: IClump, name: string, axis: TAxis, degrees: number): ReadonlyArray<TMovedFrame> {
  const frame = clump.frames[findFrame(clump, name)];

  return isDefined(frame) ? [[name, { ...toRotationMatrix(axis, degrees), position: frame.matrix.position }]] : [];
}

/**
 * @description
 * Find where a wheel of what is built on a car hangs in its file, and how much higher the game puts it
 *
 * @param clump - The model file of the vehicle
 * @param name - The name of the frame of the wheel
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file
 * @returns The place of the frame in its parent with the rise, which is below 0 for a wheel that is lowered,
 * or null for a model without the frame
 */
function findRise(clump: IClump, name: string, definition: IVehicleDefinition, handling: IVehicleHandling): TNullable<readonly [IVector3, number]> {
  const frame = clump.frames[findFrame(clump, name)];

  return isDefined(frame) ? [frame.matrix.position, toWheelMatrix(clump, frame, definition, handling).position.z - frame.matrix.position.z] : null;
}

/**
 * @description
 * Move the parts of what is built on a car that follow its wheels: what reaches to an axle is turned about x to point
 * to it, an arm that holds one wheel is bent up or down along its length, and the two arms of a quad bike are turned
 * about y. Nothing else of the turn or the place of an arm changes.
 *
 * @param clump - The model file of the vehicle
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file
 * @returns The frames that follow the wheels
 */
function listWheelParts(clump: IClump, definition: IVehicleDefinition, handling: IVehicleHandling): ReadonlyArray<TMovedFrame> {
  const { id, vehicleKind } = definition;
  const front = findRise(clump, FRONT_LEFT_WHEEL, definition, handling);
  const axles = [...AXLE_PARTS_BY_KIND[vehicleKind] ?? [], ...AXLE_PARTS_BY_MODEL.get(id) ?? []].flatMap(({ name, isFront }) => {
    const part = clump.frames[findFrame(clump, name)]?.matrix.position;
    const wheel = isFront ? front : findRise(clump, REAR_LEFT_WHEEL, definition, handling);

    return isDefined(part) && isDefined(wheel) ? turnFrame(clump, name, EAxis.X, (isFront ? 180 : 0) - Math.atan2(wheel[1], part.y - wheel[0].y) * DEGREES) : [];
  });
  const arms = (WHEEL_ARMS.get(id) ?? []).flatMap(({ name, wheel, axis }): ReadonlyArray<TMovedFrame> => {
    const matrix = clump.frames[findFrame(clump, name)]?.matrix;
    const held = findRise(clump, wheel, definition, handling);

    if (isNil(matrix) || isNil(held)) {
      return [];
    }

    const [{ x, y }, rise] = held;

    return [[name, axis === EAxis.X
      ? { ...matrix, right: { ...matrix.right, z: rise / (x - matrix.position.x) } }
      : { ...matrix, up: { ...matrix.up, z: rise / (y - matrix.position.y) } }]];
  });
  const lean = vehicleKind === EVehicleKind.QUAD && isDefined(front) ? Math.atan2(front[1], Math.abs(front[0].x)) * DEGREES : null;

  return [...axles, ...arms, ...isNil(lean) ? [] : [...turnFrame(clump, "suspension_lf", EAxis.Y, lean), ...turnFrame(clump, "suspension_rf", EAxis.Y, -lean)]];
}

/**
 * @description
 * Lower the supports of a trailer to where they rest on the ground, as far as the share of the weight they carry
 * lets them give. They are no higher than the file has them, and lose the turn their file gives them.
 * The two baggage trailers have none.
 *
 * @param clump - The model file of the trailer
 * @param definition - The definition of the trailer
 * @param wheels - The wheels of the definition
 * @param handling - The line of the trailer in the handling file
 * @returns The frame of the supports, or nothing for a trailer without them
 */
function listSupports(clump: IClump, definition: IVehicleDefinition, wheels: IVehicleWheels, handling: IVehicleHandling): ReadonlyArray<TMovedFrame> {
  const name = "misc_a";
  const place = clump.frames[findFrame(clump, name)]?.matrix.position;
  const start = findFramePlace(clump, name, false);
  const top = readVehicleBounds(clump)?.max;
  const front = findRise(clump, FRONT_LEFT_WHEEL, definition, handling);

  if (definition.vehicleKind !== EVehicleKind.TRAILER || BAGGAGE_TRAILER_MODELS.has(definition.id) || isNil(place) || isNil(start) || isNil(top) || isNil(front)) {
    return [];
  }

  const height = wheels.frontSize / 2 - front[0].z - front[1];
  const foot = top.z - (top.z + height) / (1 - (1 - findWheelShare(clump)) / (2 * SUPPORT_FORCE));
  const along = place.y / top.y;

  return [[name, toTranslationMatrix({ ...place, z: Math.min(along * foot - (1 - along) * height, start.z) })]];
}

/**
 * @description
 * Pose a bike or a bicycle by its suspension, upright and with its handlebars straight. Both wheels of a bike hang as low
 * as the suspension gives under its weight: the front one slides down along the fork, with its mudguard,
 * and the rear one swings down with its arm. The wheels of a bicycle stay on its frame, and the frame is lowered
 * and tipped by as much in their place.
 *
 * @param clump - The model file of the bike
 * @param definition - The definition of the bike
 * @param wheels - The wheels of the definition, whose model stands for the angle of the fork, in degrees
 * @param handling - The line of the bike in the handling file
 * @returns The frames of the bike that are moved, or nothing for a file without a fork and two wheels
 */
function poseBike(clump: IClump, definition: IVehicleDefinition, wheels: IVehicleWheels, handling: IVehicleHandling): ReadonlyArray<TMovedFrame> {
  const { suspensionForce: force, suspensionUpperLimit: upper, suspensionLowerLimit: lower } = handling;
  const front = findFramePlace(clump, "wheel_front", false);
  const rear = findFramePlace(clump, "wheel_rear", false);
  const fork = findFramePlace(clump, "forks_front", false);
  const wheel = clump.frames[findFrame(clump, "wheel_front")]?.matrix.position;
  const chassis = clump.frames[findFrame(clump, "chassis_dummy")]?.matrix.position;

  if (isNil(front) || isNil(rear) || isNil(fork) || isNil(wheel) || isNil(chassis)) {
    return [];
  }

  const rise = upper - (upper - lower) * (1 - 1 / (4 * force));
  const rearRise = front.z + rise + (wheels.rearSize - wheels.frontSize) / 2 - rear.z;

  if (definition.vehicleKind === EVehicleKind.BMX) {
    const length = front.y - rear.y;
    const share = front.y / length;

    return [["chassis_dummy", { ...toRotationMatrix(EAxis.X, Math.atan2(rise - rearRise, length) * DEGREES), position: { ...chassis, z: share * rearRise + (1 - share) * rise } }]];
  }

  const swing = findFramePlace(clump, "forks_rear", false);
  const mudguard = clump.frames[findFrame(clump, "mudguard")]?.matrix;
  const place = { x: wheel.x, y: front.y - fork.y - rise * Math.tan(wheels.model / DEGREES), z: front.z + rise - fork.z };

  return [
    ["chassis_dummy", toTranslationMatrix({ ...chassis, z: 0 })],
    ["wheel_front", toTranslationMatrix(place)],
    ...isDefined(mudguard) ? [["mudguard", { ...mudguard, position: place }] as const] : [],
    ...isDefined(swing) ? turnFrame(clump, "forks_rear", EAxis.X, -Math.asin(rearRise / Math.hypot(rear.y - swing.y, rear.z - swing.z)) * DEGREES) : [],
  ];
}

/**
 * @description
 * Tell whether every number of a matrix is one, so that a file or a handling line that is not whole
 * leaves a part where the file has it
 *
 * @param matrix - The matrix
 * @returns True if a part can be placed by the matrix, false otherwise
 */
function isWhole(matrix: IMatrix): boolean {
  return [matrix.right, matrix.up, matrix.at, matrix.position].every(({ x, y, z }) => Number.isFinite(x + y + z));
}

/**
 * @description
 * Find where the game puts the frames of a vehicle it moves itself, just before it draws one that was made an instant ago:
 * the wheels, where the suspension has them under the weight of the vehicle, what holds the wheels, the poses of a bike,
 * and the parts that turn while a vehicle is used, such as rotors, guns and hoists, each as it is at first.
 * The game puts a turn of its own in the place of the one the file gives such a part, so the turn of the file is lost.
 * What needs the handling line stays as the file has it without one.
 * Four things are left out, all of which go by how long the game's last step took: the fans and belts of three cars
 * that never stop, the mixer of the cement truck, which has turned by half a degree, and the skirt of the Vortex
 * and the chassis of the Combine Harvester, which have only begun to lean.
 * See "Wheels" and "What the game moves before it draws" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file, or null when it was not handed in
 * @returns Where each of these frames is in the frame above it, by the key of its name
 */
export function findStance(clump: IClump, definition: IVehicleDefinition, handling: TNullable<IVehicleHandling>): ReadonlyMap<string, IMatrix> {
  const { id, vehicleKind, wheels } = definition;
  const turned = [...TURNED_PARTS_BY_KIND[vehicleKind] ?? [], ...TURNED_PARTS_BY_MODEL.get(id) ?? []].flatMap(({ name, axis, degrees }) => turnFrame(clump, name, axis, degrees));

  if (isNil(handling) || isNil(wheels)) {
    return new Map(turned);
  }

  const isBike = vehicleKind === EVehicleKind.BIKE || vehicleKind === EVehicleKind.BMX;
  const placed = VEHICLE_LAYOUTS[vehicleKind].placed.flatMap((name): ReadonlyArray<TMovedFrame> => {
    const frame = clump.frames[findFrame(clump, name)];

    return isDefined(frame) ? [[name, toWheelMatrix(clump, frame, definition, handling)]] : [];
  });
  const swinging = ROLLING_KINDS.has(vehicleKind) && (handling.handlingFlags & SWINGING_CHASSIS_FLAG) !== 0 ? turnFrame(clump, "chassis", EAxis.Z, 0) : [];
  const moved = [...placed, ...swinging, ...listWheelParts(clump, definition, handling), ...listSupports(clump, definition, wheels, handling), ...isBike ? poseBike(clump, definition, wheels, handling) : []];

  return new Map([...turned, ...moved].filter(([, matrix]) => isWhole(matrix)));
}
