import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IClump, ICollisionBounds, IFrame, IMatrix, IVehicleDefinition, IVehicleWheels } from "@satd/models";

import type { IVehicleHandling } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EVehicleKind, parseCollisionFile } from "@satd/models";

import { BAGGAGE_TRAILER_MODELS, COMBINE_MODEL, COMBINE_WHEEL_LIFT, COMBINE_WHEEL_SIZE, FRONT_WHEEL_FLAG, IDENTITY_MATRIX, KART_MODEL, KART_WHEEL_WIDTH, MODELED_WHEEL_SIZE, RC_BANDIT_MODEL, RC_BANDIT_RADIUS, REAR_WHEEL_FLAG, RHINO_MODEL, RHINO_ROAD_WHEELS, VEHICLE_LAYOUTS, WHEEL_WIDTHS } from "../consts/index.ts";
import { EAxis, ESuspension } from "../enums/index.ts";
import { findFrame, toFrameKey, toFrameMatrices } from "./frame.helper.ts";
import { multiplyMatrices, toRotationMatrix, toScaleMatrix, toTranslationMatrix } from "./matrix.helper.ts";



/**
 * @description
 * The name of the frame of the front left wheel, whose height the game takes for the wheels of a vehicle
 */
const FRONT_LEFT_WHEEL = "wheel_lf_dummy";

/**
 * @description
 * The name of the frame of the rear left wheel, which the game goes by with the front one for where a trailer rests
 */
const REAR_LEFT_WHEEL = "wheel_lb_dummy";

/**
 * @description
 * The name of the frame of the front right wheel
 */
const FRONT_RIGHT_WHEEL = "wheel_rf_dummy";

/**
 * @description
 * The name of the frame of the rear right wheel
 */
const REAR_RIGHT_WHEEL = "wheel_rb_dummy";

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
  return clump.frames[findFrame(clump, FRONT_LEFT_WHEEL)]?.matrix.position.z ?? null;
}

/**
 * @description
 * Find where the origin of a frame of a vehicle stands in the space of the model: its place in the frame above it,
 * carried up through the frames above that one. The game keeps the place of a vehicle in the root,
 * so the root counts only where the game reads the model before it makes a vehicle of it.
 *
 * @param clump - The model file of the vehicle
 * @param name - The key of the name of the frame
 * @param isRootCounted - Whether the matrix the file gives the root is gone through as well
 * @returns The place of the origin of the frame, or null for a model without a frame of that name
 */
