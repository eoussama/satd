import type { IPreview, IVector3 } from "@satd/model";
import type { IClump, IFrame, IGeometry, IMatrix, IVehicleDefinition, TVehicleKind } from "@satd/models";

import type { IGameState, IPreviewIssue, IPreviewSource, IPreviewSubject, IScenePart, ISceneParts, IVehicleLayout } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EAtomicFlag, EGeometryFlag, EModelKind, EVehicleKind } from "@satd/models";
import { CHANNEL_MAX } from "@satd/raster";

import { BOOT_TOP_SHARE, CAMERA_POSITION, DEFAULT_GAME_STATE, DOOR_TOP_SHARE, DOUBLE_REAR_WHEELS_FLAG, DOUBLE_WHEEL_OFFSET, EXTRA_FRAMES, FAR_SIDE_SHARE, FAR_SIDE_SQUARED, HIDDEN_WHEELS, HIGH_BOOT_FLAG, IDENTITY_MATRIX, LARGE_FAR_SIDE_SQUARED, LARGE_LOW_DETAIL_SQUARED, LOW_DETAIL_SQUARED, REFLECTION_LIMIT_SQUARED, STILL_FRAMES, TURNING_FRAMES, VAN_FLAG, VEHICLE_LAYOUTS, WINDSCREEN_KEY } from "../consts/index.ts";
import { EPartFlag, EPreviewProblem, ESuspension } from "../enums/index.ts";
import { findFrame, toFrameKey, toFrameMatrices } from "./frame.helper.ts";
import { measureLight } from "./light.helper.ts";
import { multiplyMatrices, toTranslationMatrix } from "./matrix.helper.ts";
import { findPaint, listVehicleColors, toVehicleMaterial } from "./paint.helper.ts";
import { listMissingTextures } from "./part.helper.ts";
import { placeVehicle, toPlacement } from "./place.helper.ts";
import { toReflection } from "./reflection.helper.ts";
import { findVehicleRadius, listRoadWheels } from "./wheel.helper.ts";



/**
 * @description
 * What marks the name of the frame of the damaged version of a part
 */
const DAMAGED_MARK = "_dam";

/**
 * @description
 * What marks the name of the frame of the low detail body
 */
const LOW_DETAIL_MARK = "_vlo";

/**
 * @description
 * How the name of a frame starts when its atomic is held back like glass, whatever its materials
 */
const WINDSCREEN_PREFIX = "windscreen";

/**
 * @description
 * The kinds of vehicle the game draws its parts of out to 212 units: a plane and a train
 */
const LARGE_KINDS: ReadonlySet<TVehicleKind> = new Set([EVehicleKind.PLANE, EVehicleKind.FAKE_PLANE, EVehicleKind.TRAIN]);

/**
 * @description
 * The kinds of vehicle the game draws by its routines for a plane, which leave out what faces away from further off
 */
const PLANE_KINDS: ReadonlySet<TVehicleKind> = new Set([EVehicleKind.PLANE, EVehicleKind.FAKE_PLANE]);

/**
 * @description
 * The kinds of vehicle whose atomics the game goes by the name of the frame for, beside their materials,
 * when it decides which to hold back: all but a plane, a train and a boat
 */
const NAMED_GLASS_KINDS: ReadonlySet<TVehicleKind> = new Set([EVehicleKind.CAR, EVehicleKind.MONSTER_TRUCK, EVehicleKind.QUAD, EVehicleKind.HELICOPTER, EVehicleKind.FAKE_HELICOPTER, EVehicleKind.BIKE, EVehicleKind.BMX, EVehicleKind.TRAILER]);

/**
 * @description
 * The name of the frame of the front left wheel, which gets no second wheel on a vehicle with double rear wheels
 */
const FRONT_LEFT_WHEEL = "wheel_lf_dummy";

/**
 * @description
 * An atomic of a vehicle the game has built
 */
interface IVehicleAtomic {

  /**
   * @description
   * Its geometry
   */
  readonly geometry: IGeometry;

  /**
   * @description
   * Where it stands in the world
   */
  readonly matrix: IMatrix;

  /**
   * @description
   * The name of the frame its file put it on, which says what it is
   */
  readonly name: string;

  /**
   * @description
   * The key of the name of the frame it hangs on once the game has built the vehicle, which says what part it belongs to
   */
  readonly part: string;

  /**
   * @description
   * Whether it is a wheel or a copy of one, which is drawn at any distance and never held back
   */
  readonly isWheel: boolean;
}

