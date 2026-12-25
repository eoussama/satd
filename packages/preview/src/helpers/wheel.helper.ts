import type { TNullable } from "@eoussama/core";
import type { IVector3 } from "@satd/model";
import type { IClump, ICollisionBounds, IFrame, IMatrix, IVehicleDefinition } from "@satd/models";

import type { IVehicleHandling } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { parseCollisionFile } from "@satd/models";

import { IDENTITY_MATRIX, MODELED_WHEEL_SIZE, RC_BANDIT_MODEL, RC_BANDIT_RADIUS, REAR_WHEEL_FLAG, RHINO_MODEL, RHINO_ROAD_WHEELS, VEHICLE_LAYOUTS, WHEEL_WIDTHS } from "../consts/index.ts";
import { EAxis, ESuspension } from "../enums/index.ts";
import { findFrame, toFrameMatrices } from "./frame.helper.ts";
import { multiplyMatrices, toRotationMatrix, toScaleMatrix } from "./matrix.helper.ts";



/**
 * @description
 * The name of the frame of the front left wheel, by whose height the game sets a vehicle on its wheels
 */
const FRONT_LEFT_WHEEL = "wheel_lf_dummy";

/**
 * @description
 * The name of the frame of the rear left wheel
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
 * Find how high the frame of the front left wheel of a vehicle is in its parent, by which the game sets it on its wheels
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
 * List the road wheels the game draws on each side of the Rhino after everything else of it that is not held back:
 * four a side, a fifth of the way from the front wheel to the rear one apart, each with the rear wheel of its side.
 * They are the only wheels a preview shows where the game puts them. For each, the game moves the frame of the rear wheel
 * and works out anew where that stands in the world, where it draws every other wheel as the file has it.
 * So a road wheel alone has the size and the width of the definition: as many times larger as the rear size
 * is the front one and as many times wider as the front size is 0.7, or the rear size itself with a wheel model
 * of its own, and narrower or wider by the handling flags. On the left side it is turned half a turn about z.
 * It hangs where the suspension of the tank has it at rest: as far down the travel of a wheel, half its size included,
 * as the travel alone is of that.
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

  const { suspensionUpperLimit: upper, suspensionLowerLimit: lower, handlingFlags } = handling;
  const { frontSize, rearSize } = wheels;
  const isOwn = wheels.model === -1;
  const size = isOwn ? rearSize / frontSize : rearSize;
  const width = (isOwn ? frontSize / MODELED_WHEEL_SIZE : 1) * (WHEEL_WIDTHS.find((_, index) => (handlingFlags & (REAR_WHEEL_FLAG << index)) !== 0) ?? 1);
  const shape = toScaleMatrix({ x: size * width, y: size, z: size });
  const share = Math.max(0, (upper - lower) / (upper - lower + frontSize / 2));
  const find = (name: string): TNullable<IFrame> => clump.frames[findFrame(clump, name)] ?? null;

  return [[FRONT_LEFT_WHEEL, REAR_LEFT_WHEEL], [FRONT_RIGHT_WHEEL, REAR_RIGHT_WHEEL]].flatMap(([frontName = "", rearName = ""]) => {
    const front = find(frontName);
    const rear = find(rearName);

    if (isNil(front) || isNil(rear)) {
      return [];
    }

    const from = front.matrix.position;
    const to = rear.matrix.position;
    const drawn = rearName === REAR_LEFT_WHEEL ? multiplyMatrices(shape, toRotationMatrix(EAxis.Z, 180)) : shape;

    return Array.from({ length: RHINO_ROAD_WHEELS }, (_, index): readonly [IFrame, IMatrix] => {
      const along = (index + 1) / (RHINO_ROAD_WHEELS + 1);
      const between = (first: number, second: number): number => first * (1 - along) + second * along;
      const drop = between(upper - lower + frontSize / 2, upper - lower + rearSize / 2) * share;

      return [rear, { ...drawn, position: { x: between(from.x, to.x), y: between(from.y, to.y), z: between(from.z, to.z) + upper - drop } }];
    });
  });
}
