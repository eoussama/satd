import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IClump, IMatrix, IVehicleDefinition } from "@satd/models";

import type { IVehicleHandling } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EVehicleKind, parseCollisionFile } from "@satd/models";

import { COMBINE_MODEL, COMBINE_WHEEL_LIFT, COMBINE_WHEEL_SIZE, FRONT_WHEEL_FLAG, IDENTITY_MATRIX, KART_MODEL, KART_WHEEL_WIDTH, MODELED_WHEEL_SIZE, RC_BANDIT_MODEL, RC_BANDIT_RADIUS, REAR_WHEEL_FLAG, VEHICLE_LAYOUTS, WHEEL_WIDTHS } from "../consts/index.ts";
import { EAxis, ESuspension } from "../enums/index.ts";
import { toFrameMatrices } from "./frame.helper.ts";
import { multiplyMatrices, toRotationMatrix, toScaleMatrix, toTranslationMatrix } from "./matrix.helper.ts";



/**
 * @description
 * The name of the frame of the front left wheel, whose height the game takes for the wheels of a vehicle
 */
const FRONT_LEFT_WHEEL = "wheel_lf_dummy";

/**
 * @description
 * The name of the frame of the front wheel of a bike, by which the game sets a bike on its wheels
 */
const BIKE_FRONT_WHEEL = "wheel_front";

/**
 * @description
 * Find how high the frame of the front left wheel of a vehicle is in its parent, which the game takes
 * for the height of every wheel
 *
 * @param clump - The model file of the vehicle
 * @returns The height, or null for a model without that frame
 */
export function findWheelHeight(clump: IClump): TNullable<number> {
  return clump.frames.find(frame => frame.name === FRONT_LEFT_WHEEL)?.matrix.position.z ?? null;
}

/**
 * @description
 * Find where the origin of a frame of a vehicle stands in the space of the model: its place in the frame above it,
 * carried up through the frames above that one. The game keeps the place of a vehicle in the root,
 * so the root counts only where the game reads the model before it makes a vehicle of it.
 *
 * @param clump - The model file of the vehicle
 * @param name - The name of the frame
 * @param isRootCounted - Whether the matrix the file gives the root is gone through as well
 * @returns The place of the origin of the frame, or null for a model without a frame of that name
 */
function findFramePlace(clump: IClump, name: string, isRootCounted: boolean): TNullable<IVector3> {
  const { frames } = clump;
  const matrices = toFrameMatrices(frames.map(frame => isNil(frame.parent) && !isRootCounted ? IDENTITY_MATRIX : frame.matrix), frames.map(frame => frame.parent));

  return matrices[frames.findIndex(frame => frame.name === name)]?.position ?? null;
}

/**
 * @description
 * Find how low the game lowers the bottom of the collision box of a vehicle to when it sets one on its wheels.
 * For a car, a plane, a trailer and a bike it is where a front wheel reaches with the suspension at its lower limit:
 * the height of the frame of the wheel, the lower limit, and half the size of the wheel below that.
 * The frame is that of the front left wheel, in its parent for a car and a trailer and in the space of the model
 * for a plane, and that of the front wheel of a bike in the space of the model.
 * A monster truck goes by how far its body stands above the middle of a wheel at rest.
 * See "The collision sphere of a vehicle" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file
 * @returns The height the bottom of the box is lowered to if it lies above it, or null when the handling line,
 * the wheels of the definition or the frame of the wheel is not there, or the kind is not set on wheels
 */
function findBoxFloor(clump: IClump, definition: IVehicleDefinition, handling: TNullable<IVehicleHandling>): TNullable<number> {
  const { wheels, vehicleKind } = definition;
  const { suspension } = VEHICLE_LAYOUTS[vehicleKind];

  if (isNil(handling) || isNil(wheels) || suspension === ESuspension.NONE) {
    return null;
  }

  const { suspensionForce: force, suspensionUpperLimit: upper, suspensionLowerLimit: lower } = handling;
  const height = suspension === ESuspension.BIKE
    ? findFramePlace(clump, BIKE_FRONT_WHEEL, false)?.z
    : suspension === ESuspension.PLANE ? findFramePlace(clump, FRONT_LEFT_WHEEL, true)?.z : findWheelHeight(clump);

  if (isNil(height)) {
    return null;
  }

  return suspension === ESuspension.MONSTER_TRUCK
    ? (1 - 1 / (4 * force)) * (upper - lower) - (height + upper)
    : height + lower - wheels.frontSize / 2;
}

/**
 * @description
 * Find how far a corner of a box lies from the origin
 *
 * @param corner - The corner
 * @returns Its distance from the origin
 */
function toLength(corner: IVector3): number {
  return Math.hypot(corner.x, corner.y, corner.z);
}