/**
 * @description
 * List the frames above a frame, from its parent up to the root
 *
 * @param clump - The clump
 * @param frame - The place of the frame among the frames
 * @returns The places of the frames above it. A parent that does not come before its child ends the list.
 */
function listAncestors(clump: IClump, frame: number): ReadonlyArray<number> {
  const above: Array<number> = [];
  let parent = clump.frames[frame]?.parent;

  while (isDefined(parent) && parent < (above.at(-1) ?? frame)) {
    above.push(parent);
    parent = clump.frames[parent]?.parent;
  }

  return above;
}

/**
 * @description
 * Find the atomic the game copies from a frame: the one on the frame itself, or on the first frame below it
 * that has one. The engine keeps the children of a frame and the atomics on it with the last one first.
 *
 * @param clump - The clump
 * @param frame - The place of the frame among the frames, or -1 for none
 * @returns The place of the atomic among the atomics, or -1 when there is none
 */
function findFirstAtomic(clump: IClump, frame: number): number {
  let current = frame;

  while (current >= 0) {
    const here = current;
    const atomic = clump.atomics.findLastIndex(candidate => candidate.frame === here);

    if (atomic >= 0) {
      return atomic;
    }

    current = clump.frames.findLastIndex((candidate, index) => candidate.parent === here && index > here);
  }

  return -1;
}

/**
 * @description
 * Find how far from the camera a vehicle stands, as the square of the distance of its origin, which the game goes by
 *
 * @param placement - Where the vehicle stands
 * @returns The square of the distance
 */
function squareDistance(placement: IMatrix): number {
  const { x, y, z } = placement.position;

  return (x - CAMERA_POSITION.x) ** 2 + (y - CAMERA_POSITION.y) ** 2 + (z - CAMERA_POSITION.z) ** 2;
}

/**
 * @description
 * Work out the number the game gives an atomic of a vehicle for the part it belongs to: how far the part faces away
 * from the camera. A part at the front or the rear goes by the front of the vehicle and one on a side by its right,
 * and a rear door of a van counts as the rear. A door, and a boot that opens high, add a share of the top.
 * A door has a second number, by the front, which is added when both point the same way.
 * A part that faces away is drawn before the chassis when it is held back, and left out beyond 20 units.
 * See "Far and near" in docs/models.md.
 *
 * @param flags - The flags of the frame the atomic hangs on, a sum of EPartFlag
 * @param toPart - The vector from the camera to the origin of that frame
 * @param placement - Where the vehicle stands, whose three axes are its right, its front and its top
 * @param modelFlags - The model flags of the handling line
 * @returns The number, which is 0 for a part the game has no side for
 */
function toFacing(flags: number, toPart: IVector3, placement: IMatrix, modelFlags: number): number {
  const has = (flag: number): boolean => (flags & flag) !== 0;
  const along = (axis: IVector3): number => toPart.x * axis.x + toPart.y * axis.y + toPart.z * axis.z;
  const front = along(placement.up);
  const isDoor = has(EPartFlag.FRONT_DOOR | EPartFlag.REAR_DOOR);
  const isRear = has(EPartFlag.REAR) && ((modelFlags & VAN_FLAG) !== 0 || !has(EPartFlag.LEFT | EPartFlag.RIGHT));
  let facing = 0;

  if (has(EPartFlag.FRONT)) {
    facing = front;
  }
  else if (isRear) {
    facing = 0 - front;
  }
  else if (has(EPartFlag.LEFT | EPartFlag.RIGHT)) {
    facing = has(EPartFlag.LEFT) ? 0 - along(placement.right) : along(placement.right);
  }

  if (has(EPartFlag.TOP) && (isDoor || (modelFlags & HIGH_BOOT_FLAG) !== 0)) {
    facing += (isDoor ? DOOR_TOP_SHARE : BOOT_TOP_SHARE) * along(placement.at);
  }

  if (isDoor) {
    const second = has(EPartFlag.REAR_DOOR) ? 0 - front : front;

    facing += (facing > 0 && second > 0) || (facing < 0 && second < 0) ? second : 0;
  }

  return facing;
}