export function findFramePlace(clump: IClump, name: string, isRootCounted: boolean): TNullable<IVector3> {
  const { frames } = clump;
  const matrices = toFrameMatrices(frames.map(frame => isNil(frame.parent) && !isRootCounted ? IDENTITY_MATRIX : frame.matrix), frames.map(frame => frame.parent));

  return matrices[findFrame(clump, name)]?.position ?? null;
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
 * Read the bounds of the collision model the model file of a vehicle carries
 *
 * @param clump - The model file of the vehicle
 * @returns The box and the sphere of the collision model, or null for a file that carries none that can be read
 */
export function readVehicleBounds(clump: IClump): TNullable<ICollisionBounds> {
  const [, models] = isDefined(clump.collision) ? parseCollisionFile(clump.collision) : [null, null];

  return models?.[0] ?? null;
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
  const bounds = readVehicleBounds(clump);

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
 * Find how much of the weight of a trailer its wheels carry, where the rest is on the supports it stands on
 * at the front of its collision box: the nearer the wheels are to the middle, the more is on them.
 * See "Wheels" in docs/models.md.
 *
 * @param clump - The model file of the trailer
 * @returns The share of the weight, from 0 to 1, or what is not a number for a file without the box or the wheel frames
 */
export function findWheelShare(clump: IClump): number {
  const find = (key: string): number => clump.frames[findFrame(clump, key)]?.matrix.position.y ?? Number.NaN;
  const support = Math.abs(readVehicleBounds(clump)?.max.y ?? Number.NaN);

  return support / (support + Math.abs(find(FRONT_LEFT_WHEEL) + find(REAR_LEFT_WHEEL)) / 2);
}

/**
 * @description
 * Find how high the game puts a wheel of a vehicle that was just made, in the parent of its wheel frame.
 * A car sets every wheel by the frame of its front left wheel: the upper limit of the suspension above that frame,
 * and then as far down as the suspension gives under the weight of the vehicle, which is all of its travel
 * but one part in four times its force. A rear wheel sits higher or lower by half of what it is larger or smaller.
 * A plane does the same in the space of the model, so a wheel whose frame hangs higher or lower than that
 * of the front left wheel is moved by as much. A monster truck sets all its wheels as a car sets its front ones,
 * and holds each to the top of its own travel. A trailer rests on its supports as well, which take the weight
 * off its wheels by how far the supports stand from the wheels, but for the two baggage trailers, which have none.
 * A wheel the suspension gives no number for stays at the height of its frame.
 * See "Wheels" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param frame - The wheel frame
 * @param definition - The definition of the vehicle, with its wheels
 * @param wheels - The wheels of the definition
 * @param handling - The line of the vehicle in the handling file
 * @returns The height of the wheel
 */
function findWheelRest(clump: IClump, frame: IFrame, definition: IVehicleDefinition, wheels: IVehicleWheels, handling: IVehicleHandling): number {
  const { suspension } = VEHICLE_LAYOUTS[definition.vehicleKind];
  const { suspensionForce: force, suspensionUpperLimit: upper, suspensionLowerLimit: lower } = handling;
  const { z } = frame.matrix.position;
  const name = toFrameKey(frame.name);
  const find = (key: string): TNullable<IVector3> => clump.frames[findFrame(clump, key)]?.matrix.position ?? null;
  const front = findWheelHeight(clump) ?? z;
  const lift = name.endsWith("f_dummy") ? 0 : (wheels.rearSize - wheels.frontSize) / 2;
  const settle = (share: number): number => upper - (upper - lower) * (1 - share / (4 * force));
  let rest = z;

  if (suspension === ESuspension.CAR || (suspension === ESuspension.TRAILER && BAGGAGE_TRAILER_MODELS.has(definition.id))) {
    rest = front + settle(1) + lift;
  }
  else if (suspension === ESuspension.PLANE) {
    const lead = findFramePlace(clump, FRONT_LEFT_WHEEL, true);
    const own = findFramePlace(clump, name, true);

    rest = z + (isDefined(lead) && isDefined(own) ? lead.z - own.z : 0) + settle(1) + lift;
  }
  else if (suspension === ESuspension.MONSTER_TRUCK) {
    rest = Math.min(front + settle(1), (find(name.replace("m_dummy", "b_dummy"))?.z ?? z) + upper);
  }
  else if (suspension === ESuspension.TRAILER) {
    rest = front + settle(findWheelShare(clump));
  }

  return Number.isFinite(rest) ? rest : z;
}

/**
 * @description
 * Give the matrix the game places a wheel of a vehicle by, in the parent of its wheel frame. The matrix of the frame
 * itself is not used beyond its position. A wheel is scaled, turned half a turn about z on the left side,
 * which is how one atomic serves both sides, and put at the x and the y of its frame, at the height the suspension
 * of its kind gives.
 * With the wheel of the vehicle's own file, a front wheel keeps its size, a rear one is as many times larger
 * as the rear size is the front one, and both are as many times wider as the front size is 0.7.
 * With a wheel model of its own, a wheel has the size of its definition. The handling flags make a wheel narrower
 * or wider, but for a monster truck and a quad bike, whose wheels keep their width. The Kart and the middle wheels
 * of the Combine Harvester have rules of their own. A wheel does not steer, spin or lean: the vehicle was just made.
 * See "Wheels" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param frame - The wheel frame, whose name says on which side and at which end of the vehicle it is
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file
 * @returns Where the wheel is in the parent of its frame, or the matrix of the frame when the definition
 * of the vehicle gives no wheels
 */
export function toWheelMatrix(clump: IClump, frame: IFrame, definition: IVehicleDefinition, handling: IVehicleHandling): IMatrix {
  const { wheels, vehicleKind, id } = definition;
  const name = toFrameKey(frame.name);

  if (isNil(wheels)) {
    return frame.matrix;
  }

  const { x, y } = frame.matrix.position;
  const { frontSize, rearSize } = wheels;
  const isRear = !name.endsWith("f_dummy");
  const isOwn = wheels.model === -1;
  const isCombineMiddle = id === COMBINE_MODEL && name.endsWith("m_dummy");
  const size = isCombineMiddle ? COMBINE_WHEEL_SIZE / frontSize : isOwn ? (isRear ? rearSize / frontSize : 1) : (isRear ? rearSize : frontSize);
  const widths = WHEEL_WIDTHS.filter((_, index) => (handling.handlingFlags & ((isRear ? REAR_WHEEL_FLAG : FRONT_WHEEL_FLAG) << index)) !== 0);
  const keepsWidth = vehicleKind === EVehicleKind.MONSTER_TRUCK || vehicleKind === EVehicleKind.QUAD;
  const width = (keepsWidth ? 1 : (isOwn ? frontSize / MODELED_WHEEL_SIZE : 1) * (widths[0] ?? 1)) * (id === KART_MODEL ? KART_WHEEL_WIDTH : 1);
  const height = findWheelRest(clump, frame, definition, wheels, handling) + (isCombineMiddle ? (COMBINE_WHEEL_SIZE - rearSize) * COMBINE_WHEEL_LIFT : 0);
  const turn = name.startsWith("wheel_l") ? toRotationMatrix(EAxis.Z, 180) : IDENTITY_MATRIX;

  return multiplyMatrices(multiplyMatrices(toScaleMatrix({ x: size * width, y: size, z: size }), turn), toTranslationMatrix({ x, y, z: height }));
}

/**
 * @description
 * List the road wheels the game draws on each side of the Rhino after everything else of it that is not held back:
 * four a side, a fifth of the way from the front wheel to the rear one apart, each drawn as the rear wheel
 * of its side is, moved to its own place. A road wheel hangs where the suspension of the tank has it at rest:
 * as far down the travel of a wheel, half its size included, as the travel alone is of that.
 * No other model has road wheels.
 * See "Wheels" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param definition - The definition of the vehicle
 * @param handling - The line of the vehicle in the handling file
 * @returns Each road wheel as the rear wheel frame it is drawn by, and where it is in the parent of that frame.
 * None for another model, or when the tank lacks its wheels or a wheel frame of a side.
 */
export function listRoadWheels(clump: IClump, definition: IVehicleDefinition, handling: IVehicleHandling): ReadonlyArray<readonly [IFrame, IMatrix]> {
  const { wheels } = definition;

  if (definition.id !== RHINO_MODEL || isNil(wheels)) {
    return [];
  }

  const { suspensionUpperLimit: upper, suspensionLowerLimit: lower } = handling;
  const share = Math.max(0, (upper - lower) / (upper - lower + wheels.frontSize / 2));
  const find = (name: string): TNullable<IFrame> => clump.frames[findFrame(clump, name)] ?? null;

  return [[FRONT_LEFT_WHEEL, REAR_LEFT_WHEEL], [FRONT_RIGHT_WHEEL, REAR_RIGHT_WHEEL]].flatMap(([frontName = "", rearName = ""]) => {
    const front = find(frontName);
    const rear = find(rearName);

    if (isNil(front) || isNil(rear)) {
      return [];
    }

    const drawn = toWheelMatrix(clump, rear, definition, handling);
    const from = front.matrix.position;
    const to = rear.matrix.position;

    return Array.from({ length: RHINO_ROAD_WHEELS }, (_, index): readonly [IFrame, IMatrix] => {
      const along = (index + 1) / (RHINO_ROAD_WHEELS + 1);
      const between = (first: number, second: number): number => first * (1 - along) + second * along;
      const drop = between(upper - lower + wheels.frontSize / 2, upper - lower + wheels.rearSize / 2) * share;

      return [rear, { ...drawn, position: { x: between(from.x, to.x), y: between(from.y, to.y), z: between(from.z, to.z) + upper - drop } }];
    });
  });
}