/**
 * @description
 * Find the radius of the collision sphere of a vehicle as the game has it once it has made a vehicle of the model,
 * which is the radius the client goes by. The sphere is that of the collision model the model file carries.
 * When the game sets a vehicle on its wheels, it lowers the bottom of the collision box to hold the wheels,
 * by the rule of the kind, and grows the sphere to reach the far corners of the box, counted from the origin
 * of the model. A boat and a train are not set on wheels and keep the radius of their files.
 * The RC Bandit has a radius of 2 whatever its file says. A model with no collision data has a radius of 0.
 * See "The collision sphere of a vehicle" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file, or null when it was not handed in.
 * The box is then not lowered for the wheels.
 * @returns The radius of the sphere
 */
export function findVehicleRadius(clump: IClump, definition: IVehicleDefinition, handling: TNullable<IVehicleHandling>): number {
  const [, models] = isDefined(clump.collision) ? parseCollisionFile(clump.collision) : [null, null];
  const bounds = models?.[0];

  if (definition.id === RC_BANDIT_MODEL) {
    return RC_BANDIT_RADIUS;
  }

  if (isNil(bounds) || VEHICLE_LAYOUTS[definition.vehicleKind].suspension === ESuspension.NONE) {
    return bounds?.radius ?? 0;
  }

  const floor = findBoxFloor(clump, definition, handling);
  const bottom = isDefined(floor) && floor < bounds.min.z ? floor : bounds.min.z;

  return Math.max(bounds.radius, toLength({ ...bounds.min, z: bottom }), toLength(bounds.max));
}

/**
 * @description
 * Give the matrix the game places a wheel of a vehicle by, in the parent of its wheel frame. The matrix of the frame
 * itself is not used beyond its position. A wheel is scaled, turned half a turn about z on the left side,
 * which is how one atomic serves both sides, and put at the x and the y of its frame, at a height the suspension gives.
 * With the wheel of the vehicle's own file, a front wheel keeps its size, a rear one is as many times larger
 * as the rear size is the front one, and both are as many times wider as the front size is 0.7.
 * With a wheel model of its own, a wheel has the size of its definition. The handling flags make a wheel narrower
 * or wider, but for a monster truck and a quad bike, whose wheels keep their width. The Kart and the middle wheels
 * of the Combine Harvester have rules of their own. A wheel does not steer, spin or lean: the vehicle was just made.
 * A monster truck and a trailer work the height of a wheel out by rules of their own, which are not followed:
 * their wheels keep the height of their frames.
 * See "Wheels" in docs/models.md.
 *
 * @param frame - Where the wheel frame is in its parent, as the model file has it
 * @param name - The name of the wheel frame, which says on which side and at which end of the vehicle it is
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file
 * @param frontHeight - How high the frame of the front left wheel is, or null for a model without one
 * @returns Where the wheel is in the parent of its frame, or the matrix of the frame when the definition
 * of the vehicle gives no wheels
 */
export function toWheelMatrix(frame: IMatrix, name: string, definition: IVehicleDefinition, handling: IVehicleHandling, frontHeight: TNullable<number>): IMatrix {
  const { wheels, vehicleKind, id } = definition;

  if (isNil(wheels)) {
    return frame;
  }

  const { x, y, z } = frame.position;
  const { frontSize, rearSize } = wheels;
  const isRear = !name.endsWith("f_dummy");
  const isOwn = wheels.model === -1;
  const isCombineMiddle = id === COMBINE_MODEL && name.endsWith("m_dummy");
  const size = isCombineMiddle ? COMBINE_WHEEL_SIZE / frontSize : isOwn ? (isRear ? rearSize / frontSize : 1) : (isRear ? rearSize : frontSize);
  const widths = WHEEL_WIDTHS.filter((_, index) => (handling.handlingFlags & ((isRear ? REAR_WHEEL_FLAG : FRONT_WHEEL_FLAG) << index)) !== 0);
  const keepsWidth = vehicleKind === EVehicleKind.MONSTER_TRUCK || vehicleKind === EVehicleKind.QUAD;
  const width = (keepsWidth ? 1 : (isOwn ? frontSize / MODELED_WHEEL_SIZE : 1) * (widths[0] ?? 1)) * (id === KART_MODEL ? KART_WHEEL_WIDTH : 1);
  const { suspensionForce: force, suspensionUpperLimit: upper, suspensionLowerLimit: lower } = handling;
  const sprung = (frontHeight ?? z) + upper - (upper - lower) * (1 - 1 / (4 * force)) + (isRear ? (rearSize - frontSize) / 2 : 0);
  const { suspension } = VEHICLE_LAYOUTS[vehicleKind];
  const rest = (suspension === ESuspension.CAR || suspension === ESuspension.PLANE) && Number.isFinite(sprung) ? sprung : z;
  const height = rest + (isCombineMiddle ? (COMBINE_WHEEL_SIZE - rearSize) * COMBINE_WHEEL_LIFT : 0);
  const turn = name.startsWith("wheel_l") ? toRotationMatrix(EAxis.Z, 180) : IDENTITY_MATRIX;

  return multiplyMatrices(multiplyMatrices(toScaleMatrix({ x: size * width, y: size, z: size }), turn), toTranslationMatrix({ x, y, z: height }));
}