/**
 * @description
 * List the atomics of a vehicle as the game builds them from its model file, in the order of the clump's list:
 * those of the file in the file's order, then the copies of the wheel.
 * A damaged version is hidden, an extra is taken out with what hangs below it, and a rotor or a propeller
 * that turns is clear on a vehicle that stands still. The atomics below a part that can be damaged hang on the frame
 * of the part itself, and so does the wheel. Each other wheel frame gets a copy of the wheel, and with double
 * rear wheels a second one beside it on every wheel frame but the two front ones. Three models have copies
 * the game hides, and the Rhino has its road wheels drawn after everything else that is not held back.
 * See "Parts and their names" and "Wheels" in docs/models.md.
 *
 * @param clump - The model file of the vehicle
 * @param layout - What the game does with the frames of this kind of vehicle
 * @param matrices - Where each frame stands in the world
 * @param hasDoubleWheels - Whether the vehicle has double rear wheels
 * @param hidden - The wheel frames whose copy of the wheel the game hides for this model
 * @param roadWheels - The road wheels of the model, each as the wheel frame it is drawn by and where it is
 * in the parent of that frame
 * @returns The atomics, with the number of those that name a geometry the clump does not have
 */
function listAtomics(clump: IClump, layout: IVehicleLayout, matrices: ReadonlyArray<IMatrix>, hasDoubleWheels: boolean, hidden: ReadonlySet<string>, roadWheels: ReadonlyArray<readonly [IFrame, IMatrix]>): readonly [ReadonlyArray<IVehicleAtomic>, number] {
  const { frames, atomics, geometries } = clump;
  const parts = new Set([...layout.parts, layout.wheel]);
  const [copyFrom = null, copyTo = null] = layout.copy ?? [];
  const wheel = findFirstAtomic(clump, isDefined(layout.wheel) ? findFrame(clump, layout.wheel) : -1);
  const copied = findFirstAtomic(clump, isDefined(copyFrom) ? findFrame(clump, copyFrom) : -1);
  const toName = (frame: number): string => frames[frame]?.name ?? "";
  const toKey = (frame: number): string => toFrameKey(toName(frame));
  const built: Array<IVehicleAtomic> = [];
  let unplaced = 0;

  atomics.forEach((atomic, index) => {
    const name = toName(atomic.frame);
    const above = listAncestors(clump, atomic.frame);
    const isTakenOut = [atomic.frame, ...above].some(frame => EXTRA_FRAMES.has(toKey(frame)));
    const geometry = geometries[atomic.geometry];

    // The game deletes the frames below a part: what hung on them hangs on the outermost part above them.
    const hung = above.findLast(frame => parts.has(toKey(frame))) ?? atomic.frame;
    const part = toKey(hung);
    const isTurning = TURNING_FRAMES.has(part) && Object.hasOwn(layout.flags, part);

    if ((atomic.flags & EAtomicFlag.RENDER) === 0 || name.includes(DAMAGED_MARK) || isTakenOut || isTurning) {
      return;
    }

    if (isNil(geometry)) {
      unplaced++;

      return;
    }

    built.push({ geometry, matrix: matrices[hung] ?? IDENTITY_MATRIX, name, part, isWheel: index === wheel || index === copied });
  });

  const source = geometries[atomics[wheel]?.geometry ?? -1];
  const twin = geometries[atomics[copied]?.geometry ?? -1];

  for (const name of isDefined(source) ? layout.wheels : []) {
    const matrix = matrices[findFrame(clump, name)];

    if (isDefined(matrix) && isDefined(source)) {
      if (!hidden.has(name)) {
        built.push({ geometry: source, matrix, name, part: name, isWheel: true });
      }

      if (hasDoubleWheels && name !== FRONT_LEFT_WHEEL) {
        built.push({ geometry: source, matrix: multiplyMatrices(toTranslationMatrix({ x: DOUBLE_WHEEL_OFFSET, y: 0, z: 0 }), matrix), name, part: name, isWheel: true });
      }
    }
  }

  if (isDefined(source)) {
    built.push(...roadWheels.map(([frame, matrix]): IVehicleAtomic => {
      return { geometry: source, matrix: multiplyMatrices(matrix, matrices[frame.parent ?? -1] ?? IDENTITY_MATRIX), name: frame.name, part: toFrameKey(frame.name), isWheel: true };
    }));
  }

  const target = isDefined(copyTo) ? matrices[findFrame(clump, copyTo)] : undefined;

  if (isDefined(twin) && isDefined(target) && isDefined(copyTo)) {
    built.push({ geometry: twin, matrix: target, name: copyTo, part: copyTo, isWheel: true });
  }

  return [built, unplaced];
}

/**
 * @description
 * Choose the atomics the game draws of a vehicle at its distance, and put them in the order it draws them in.
 * Up to 99 units the parts are drawn and the low detail body is not, and from there on it is the other way round,
 * with the wheels drawn at any distance. For a plane and a train that distance is 212 units.
 * Beyond 20 units the game leaves out parts that face away from the camera: one whose number is above 0,
 * when it is flat or the square of the number is above a tenth of the square of the distance. A plane does so
 * beyond 50 units, and leaves out every part that is not held back and faces away at all. A boat leaves out nothing.
 * The game also asks that the camera be less than 0.2 radians above the origin of the vehicle, which a preview
 * puts at the height of the camera.
 * An atomic with a material that is not opaque is held back while the others are drawn, and so is any on a frame
 * whose name starts with windscreen, but for a plane, a train and a boat, which go by the materials alone.
 * The held ones are drawn afterwards from the greatest key to the least: the square of the distance plus the number
 * of the part, as a 32-bit float, and for an atomic the game marks as glass a hair less than the square alone.
 * On a boat only what is marked as glass is held, and it goes to a list that only the game's own scene draws,
 * so a preview has none of it. Whatever else of a boat has a material that is not opaque is drawn in its turn.
 * See "Far and near" and "Alpha" in docs/models.md.
 *
 * @param atomics - The atomics of the vehicle, in the order of the clump's list
 * @param definition - The definition of the vehicle
 * @param placement - Where the vehicle stands
 * @param modelFlags - The model flags of the handling line
 * @returns The atomics that are drawn, in the order they are drawn in
 */
function orderAtomics(atomics: ReadonlyArray<IVehicleAtomic>, definition: IVehicleDefinition, placement: IMatrix, modelFlags: number): ReadonlyArray<IVehicleAtomic> {
  const { vehicleKind } = definition;
  const square = squareDistance(placement);
  const isFar = square >= (LARGE_KINDS.has(vehicleKind) ? LARGE_LOW_DETAIL_SQUARED : LOW_DETAIL_SQUARED);
  const isBoat = vehicleKind === EVehicleKind.BOAT;
  const isPlane = PLANE_KINDS.has(vehicleKind);
  const leavesOut = !isBoat && square > (isPlane ? LARGE_FAR_SIDE_SQUARED : FAR_SIDE_SQUARED);
  const solid: Array<IVehicleAtomic> = [];
  const held: Array<readonly [number, IVehicleAtomic]> = [];

  for (const atomic of atomics) {
    const { x, y, z } = atomic.matrix.position;
    const flags = VEHICLE_LAYOUTS[vehicleKind].flags[atomic.part] ?? 0;
    const facing = toFacing(flags, { x: x - CAMERA_POSITION.x, y: y - CAMERA_POSITION.y, z: z - CAMERA_POSITION.z }, placement, modelFlags);
    const isClear = atomic.geometry.materials.some(material => material.color.alpha !== CHANNEL_MAX);
    const isMarked = (flags & EPartFlag.GLASS) !== 0;
    const isHeld = isBoat ? isClear && isMarked : isClear || (NAMED_GLASS_KINDS.has(vehicleKind) && atomic.name.startsWith(WINDSCREEN_PREFIX));
    const isWide = (flags & EPartFlag.FLAT) !== 0 || facing * facing > FAR_SIDE_SHARE * square;
    const isHidden = leavesOut && (flags & EPartFlag.KEPT) === 0 && facing > 0 && (isWide || (isPlane && !isHeld));

    if (atomic.isWheel) {
      solid.push(atomic);
    }
    else if (atomic.name.includes(LOW_DETAIL_MARK) !== isFar || isHidden) {
      continue;
    }
    else if (!isHeld) {
      solid.push(atomic);
    }
    else if (!isBoat) {
      held.push([Math.fround(square + (isMarked ? WINDSCREEN_KEY : facing)), atomic]);
    }
  }

  return [...solid, ...held.toSorted(([first], [second]) => second - first).map(([, atomic]) => atomic)];
}

/**
 * @description
 * Build what the client draws for a vehicle, as the game makes one from its model file: the parts that are shown
 * near or far, the wheel copied onto its frames, the paint of the four colors, and lamps that are off,
 * in the order the game draws them. A rotor of a helicopter
 * and a propeller of a plane or of a boat that stand still are made opaque, whatever alpha their file gives
 * their materials, and their materials tint them.
 * The game keeps the place of the vehicle in the root of its clump, so the matrix the file gives that frame
 * is not used. A vehicle stands by its collision sphere, grown as the game grows it, and a boat by its own rule.
 * What the game leaves to chance has one result here: no extra is drawn. How dirty the game makes a new vehicle
 * shows nowhere: the client keeps the game from laying the dirt of its level on it, so the dirt texture is drawn
 * as its dictionary has it.
 * Every frame below the root stands where the file has it. Before it draws a vehicle the game puts the wheels
 * where the suspension has them and turns what holds them, the rotors and the guns, but the client has it work out
 * where every frame stands in the world just before, and only the road wheels of the Rhino make it do so again.
 * Without its handling line a vehicle may stand nearer than the client has it, and that is said.
 * A vehicle's material that is neither lit nor has vertex colors is drawn black, without its texture.
 * See "A vehicle", "Where a vehicle stands" and "What the game moves before it draws" in docs/models.md.
 *
 * @param subject - What the client draws: a vehicle
 * @param preview - What the preview shows
 * @param source - What was read for the vehicle
 * @param state - What the preview takes from the state of the game. A clear midday if not given.
 * @returns The atomics that are drawn, with what kept them from being what the client draws
 */
export function buildVehicleParts(subject: IPreviewSubject, preview: IPreview, source: IPreviewSource, state: IGameState = DEFAULT_GAME_STATE): ISceneParts {
  const { definition } = subject;

  if (isNil(definition) || definition.kind !== EModelKind.VEHICLE) {
    return { parts: [], issues: [] };
  }

  const { clump, dictionaries, handling, palette } = source;
  const layout = VEHICLE_LAYOUTS[definition.vehicleKind];
  const place = placeVehicle(findVehicleRadius(clump, definition, handling), preview.zoom, definition.vehicleKind === EVehicleKind.BOAT);
  const placement = toPlacement(place, preview.rotation);
  const locals = clump.frames.map(frame => isNil(frame.parent) ? placement : frame.matrix);
  const matrices = toFrameMatrices(locals, clump.frames.map(frame => frame.parent));
  const modelFlags = handling?.modelFlags ?? 0;
  const roadWheels = isDefined(handling) ? listRoadWheels(clump, definition, handling) : [];
  const [built, unplaced] = listAtomics(clump, layout, matrices, (modelFlags & DOUBLE_REAR_WHEELS_FLAG) !== 0, new Set(HIDDEN_WHEELS.get(definition.id)), roadWheels);
  const drawn = orderAtomics(built, definition, placement, modelFlags);
  const measure = measureLight(subject, state);
  const numbers = listVehicleColors(preview, source);
  const colors = numbers.map(number => palette[number] ?? null);
  const isNear = squareDistance(placement) < REFLECTION_LIMIT_SQUARED;
  const parts = drawn.map(({ geometry, matrix, part, isWheel }, index): IScenePart => {
    const isFirst = drawn.findIndex(atomic => atomic.geometry === geometry) === index;
    const isShown = (geometry.flags & EGeometryFlag.LIGHT) !== 0 || ((geometry.flags & EGeometryFlag.PRELIT) !== 0 && isDefined(geometry.colors));
    const isStill = STILL_FRAMES.has(part) && Object.hasOwn(layout.flags, part);
    const materials = geometry.materials.map((material) => {
      return {
        ...toVehicleMaterial(isStill ? { ...material, color: { ...material.color, alpha: CHANNEL_MAX } } : material, isShown ? dictionaries : [], colors, measure),
        reflection: isNear || isWheel ? toReflection(material, dictionaries, measure, placement, isFirst) : null,
      };
    });

    return { geometry: isStill ? { ...geometry, flags: geometry.flags | EGeometryFlag.MODULATE } : geometry, positions: geometry.positions, normals: geometry.normals, matrix, materials };
  });
  const painted = new Set(drawn.flatMap(atomic => atomic.geometry.materials.map(findPaint)));
  const issues: ReadonlyArray<IPreviewIssue> = [
    ...(unplaced > 0 ? [{ problem: EPreviewProblem.MISSING_PART, subject: definition.modelName }] : []),
    ...(isNil(handling) && layout.suspension !== ESuspension.NONE ? [{ problem: EPreviewProblem.MISSING_HANDLING, subject: definition.handlingName }] : []),
    ...numbers.flatMap((number, index) => painted.has(index) && isNil(colors[index]) ? [{ problem: EPreviewProblem.MISSING_COLOR, subject: String(number) }] : []),
    ...listMissingTextures(drawn.map(atomic => atomic.geometry), dictionaries, true),
  ];

  return { parts, issues };
}
